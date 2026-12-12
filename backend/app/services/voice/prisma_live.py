import asyncio
import json
from contextlib import suppress

from websockets.asyncio.client import connect
from websockets.exceptions import WebSocketException

from app.config import settings
from app.services.voice.prisma import PrismaError, build_headers

SAMPLE_RATE = 16000
FRAME_SIZE = 1024

MAX_AUDIO_SECONDS = 30
MAX_AUDIO_BYTES = SAMPLE_RATE * 2 * MAX_AUDIO_SECONDS

CONNECT_TIMEOUT = 10
SEND_TIMEOUT = 10

FINAL_GRACE_SECONDS = 2
FINAL_TIMEOUT = 10


class PrismaLiveStream:
    """
    One live Prisma streaming connection per recording.
    """

    def __init__(self, language: str = "en-IN"):
        self.language = language

        self.socket = None
        self.receiver_task = None

        self.buffer = bytearray()

        self.segments: dict[int, str] = {}
        self.pending_utterances: set[str] = set()

        self.error: PrismaError | None = None

        self.bytes_received = 0
        self.frames_sent = 0

        self.finished = False
        self.closed = False

    # ==========================================
    # CONNECT TO GNANI PRISMA
    # ==========================================

    async def start(self):
        if self.closed:
            raise PrismaError("Stream already closed.")

        if self.socket is not None:
            return

        if not settings.gnani_configured:
            raise PrismaError("Gnani API key is not configured.")

        try:
            self.socket = await connect(
                settings.gnani_stt_ws_url,
                additional_headers=build_headers(self.language),
                open_timeout=CONNECT_TIMEOUT,
                close_timeout=2,
                ping_interval=20,
                ping_timeout=20,
            )

            raw = await asyncio.wait_for(
                self.socket.recv(),
                timeout=CONNECT_TIMEOUT,
            )

            response = json.loads(raw)

            if response.get("type") != "connected":
                raise PrismaError("Prisma connection was not initialized.")

            config = response.get("config", {})

            if config.get("sample_rate") != SAMPLE_RATE:
                raise PrismaError("Unexpected Prisma sample rate.")

            self.receiver_task = asyncio.create_task(self.receive_messages())

            print("[PRISMA LIVE] Connected")

        except PrismaError:
            await self.close()
            raise

        except (
            WebSocketException,
            OSError,
            ValueError,
            TypeError,
            AttributeError,
        ):
            await self.close()

            raise PrismaError("Unable to initialize live Prisma stream.") from None

    # ==========================================
    # RECEIVE TRANSCRIPTION EVENTS
    # ==========================================

    async def receive_messages(self):
        if self.socket is None:
            return

        try:
            async for raw in self.socket:
                message = json.loads(raw)

                if not isinstance(message, dict):
                    raise TypeError("Invalid Prisma message.")

                event = message.get("type")

                utterance_id = str(message.get("utterance_id") or "unknown")

                if event == "speech_start":
                    self.pending_utterances.add(utterance_id)

                    print("[PRISMA LIVE] Speech detected")

                elif event == "transcript":
                    if message.get("is_final") is False:
                        continue

                    index = message.get("segment_index")

                    text = message.get("text", "")

                    if not isinstance(index, int):
                        raise TypeError("Invalid segment index.")

                    if not isinstance(text, str):
                        raise TypeError("Invalid transcript.")

                    text = text.strip()

                    if text:
                        self.segments[index] = text

                        print(f"[PRISMA LIVE] Segment {index} received")

                    self.pending_utterances.discard(utterance_id)

                elif event == "error":
                    self.error = PrismaError("Prisma reported a streaming error.")
                    return

            if not self.closed:
                self.error = PrismaError("Prisma stream closed unexpectedly.")

        except (
            WebSocketException,
            OSError,
            ValueError,
            TypeError,
        ):
            self.error = PrismaError("Live transcription failed.")

    # ==========================================
    # CHECK STREAM STATE
    # ==========================================

    def check_error(self):
        if self.error is not None:
            raise self.error

    # ==========================================
    # SEND DATA TO GNANI
    # ==========================================

    async def send(self, data: str | bytes):
        self.check_error()

        if self.socket is None:
            raise PrismaError("Prisma is not connected.")

        try:
            await asyncio.wait_for(
                self.socket.send(data),
                timeout=SEND_TIMEOUT,
            )

        except (WebSocketException, OSError):
            raise PrismaError("Unable to send audio to Prisma.") from None

    # ==========================================
    # FORWARD LIVE AUDIO FRAMES
    # ==========================================

    async def feed(self, chunk: bytes):
        if self.finished or self.closed:
            raise PrismaError("Recording is no longer active.")

        if not chunk:
            return

        if self.bytes_received + len(chunk) > MAX_AUDIO_BYTES:
            raise ValueError("Recording exceeds 30 seconds.")

        if self.socket is None:
            await self.start()

        self.check_error()

        self.bytes_received += len(chunk)

        self.buffer.extend(chunk)

        while len(self.buffer) >= FRAME_SIZE:
            frame = bytes(self.buffer[:FRAME_SIZE])

            del self.buffer[:FRAME_SIZE]

            await self.send(frame)

            self.frames_sent += 1

    # ==========================================
    # FINALIZE CURRENT RECORDING
    # ==========================================

    async def finish(self) -> str:
        if self.finished or self.closed:
            raise PrismaError("Recording already finished.")

        if not self.bytes_received:
            raise ValueError("No microphone audio received.")

        if self.bytes_received % 2 != 0:
            raise ValueError("Invalid PCM audio alignment.")

        self.check_error()

        self.finished = True

        # Forward the remaining audio with silence padding.

        if self.buffer:
            frame = bytes(self.buffer).ljust(
                FRAME_SIZE,
                b"\x00",
            )

            self.buffer.clear()

            await self.send(frame)

            self.frames_sent += 1

        # Request final transcription.

        await self.send(json.dumps({"type": "commit"}))

        print(f"[PRISMA LIVE] Commit sent. Frames forwarded: {self.frames_sent}")

        loop = asyncio.get_running_loop()

        deadline = loop.time() + FINAL_TIMEOUT

        # Allow delayed final transcript events to arrive.

        await asyncio.sleep(FINAL_GRACE_SECONDS)

        while self.pending_utterances:
            self.check_error()

            if loop.time() >= deadline:
                raise PrismaError("Final transcription timed out.")

            await asyncio.sleep(0.1)

        self.check_error()

        transcript = " ".join(
            self.segments[index] for index in sorted(self.segments)
        ).strip()

        if not transcript:
            raise PrismaError("No speech could be recognized.")

        print("[PRISMA LIVE] Transcript finalized")

        return transcript

    # ==========================================
    # CLEAN UP CONNECTION
    # ==========================================

    async def close(self):
        self.closed = True

        if self.receiver_task is not None:
            self.receiver_task.cancel()

            await asyncio.gather(
                self.receiver_task,
                return_exceptions=True,
            )

            self.receiver_task = None

        if self.socket is not None:
            with suppress(WebSocketException, OSError):
                await self.socket.close()

            self.socket = None

        self.buffer.clear()
        self.pending_utterances.clear()
        self.segments.clear()
