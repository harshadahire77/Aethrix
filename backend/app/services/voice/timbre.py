import io
import wave

import httpx

from app.config import settings
from app.utils.languages import normalize_language

# ==========================================
# TIMBRE CONFIGURATION
# ==========================================

DEFAULT_VOICE = "Sunaina"

DEFAULT_SAMPLE_RATE = 48000

MAX_TEXT_LENGTH = 2048

MAX_AUDIO_BYTES = 32 * 1024 * 1024

TTS_ENDPOINT = "/api/v1/tts/inference"


# ==========================================
# TIMBRE SERVICE ERROR
# ==========================================


class TimbreError(RuntimeError):
    pass


# ==========================================
# WAV AUDIO VALIDATION
# ==========================================


def validate_wav(audio: bytes) -> dict:
    if not audio:
        raise TimbreError("Empty audio response.")

    if len(audio) > MAX_AUDIO_BYTES:
        raise TimbreError("Audio response is too large.")

    try:
        with wave.open(io.BytesIO(audio), "rb") as wav:
            sample_rate = wav.getframerate()
            channels = wav.getnchannels()
            sample_width = wav.getsampwidth()
            frames = wav.getnframes()

            if frames <= 0 or sample_rate <= 0:
                raise TimbreError("Generated audio contains no samples.")

            pcm = wav.readframes(frames)

            if len(pcm) != frames * channels * sample_width:
                raise TimbreError("Generated audio is incomplete.")

            return {
                "sample_rate": sample_rate,
                "channels": channels,
                "sample_width": sample_width,
                "duration_seconds": round(frames / sample_rate, 2),
                "size_bytes": len(audio),
            }

    except (wave.Error, EOFError):
        raise TimbreError("Gnani returned invalid WAV audio.") from None


# ==========================================
# BUILD TTS REQUEST
# ==========================================


def build_payload(
    text: str,
    language: str = "en-IN",
    voice: str = DEFAULT_VOICE,
    speed: float = 1.0,
) -> dict:
    text = text.strip()

    if not text:
        raise ValueError("Speech text cannot be empty.")

    if len(text) > MAX_TEXT_LENGTH:
        raise ValueError("Speech text exceeds 2048 characters.")

    language = normalize_language(language)

    voice = voice.strip()

    if not voice:
        raise ValueError("Voice cannot be empty.")

    if not 0.8 <= speed <= 1.2:
        raise ValueError("Timbre v3.0 speed must be between 0.8 and 1.2.")

    return {
        "text": text,
        "model": settings.gnani_tts_model,
        "voice": voice,
        "language": language,
        "speed": speed,
        "audio_config": {
            "sample_rate": DEFAULT_SAMPLE_RATE,
            "container": "wav",
        },
    }


# ==========================================
# GNANI TIMBRE SPEECH SYNTHESIS
# ==========================================


async def synthesize_speech(
    text: str,
    client: httpx.AsyncClient,
    language: str = "en-IN",
    voice: str = DEFAULT_VOICE,
    speed: float = 1.0,
) -> bytes:
    if not settings.gnani_configured:
        raise TimbreError("Gnani API key is not configured.")

    payload = build_payload(
        text=text,
        language=language,
        voice=voice,
        speed=speed,
    )

    url = f"{settings.gnani_base_url.rstrip('/')}{TTS_ENDPOINT}"

    headers = {
        "X-API-Key-ID": (settings.gnani_api_key.get_secret_value().strip()),
        "Content-Type": "application/json",
        "Accept": "audio/wav",
    }

    try:
        async with client.stream(
            "POST",
            url,
            headers=headers,
            json=payload,
            timeout=settings.gnani_timeout_seconds,
        ) as response:
            response.raise_for_status()

            buffer = bytearray()

            async for chunk in response.aiter_bytes():
                buffer.extend(chunk)

                if len(buffer) > MAX_AUDIO_BYTES:
                    raise TimbreError("Audio response is too large.")

    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code

        messages = {
            400: "Invalid model, voice or request.",
            401: "Invalid Gnani API key.",
            403: "Timbre model access denied.",
            429: "Gnani quota or rate limit reached.",
        }

        raise TimbreError(
            f"HTTP {status}: {messages.get(status, 'TTS request failed.')}"
        ) from None

    except httpx.TimeoutException:
        raise TimbreError("Gnani Timbre request timed out.") from None

    except httpx.RequestError:
        raise TimbreError("Unable to connect to Gnani Timbre.") from None

    audio = bytes(buffer)

    validate_wav(audio)

    return audio
