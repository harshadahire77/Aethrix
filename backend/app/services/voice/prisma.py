import asyncio
import json
import wave
from pathlib import Path

from websockets.asyncio.client import connect

from app.config import settings

# ==========================================
# PRISMA AUDIO CONFIGURATION
# ==========================================

SAMPLE_RATE = 16000
FRAME_SIZE = 1024
FRAME_SECONDS = FRAME_SIZE / (SAMPLE_RATE * 2)

MAX_AUDIO_SECONDS = 30


# ==========================================
# AGRICULTURAL VOCABULARY
# ==========================================

AGRICULTURE_KEYTERMS = [
    "cotton",
    "rice",
    "wheat",
    "soybean",
    "sugarcane",
    "maize",
    "onion",
    "acre",
    "hectare",
    "sowing",
    "flowering",
    "yellowing",
    "wilting",
    "pest infestation",
    "कपास",
    "कापूस",
    "सोयाबीन",
    "गेहूं",
    "गहू",
    "ऊस",
    "एकड़",
    "एकर",
    "पिवळी पाने",
    "पीले पत्ते",
]


# ==========================================
# PRISMA SERVICE ERROR
# ==========================================


class PrismaError(RuntimeError):
    pass


# ==========================================
# WEBSOCKET AUTHENTICATION HEADERS
# ==========================================


def build_headers(language: str) -> dict[str, str]:
    if not settings.gnani_configured:
        raise PrismaError("Gnani API key is missing.")

    return {
        "x-api-key-id": (settings.gnani_api_key.get_secret_value().strip()),
        "model": settings.gnani_stt_model,
        "language_code": language,
        "x-sample-rate": str(SAMPLE_RATE),
        "format": "codemix",
        "topic": "Agricultural crop health field reporting",
        "keyterms": json.dumps(
            AGRICULTURE_KEYTERMS,
            ensure_ascii=True,
        ),
    }


# ==========================================
# READ AND VALIDATE WAV AUDIO
# ==========================================


def read_pcm_audio(path: str | Path) -> bytes:
    path = Path(path)

    if not path.is_file():
        raise FileNotFoundError("Audio file not found.")

    with wave.open(str(path), "rb") as audio:
        if audio.getnchannels() != 1:
            raise ValueError("Audio must be mono.")

        if audio.getsampwidth() != 2:
            raise ValueError("Audio must be 16-bit PCM.")

        if audio.getframerate() != SAMPLE_RATE:
            raise ValueError("Audio must use 16000 Hz.")

        frame_count = audio.getnframes()

        duration = frame_count / SAMPLE_RATE

        if duration <= 0:
            raise ValueError("Audio file is empty.")

        if duration > MAX_AUDIO_SECONDS:
            raise ValueError("Test audio must not exceed 30 seconds.")

        return audio.readframes(frame_count)


# ==========================================
# AUDIO FRAME GENERATOR
# ==========================================


def audio_frames(pcm: bytes):
    for offset in range(0, len(pcm), FRAME_SIZE):
        frame = pcm[offset : offset + FRAME_SIZE]

        yield frame.ljust(FRAME_SIZE, b"\x00")


# ==========================================
# STREAM AUDIO TO GNANI PRISMA
# ==========================================


async def transcribe_wav(
    path: str | Path,
    language: str = "indic-auto",
) -> dict:
    pcm = read_pcm_audio(path)

    headers = build_headers(language)

    segments = {}

    async with connect(
        settings.gnani_stt_ws_url,
        additional_headers=headers,
        open_timeout=20,
        close_timeout=5,
        ping_interval=20,
        ping_timeout=20,
    ) as websocket:
        # Wait for the service to become ready.

        raw = await asyncio.wait_for(
            websocket.recv(),
            timeout=15,
        )

        ready = json.loads(raw)

        if ready.get("type") != "connected":
            raise PrismaError("Prisma did not confirm a ready session.")

        config = ready.get("config", {})

        if config.get("sample_rate") != SAMPLE_RATE:
            raise PrismaError("Prisma sample rate mismatch.")

        print("[OK] Prisma WebSocket connected")

        # Receive transcription events while sending audio.

        async def receive_transcripts():
            async for raw_message in websocket:
                if not isinstance(raw_message, str):
                    continue

                event = json.loads(raw_message)

                event_type = event.get("type")

                if event_type == "error":
                    raise PrismaError("Prisma returned a service error.")

                if event_type == "speech_start":
                    print("[VOICE] Speech detected")

                elif event_type == "processing":
                    print("[AI] Processing audio...")

                elif event_type == "transcript":
                    if event.get("is_final") is False:
                        continue

                    text = event.get("text", "")

                    if not isinstance(text, str):
                        continue

                    text = text.strip()

                    if not text:
                        continue

                    segment_id = event.get("segment_id") or len(segments) + 1

                    if segment_id in segments:
                        continue

                    segments[segment_id] = {
                        "text": text,
                        "language": event.get("detected_language_code"),
                        "segment_index": event.get(
                            "segment_index",
                            len(segments) + 1,
                        ),
                    }

                    print("[TRANSCRIPT]", text)

            raise PrismaError("Prisma closed the streaming session.")

        receiver = asyncio.create_task(receive_transcripts())

        try:
            print("[AUDIO] Streaming synthetic audio...")

            for frame in audio_frames(pcm):
                if receiver.done():
                    await receiver

                await websocket.send(frame)

                await asyncio.sleep(FRAME_SECONDS)

            # Flush the remaining spoken words.

            await websocket.send(json.dumps({"type": "commit"}))

            # Bounded wait for final transcription events.
            # This is a smoke-test collection window.

            try:
                await asyncio.wait_for(
                    asyncio.shield(receiver),
                    timeout=10,
                )

            except TimeoutError:
                pass

        finally:
            receiver.cancel()

            await asyncio.gather(
                receiver,
                return_exceptions=True,
            )

    if not segments:
        raise PrismaError("No nonempty transcript was received.")

    ordered = sorted(
        segments.values(),
        key=lambda item: item["segment_index"],
    )

    transcript = " ".join(item["text"] for item in ordered)

    return {
        "success": True,
        "model": settings.gnani_stt_model,
        "transcript": transcript,
        "segments": ordered,
    }
