import json
from time import time
from types import SimpleNamespace

import pytest

from app.config import settings
from app.routes import voice
from app.schemas.crop_report import CropReport
from app.security import voice_auth
from app.security.clerk import (
    AuthenticatedUser,
    AuthenticationError,
)
from app.services.intelligence import conversation
from app.services.intelligence.corrections import apply_patch
from app.services.intelligence.evon import EvonError
from app.services.intelligence.extraction import build_result
from app.services.voice.timbre import TimbreError

# ==========================================
# MOCK FRONTEND WEBSOCKET
# ==========================================


class FakeWebSocket:
    def __init__(
        self,
        incoming,
        host="127.0.0.1",
        origin="http://localhost:5173",
        token="valid-token",
    ):
        self.incoming = list(incoming)

        self.state = SimpleNamespace()

        if token is not None:
            self.incoming.insert(
                0,
                control(
                    "authenticate",
                    token=token,
                ),
            )

        self.sent = []

        self.client = SimpleNamespace(host=host)

        self.headers = {
            "origin": origin,
        }

        self.accepted = False

        self.close_code = None

    async def accept(self):
        self.accepted = True

    async def receive(self):
        if self.incoming:
            return self.incoming.pop(0)

        return {
            "type": "websocket.disconnect",
        }

    async def send_json(self, data):
        self.sent.append(data)

    async def send_bytes(self, data):
        self.sent.append(data)

    async def close(self, code=1000):
        self.close_code = code

    @property
    def events(self):
        return [item for item in self.sent if isinstance(item, dict)]


# ==========================================
# MESSAGE HELPERS
# ==========================================


def control(action, **kwargs):
    return {
        "type": "websocket.receive",
        "text": json.dumps(
            {
                "type": action,
                **kwargs,
            }
        ),
    }


def binary(data):
    return {
        "type": "websocket.receive",
        "bytes": data,
    }


def event_types(socket):
    return [event["type"] for event in socket.events]


def error_codes(socket):
    return [event["code"] for event in socket.events if event["type"] == "error"]


# ==========================================
# LOCAL DEVELOPMENT CONFIGURATION
# ==========================================


@pytest.fixture(autouse=True)
def local_settings(monkeypatch):
    monkeypatch.setattr(settings, "supabase_persistence_enabled", False)

    monkeypatch.setattr(
        settings,
        "app_env",
        "development",
    )

    monkeypatch.setattr(
        settings,
        "frontend_url",
        "http://localhost:5173",
    )


# ==========================================
# MOCK CLERK AUTHENTICATION
# ==========================================


@pytest.fixture(autouse=True)
def mock_websocket_auth(monkeypatch):
    async def fake_verify(token):
        valid_tokens = {
            "valid-token",
            "renewed-token",
            "other-user-token",
            "other-session-token",
            "expired-token",
            "wrong-origin-token",
        }

        if token not in valid_tokens:
            raise AuthenticationError("Synthetic invalid token.")

        now = int(time())

        expires_at = now + 120

        if token == "expired-token":
            expires_at = now - 60

        elif token == "renewed-token":
            expires_at = now + 180

        return AuthenticatedUser(
            user_id=("user_other" if token == "other-user-token" else "user_test123"),
            session_id=(
                "sess_other" if token == "other-session-token" else "sess_test123"
            ),
            authorized_party=(
                "https://untrusted.example"
                if token == "wrong-origin-token"
                else "http://localhost:5173"
            ),
            issued_at=now,
            expires_at=expires_at,
        )

    monkeypatch.setattr(
        voice_auth,
        "verify_clerk_token",
        fake_verify,
    )


# ==========================================
# MOCK PRISMA STREAMING
# ==========================================


