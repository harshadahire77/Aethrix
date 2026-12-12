import asyncio
import json

import pytest
import pytest_asyncio
from pydantic import SecretStr

from app.config import settings
from app.services.voice import prisma_live
from app.services.voice.prisma import PrismaError
from app.services.voice.prisma_live import (
    FRAME_SIZE,
    MAX_AUDIO_BYTES,
    PrismaLiveStream,
)

# ==========================================
# MOCK GNANI WEBSOCKET
# ==========================================


class FakePrismaSocket:
    def __init__(self):
        self.sent = []
        self.messages = asyncio.Queue()
        self.commit_events = []
        self.closed = False

    async def recv(self):
        return json.dumps(
            {
                "type": "connected",
                "config": {
                    "sample_rate": 16000,
                },
            }
        )

    async def send(self, data):
        self.sent.append(data)

        if isinstance(data, str):
            message = json.loads(data)

            if message.get("type") == "commit":
                for event in self.commit_events:
                    self.messages.put_nowait(json.dumps(event))

    def __aiter__(self):
        return self

    async def __anext__(self):
        return await self.messages.get()

    async def close(self):
        self.closed = True


# ==========================================
# TEST FIXTURE
# ==========================================


@pytest_asyncio.fixture
async def live_stream(monkeypatch):
    socket = FakePrismaSocket()

    async def fake_connect(*args, **kwargs):
        return socket

    monkeypatch.setattr(
        prisma_live,
        "connect",
        fake_connect,
    )

    monkeypatch.setattr(
        prisma_live,
        "FINAL_GRACE_SECONDS",
        0,
    )

    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    stream = PrismaLiveStream(
        language="en-IN",
    )

    yield stream, socket

    await stream.close()


# ==========================================
# TEST 1: IMMEDIATE FRAME FORWARDING
# ==========================================


@pytest.mark.asyncio
async def test_frames_forwarded_before_commit(live_stream):
    stream, socket = live_stream

    pcm = b"\x01\x00" * 512

    await stream.feed(pcm)

    assert stream.bytes_received == FRAME_SIZE

    assert stream.frames_sent == 1

    assert socket.sent == [pcm]

    assert not stream.finished


# ==========================================
# TEST 2: FINAL FRAME PADDING AND COMMIT
# ==========================================


@pytest.mark.asyncio
async def test_finish_pads_and_commits(live_stream):
    stream, socket = live_stream

    socket.commit_events = [
        {
            "type": "transcript",
            "segment_index": 1,
            "is_final": True,
            "text": "Cotton crop has yellow leaves.",
        }
    ]

    pcm = b"\x01\x00" * 100

    await stream.feed(pcm)

    assert stream.frames_sent == 0

    transcript = await stream.finish()

    assert transcript == ("Cotton crop has yellow leaves.")

    assert len(socket.sent[0]) == FRAME_SIZE

    assert socket.sent[0].startswith(pcm)

    assert socket.sent[0][len(pcm) :] == (b"\x00" * (FRAME_SIZE - len(pcm)))

    assert json.loads(socket.sent[-1]) == {
        "type": "commit",
    }

    assert stream.finished


# ==========================================
# TEST 3: MULTIPLE TRANSCRIPT SEGMENTS
# ==========================================


@pytest.mark.asyncio
async def test_multiple_segments_ordered(live_stream):
    stream, socket = live_stream

    socket.commit_events = [
        {
            "type": "transcript",
            "segment_index": 2,
            "is_final": True,
            "text": "Yellow leaves for four days.",
        },
        {
            "type": "transcript",
            "segment_index": 1,
            "is_final": True,
            "text": "My cotton crop has",
        },
        {
            "type": "transcript",
            "segment_index": 3,
            "is_final": False,
            "text": "Unfinished transcript",
        },
    ]

    await stream.feed(b"\x00" * FRAME_SIZE)

    transcript = await stream.finish()

    assert transcript == ("My cotton crop has Yellow leaves for four days.")

    assert "Unfinished" not in transcript


# ==========================================
# TEST 4: EMPTY RECORDING
# ==========================================


@pytest.mark.asyncio
async def test_empty_recording(live_stream):
    stream, socket = live_stream

    with pytest.raises(
        ValueError,
        match="No microphone audio",
    ):
        await stream.finish()

    assert not socket.sent

    assert stream.socket is None


# ==========================================
# TEST 5: AUDIO SIZE LIMIT
# ==========================================


@pytest.mark.asyncio
async def test_audio_limit(live_stream):
    stream, socket = live_stream

    with pytest.raises(
        ValueError,
        match="30 seconds",
    ):
        await stream.feed(b"\x00" * (MAX_AUDIO_BYTES + 2))

    assert not socket.sent


# ==========================================
# TEST 6: INVALID PCM ALIGNMENT
# ==========================================


@pytest.mark.asyncio
async def test_invalid_pcm_alignment(live_stream):
    stream, socket = live_stream

    await stream.feed(b"\x00")

    with pytest.raises(
        ValueError,
        match="alignment",
    ):
        await stream.finish()

    assert not socket.sent


# ==========================================
# TEST 7: UPSTREAM PRISMA ERROR
# ==========================================


@pytest.mark.asyncio
async def test_upstream_error(live_stream):
    stream, socket = live_stream

    await stream.start()

    socket.messages.put_nowait(
        json.dumps(
            {
                "type": "error",
                "message": "Synthetic upstream error",
            }
        )
    )

    await asyncio.wait_for(
        stream.receiver_task,
        timeout=1,
    )

    with pytest.raises(PrismaError):
        stream.check_error()


# ==========================================
# TEST 8: CONNECTION CLEANUP
# ==========================================


@pytest.mark.asyncio
async def test_connection_cleanup(live_stream):
    stream, socket = live_stream

    await stream.feed(b"\x00" * FRAME_SIZE)

    receiver = stream.receiver_task

    await stream.close()

    assert stream.closed

    assert socket.closed

    assert stream.socket is None

    assert stream.receiver_task is None

    assert receiver.done()

    assert not stream.buffer
