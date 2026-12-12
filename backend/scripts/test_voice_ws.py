import argparse
import asyncio
import json
import tempfile
import wave
from getpass import getpass
from pathlib import Path

from websockets.asyncio.client import connect

WS_URL = "ws://127.0.0.1:8000/ws/voice"

SAMPLE_RATE = 16000
CHANNELS = 1
SAMPLE_WIDTH = 2

FRAME_SIZE = 1024
FRAME_SECONDS = FRAME_SIZE / (SAMPLE_RATE * CHANNELS * SAMPLE_WIDTH)

MAX_MESSAGE_SIZE = 32 * 1024 * 1024
RESPONSE_TIMEOUT = 240


# ==========================================
# JSON COMMUNICATION
# ==========================================


async def send_json(socket, data):
    await socket.send(json.dumps(data))


async def receive_json(socket):
    message = await asyncio.wait_for(
        socket.recv(),
        timeout=RESPONSE_TIMEOUT,
    )

    if not isinstance(message, str):
        raise TypeError("Expected JSON response.")

    data = json.loads(message)

    if not isinstance(data, dict):
        raise TypeError("Expected a JSON object.")

    print(
        json.dumps(
            data,
            indent=2,
            ensure_ascii=False,
        )
    )

    return data


# ==========================================
# CLERK WEBSOCKET AUTHENTICATION
# ==========================================


async def authenticate(socket, token):
    event = await receive_json(socket)

    assert event["type"] == "auth_required"

    await send_json(
        socket,
        {
            "type": "authenticate",
            "token": token,
        },
    )

    event = await receive_json(socket)

    if event["type"] == "auth_error":
        raise RuntimeError(event["message"])

    assert event["type"] == "authenticated"

    assert event["user_id"].startswith("user_")

    print("[PASS] Clerk authentication successful")

    return event["user_id"]


# ==========================================
# RECEIVE COMPLETE AI RESPONSE
# ==========================================


async def receive_turn(socket):
    turn = None
    audio_received = False

    while True:
        event = await receive_json(socket)

        event_type = event["type"]

        if event_type == "error":
            raise RuntimeError(f"{event['code']}: {event['message']}")

        if event_type == "auth_error":
            raise RuntimeError(event["message"])

        if event_type == "turn_result":
            turn = event["data"]

        elif event_type == "audio_ready":
            audio = await asyncio.wait_for(
                socket.recv(),
                timeout=30,
            )

            assert isinstance(audio, bytes)

            assert len(audio) == event["size_bytes"]

            assert event["content_type"] == "audio/wav"

            path = Path(tempfile.gettempdir()) / "aethrix-websocket-reply.wav"

            path.write_bytes(audio)

            audio_received = True

            print("[AUDIO SAVED]", path)

        elif event_type == "audio_unavailable":
            print("[WARNING] Speech unavailable. Text fallback received.")

        elif event_type == "turn_done":
            assert turn is not None

            assert event["turn_number"] == turn["turn_number"]

            assert event["confirmed"] == turn["confirmed"]

            return turn, audio_received


# ==========================================
# LOAD SYNTHETIC AUDIO
# ==========================================


def load_sample_audio():
    path = Path(tempfile.gettempdir()) / "aethrix-prisma-sample.wav"

    if not path.exists():
        raise FileNotFoundError("Synthetic Prisma audio sample missing.")

    with wave.open(str(path), "rb") as wav:
        assert wav.getframerate() == SAMPLE_RATE
        assert wav.getnchannels() == CHANNELS
        assert wav.getsampwidth() == SAMPLE_WIDTH

        pcm = wav.readframes(wav.getnframes())

    if not pcm:
        raise ValueError("Audio sample is empty.")

    return pcm


# ==========================================
# MAIN AUTHENTICATED WEBSOCKET TEST
# ==========================================