@pytest.fixture
def fake_stream(monkeypatch):
    instances = []

    class FakeStream:
        def __init__(self, language):
            self.language = language

            self.bytes_received = 0

            self.chunks = []

            self.closed = False

            instances.append(self)

        async def feed(self, chunk):
            self.bytes_received += len(chunk)

            self.chunks.append(chunk)

        async def finish(self):
            return (
                "My cotton crop has yellow leaves "
                "across the entire two acre field "
                "for four days."
            )

        async def close(self):
            self.closed = True

    monkeypatch.setattr(
        voice,
        "PrismaLiveStream",
        FakeStream,
    )

    return instances


# ==========================================
# MOCK EVON AND TIMBRE
# ==========================================


@pytest.fixture
def fake_ai(monkeypatch):
    async def fake_extract(
        transcript,
        client,
    ):
        report = CropReport(
            crop="cotton",
            sowing_date=None,
            growth_stage=None,
            symptom="yellow leaves",
            area_affected="entire 2 acre field",
            since_when="4 days",
        )

        return build_result(report)

    async def fake_audio(
        self,
        turn,
        client,
    ):
        return b"mock-wav-audio"

    monkeypatch.setattr(
        conversation,
        "extract_report",
        fake_extract,
    )

    monkeypatch.setattr(
        conversation.ConversationSession,
        "generate_audio",
        fake_audio,
    )


# ==========================================
# TESTS 1-3: CONNECTION SECURITY
# ==========================================


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("host", "origin", "environment"),
    [
        (
            "192.0.2.10",
            "http://localhost:5173",
            "development",
        ),
        (
            "127.0.0.1",
            "https://untrusted.example",
            "development",
        ),
        (
            "127.0.0.1",
            "http://localhost:5173",
            "production",
        ),
    ],
)
async def test_unauthorized_connection(
    monkeypatch,
    host,
    origin,
    environment,
):
    monkeypatch.setattr(
        settings,
        "app_env",
        environment,
    )

    socket = FakeWebSocket(
        [],
        host=host,
        origin=origin,
    )

    await voice.voice_socket(socket)

    assert not socket.accepted

    assert socket.close_code == 1008


# ==========================================
# TEST 4: CONTROL MESSAGE VALIDATION
# ==========================================


@pytest.mark.asyncio
async def test_control_message_validation():
    socket = FakeWebSocket(
        [
            control("audio_start"),
            {
                "type": "websocket.receive",
                "text": "[]",
            },
            control(
                "start",
                language="unsupported",
            ),
            control(
                "start",
                language="en-IN",
            ),
            control("ping"),
            control("invalid_action"),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    assert socket.accepted

    assert error_codes(socket) == [
        "SESSION_REQUIRED",
        "INVALID_JSON",
        "INVALID_LANGUAGE",
        "UNKNOWN_ACTION",
    ]

    assert "authenticated" in event_types(socket)

    assert "session_started" in event_types(socket)

    assert "pong" in event_types(socket)

    assert socket.close_code == 1000


# ==========================================
# TEST 5: RECORDING CANCELLATION
# ==========================================


@pytest.mark.asyncio
async def test_recording_cancellation(
    fake_stream,
):
    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
            binary(b"\x00" * 1024),
            control("audio_cancel"),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    assert len(fake_stream) == 1

    assert fake_stream[0].closed

    assert fake_stream[0].bytes_received == 1024

    assert "recording_cancelled" in event_types(socket)

    assert "turn_result" not in event_types(socket)


# ==========================================
# TEST 6: DISCONNECT CLEANUP
# ==========================================


@pytest.mark.asyncio
async def test_disconnect_cleanup(
    fake_stream,
):
    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
            binary(b"\x00" * 1024),
        ]
    )

    await voice.voice_socket(socket)

    assert len(fake_stream) == 1

    assert fake_stream[0].closed


# ==========================================
# TEST 7: AUDIO CHUNK LIMIT
# ==========================================


