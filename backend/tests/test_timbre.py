import io
import json
import wave

import httpx
import pytest
from pydantic import SecretStr

from app.config import settings
from app.services.voice.timbre import (
    TimbreError,
    build_payload,
    synthesize_speech,
    validate_wav,
)
from app.utils.languages import normalize_language


@pytest.fixture
def sample_wav():
    buffer = io.BytesIO()

    with wave.open(buffer, "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(48000)

        audio.writeframes(b"\x00" * 96000)

    return buffer.getvalue()


def test_language_normalization():
    assert normalize_language("en") == "en-IN"

    assert normalize_language("mr") == "mr-IN"

    assert normalize_language("HI-in") == "hi-IN"


def test_unsupported_language():
    with pytest.raises(ValueError):
        normalize_language("fr-FR")


def test_build_payload():
    payload = build_payload(
        text="Synthetic crop report.",
        language="mr",
    )

    assert payload["model"] == settings.gnani_tts_model

    assert payload["language"] == "mr-IN"

    assert payload["voice"] == "Sunaina"

    assert payload["audio_config"]["container"] == "wav"


def test_empty_text():
    with pytest.raises(ValueError):
        build_payload("   ")


def test_text_limit():
    with pytest.raises(ValueError):
        build_payload("a" * 2049)


def test_invalid_speed():
    with pytest.raises(ValueError):
        build_payload(
            "Test message",
            speed=2.0,
        )


def test_valid_audio(sample_wav):
    metadata = validate_wav(sample_wav)

    assert metadata["sample_rate"] == 48000

    assert metadata["channels"] == 1

    assert metadata["duration_seconds"] == 1.0


def test_invalid_audio():
    with pytest.raises(TimbreError):
        validate_wav(b"invalid audio")


def test_empty_audio():
    with pytest.raises(TimbreError):
        validate_wav(b"")


@pytest.mark.asyncio
async def test_mocked_timbre(
    monkeypatch,
    sample_wav,
):
    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    def handler(request):
        payload = json.loads(request.content)

        assert request.url.path == ("/api/v1/tts/inference")

        assert request.headers["X-API-Key-ID"] == ("offline-test-key")

        assert payload["language"] == "en-IN"

        return httpx.Response(
            200,
            content=sample_wav,
            headers={"Content-Type": "audio/wav"},
        )

    transport = httpx.MockTransport(handler)

    async with httpx.AsyncClient(transport=transport) as client:
        audio = await synthesize_speech(
            text="Synthetic farmer report.",
            client=client,
        )

    assert audio == sample_wav


@pytest.mark.asyncio
async def test_timbre_api_failure(monkeypatch):
    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    def handler(request):
        return httpx.Response(429)

    transport = httpx.MockTransport(handler)

    async with httpx.AsyncClient(transport=transport) as client:
        with pytest.raises(
            TimbreError,
            match="429",
        ):
            await synthesize_speech(
                text="Test message.",
                client=client,
            )