async def main():
    parser = argparse.ArgumentParser(description="Aethrix authenticated WebSocket test")

    parser.add_argument(
        "--live",
        action="store_true",
        help="Use actual Gnani AI services.",
    )

    args = parser.parse_args()

    print("=" * 60)
    print("AETHRIX - AUTHENTICATED WEBSOCKET TEST")
    print("=" * 60)

    # Read the JWT without displaying it.
    # Never hardcode or commit a session token.

    token = getpass("Paste fresh Clerk session JWT: ").strip()

    if not token:
        raise ValueError("Clerk session token is required.")

    async with connect(
        WS_URL,
        max_size=MAX_MESSAGE_SIZE,
        open_timeout=10,
        close_timeout=5,
    ) as socket:
        # TEST 1: Clerk authentication.

        user_id = await authenticate(
            socket,
            token,
        )

        # Do not retain the token unnecessarily.

        del token

        # TEST 2: Connection configuration.

        event = await receive_json(socket)

        assert event["type"] == "connected"

        assert event["sample_rate"] == SAMPLE_RATE

        assert event["channels"] == CHANNELS

        assert event["audio_format"] == "pcm_s16le"

        assert event.get("streaming") is True

        print("[PASS] WebSocket connected")
        print("[PASS] Direct streaming enabled")

        # TEST 3: Authenticated session creation.

        await send_json(
            socket,
            {
                "type": "start",
                "language": "en-IN",
            },
        )

        event = await receive_json(socket)

        assert event["type"] == "session_started"

        assert event["user_id"] == user_id

        assert event["language"] == "en-IN"

        session_id = event["session_id"]

        print("[PASS] Session initialized")
        print("[PASS] Session ownership verified")

        # TEST 4: Connection keepalive.

        await send_json(
            socket,
            {"type": "ping"},
        )

        event = await receive_json(socket)

        assert event["type"] == "pong"

        print("[PASS] Keepalive working")

        # TEST 5: Invalid action.

        await send_json(
            socket,
            {"type": "invalid_action"},
        )

        event = await receive_json(socket)

        assert event["type"] == "error"

        assert event["code"] == "UNKNOWN_ACTION"

        print("[PASS] Invalid action rejected")

        # TEST 6: Invalid JSON.

        await socket.send("[]")

        event = await receive_json(socket)

        assert event["type"] == "error"

        assert event["code"] == "INVALID_JSON"

        print("[PASS] Invalid JSON rejected")

        # TEST 7: Empty recording.

        await send_json(
            socket,
            {"type": "audio_start"},
        )

        event = await receive_json(socket)

        assert event["type"] == "recording_started"

        await send_json(
            socket,
            {"type": "audio_end"},
        )

        event = await receive_json(socket)

        assert event["type"] == "error"

        assert event["code"] == "EMPTY_AUDIO"

        print("[PASS] Empty recording rejected")

        # TEST 8: Recording cancellation.

        await send_json(
            socket,
            {"type": "audio_start"},
        )

        event = await receive_json(socket)

        assert event["type"] == "recording_started"

        await send_json(
            socket,
            {"type": "audio_cancel"},
        )

        event = await receive_json(socket)

        assert event["type"] == "recording_cancelled"

        print("[PASS] Recording cancellation working")

        # OPTIONAL LIVE GNANI TEST.

        if args.live:
            print("\n" + "=" * 60)
            print("AUTHENTICATED LIVE STREAMING TEST")
            print("=" * 60)

            pcm = load_sample_audio()

            duration = len(pcm) / (SAMPLE_RATE * CHANNELS * SAMPLE_WIDTH)

            print(f"Audio duration: {duration:.2f} seconds")

            await send_json(
                socket,
                {"type": "audio_start"},
            )

            event = await receive_json(socket)

            assert event["type"] == "recording_started"

            assert event.get("streaming") is True

            frames_sent = 0

            print("[AUDIO] Streaming PCM frames...")

            for offset in range(
                0,
                len(pcm),
                FRAME_SIZE,
            ):
                frame = pcm[offset : offset + FRAME_SIZE]

                await socket.send(frame)

                frames_sent += 1

                await asyncio.sleep(FRAME_SECONDS)

            print(f"[AUDIO] {frames_sent} frames sent.")

            await send_json(
                socket,
                {"type": "audio_end"},
            )

            turn, audio_received = await receive_turn(socket)

            assert turn["session_id"] == session_id

            assert turn["turn_number"] == 1

            assert turn["completed_fields"] == 4

            assert turn["status"] == "collecting"

            assert turn["next_field"] == "sowing_date"

            assert turn["report"]["crop"].lower() == "cotton"

            assert turn["escalation"]["flagged"]

            assert turn["escalation"]["requires_escalation"]

            assert "ESC-001" in turn["escalation"]["matched_rules"]

            assert not turn["confirmed"]

            assert audio_received, "Timbre audio was not received."

            print("[PASS] Live crop report extracted")
            print("[PASS] Urgent escalation delivered")
            print("[PASS] Conversation state retained")
            print("[PASS] Timbre audio received")

        # TEST 9: Graceful connection closure.

        await send_json(
            socket,
            {"type": "close"},
        )

        await socket.wait_closed()

        assert socket.close_code == 1000

        print("[PASS] WebSocket closed successfully")

    print("\n" + "=" * 60)
    print("AUTHENTICATED WEBSOCKET TEST PASSED")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(main())