@pytest.mark.asyncio
async def test_audio_chunk_limit(
    fake_stream,
):
    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
            binary(b"\x00" * (voice.MAX_CHUNK_BYTES + 2)),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    assert "AUDIO_LIMIT_EXCEEDED" in error_codes(socket)

    assert fake_stream[0].closed

    assert fake_stream[0].bytes_received == 0


# ==========================================
# TESTS 8-9: LIVE TURN AND TTS FALLBACK
# ==========================================


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "tts_failure",
    [False, True],
)
async def test_live_turn(
    monkeypatch,
    fake_stream,
    fake_ai,
    tts_failure,
):
    if tts_failure:

        async def failed_audio(
            self,
            turn,
            client,
        ):
            raise TimbreError("Synthetic TTS failure")

        monkeypatch.setattr(
            conversation.ConversationSession,
            "generate_audio",
            failed_audio,
        )

    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
            binary(b"\x00" * 1024),
            control("audio_end"),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    results = [
        event["data"] for event in socket.events if event["type"] == "turn_result"
    ]

    assert len(results) == 1

    report = results[0]

    assert report["completed_fields"] == 4

    assert report["next_field"] == "sowing_date"

    assert report["escalation"]["flagged"]

    assert "ESC-001" in report["escalation"]["matched_rules"]

    assert fake_stream[0].closed

    events = event_types(socket)

    if tts_failure:
        assert "audio_unavailable" in events

        assert "audio_ready" not in events

        assert events.index("turn_result") < (events.index("audio_unavailable"))

    else:
        assert "audio_ready" in events

        assert b"mock-wav-audio" in socket.sent

        assert events.index("turn_result") < (events.index("audio_ready"))

    assert events[-1] == "turn_done"


# ==========================================
# TEST 10: AI FAILURE PRESERVES SESSION
# ==========================================


@pytest.mark.asyncio
async def test_ai_failure_preserves_session(
    monkeypatch,
    fake_ai,
):
    attempts = 0

    async def fake_correct(
        previous_report,
        correction,
        client,
        expected_field=None,
    ):
        nonlocal attempts

        attempts += 1

        if attempts == 1:
            raise EvonError("Synthetic rate-limit error")

        report = apply_patch(
            previous_report,
            {
                "area_affected": "5 acres",
            },
        )

        return build_result(report)

    monkeypatch.setattr(
        conversation,
        "correct_report",
        fake_correct,
    )

    socket = FakeWebSocket(
        [
            control("start"),
            control(
                "text",
                text="Synthetic cotton report",
            ),
            control(
                "text",
                text="Nahi, paanch acre.",
            ),
            control(
                "text",
                text="Nahi, paanch acre.",
            ),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    assert "AI_UNAVAILABLE" in error_codes(socket)

    results = [
        event["data"] for event in socket.events if event["type"] == "turn_result"
    ]

    assert len(results) == 2

    first, second = results

    assert first["session_id"] == second["session_id"]

    assert first["turn_number"] == 1

    assert second["turn_number"] == 2

    assert second["report"]["area_affected"] == ("5 acres")

    assert second["escalation"]["flagged"]

    assert "ESC-001" in second["escalation"]["matched_rules"]


# ==========================================
# TEST 11: MISSING AUTHENTICATION
# ==========================================


@pytest.mark.asyncio
async def test_missing_websocket_authentication():
    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
        ],
        token=None,
    )

    await voice.voice_socket(socket)

    assert socket.close_code == 4401

    assert "auth_error" in event_types(socket)

    assert "session_started" not in event_types(socket)

    assert "recording_started" not in event_types(socket)


# ==========================================
# TESTS 12-14: INVALID JWT REJECTION
# ==========================================


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "token",
    [
        "invalid-token",
        "expired-token",
        "wrong-origin-token",
    ],
)
async def test_invalid_websocket_token(token):
    socket = FakeWebSocket(
        [control("start")],
        token=token,
    )

    await voice.voice_socket(socket)

    assert socket.close_code == 4401

    assert "auth_error" in event_types(socket)

    assert "authenticated" not in event_types(socket)

    assert "session_started" not in event_types(socket)


# ==========================================
# TEST 15: TOKEN RENEWAL
# ==========================================


@pytest.mark.asyncio
async def test_websocket_token_refresh():
    socket = FakeWebSocket(
        [
            control(
                "start",
                user_id="user_untrusted",
            ),
            control(
                "auth_refresh",
                token="renewed-token",
            ),
            control("ping"),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    events = event_types(socket)

    assert "authenticated" in events

    assert "auth_refreshed" in events

    assert "pong" in events

    assert socket.close_code == 1000

    sessions = [event for event in socket.events if event["type"] == "session_started"]

    assert len(sessions) == 1

    # Client-supplied user IDs must be ignored.

    assert sessions[0]["user_id"] == "user_test123"

    assert socket.state.authenticated_user.user_id == "user_test123"

    assert socket.state.authenticated_user.session_id == "sess_test123"


# ==========================================
# TESTS 16-18: INVALID TOKEN RENEWAL
# ==========================================


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "token",
    [
        "other-user-token",
        "other-session-token",
        "invalid-token",
    ],
)
async def test_reject_invalid_token_refresh(token):
    socket = FakeWebSocket(
        [
            control("start"),
            control(
                "auth_refresh",
                token=token,
            ),
            control("audio_start"),
        ]
    )

    await voice.voice_socket(socket)

    assert socket.close_code == 4401

    assert "auth_error" in event_types(socket)

    assert "auth_refreshed" not in event_types(socket)

    assert "recording_started" not in event_types(socket)


# ==========================================
# TEST 19: EXPIRED SESSION BLOCKS AUDIO
# ==========================================


@pytest.mark.asyncio
async def test_expired_session_blocks_audio(
    monkeypatch,
    fake_stream,
):
    now = int(time())

    clock = [now]

    monkeypatch.setattr(
        voice_auth,
        "time",
        lambda: clock[0],
    )

    socket = FakeWebSocket(
        [
            control("start"),
            control("audio_start"),
            binary(b"\x00" * 1024),
        ]
    )

    original_receive = socket.receive

    async def delayed_receive():
        event = await original_receive()

        message = voice_auth.parse_message(event)

        if message is not None and message.get("type") == "audio_start":
            clock[0] = now + 125

        return event

    monkeypatch.setattr(
        socket,
        "receive",
        delayed_receive,
    )

    await voice.voice_socket(socket)

    assert socket.close_code == 4401

    assert "auth_error" in event_types(socket)

    assert "recording_started" not in event_types(socket)

    assert not fake_stream


@pytest.mark.asyncio
@pytest.mark.parametrize("fails", [False, True])
async def test_authenticated_persistence(monkeypatch, fake_ai, fails):
    calls = []
    fake_db = object()

    def fake_save(db, clerk_user_id, turn):
        assert db is fake_db
        calls.append((clerk_user_id, turn))
        if fails:
            raise RuntimeError("Synthetic database failure")

    monkeypatch.setattr(settings, "supabase_persistence_enabled", True)
    monkeypatch.setattr(voice, "get_supabase_client", lambda: fake_db)
    monkeypatch.setattr(voice, "save_conversation_turn", fake_save)

    socket = FakeWebSocket(
        [
            control("start", user_id="untrusted_client_id"),
            control("text", text="Synthetic crop report"),
            control("close"),
        ]
    )

    await voice.voice_socket(socket)

    assert len(calls) == 1
    assert calls[0][0] == "user_test123"
    assert calls[0][1].escalation.requires_escalation
    statuses = [e for e in socket.events if e["type"] == "persistence_status"]
    assert statuses == [
        {"type": "persistence_status", "turn_number": 1, "saved": not fails}
    ]
    events = event_types(socket)
    assert events.index("turn_result") < events.index("persistence_status")
    assert "audio_ready" in events
    assert events[-1] == "turn_done"
