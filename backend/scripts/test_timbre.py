import argparse
import asyncio
import json
import tempfile
from pathlib import Path
from time import perf_counter

import httpx

from app.config import settings
from app.services.voice.timbre import (
    DEFAULT_VOICE,
    TimbreError,
    synthesize_speech,
    validate_wav,
)
from app.utils.languages import normalize_language

SAMPLE_TEXTS = {
    "en-IN": ("Your cotton crop report is incomplete. When did you sow this crop?"),
    "hi-IN": ("आपकी कपास की फसल की जानकारी अधूरी है। आपने इस फसल की बुवाई कब की थी?"),
    "mr-IN": ("तुमच्या कापूस पिकाची माहिती अपूर्ण आहे. तुम्ही या पिकाची पेरणी कधी केली?"),
}


async def main():
    parser = argparse.ArgumentParser(description="Aethrix Gnani Timbre test")

    parser.add_argument(
        "--language",
        default="en-IN",
    )

    parser.add_argument(
        "--voice",
        default=DEFAULT_VOICE,
    )

    parser.add_argument(
        "--text",
        default=None,
    )

    parser.add_argument(
        "--speed",
        type=float,
        default=1.0,
    )

    args = parser.parse_args()

    print("=" * 55)
    print("AETHRIX - GNANI TIMBRE TTS TEST")
    print("=" * 55)

    try:
        language = normalize_language(args.language)

        text = args.text or SAMPLE_TEXTS.get(language)

        if not text:
            raise ValueError("Provide --text for this language.")

        print("Model:", settings.gnani_tts_model)
        print("Voice:", args.voice)
        print("Language:", language)
        print("Input text:", text)

        print("\nGenerating speech...")

        start = perf_counter()

        async with httpx.AsyncClient() as client:
            audio = await synthesize_speech(
                text=text,
                client=client,
                language=language,
                voice=args.voice,
                speed=args.speed,
            )

        elapsed = perf_counter() - start

        metadata = validate_wav(audio)

        output_path = Path(tempfile.gettempdir()) / f"aethrix-timbre-{language}.wav"

        output_path.write_bytes(audio)

    except (TimbreError, ValueError, OSError) as exc:
        print("\nTEST FAILED:", str(exc))

        raise SystemExit(1) from None

    print("\nAUDIO METADATA:")

    print(
        json.dumps(
            metadata,
            indent=2,
        )
    )

    print(f"\nGeneration time: {elapsed:.2f} seconds")

    print("\nAudio saved to:")

    print(output_path)

    print("\n" + "=" * 55)
    print("TIMBRE TTS TEST PASSED")
    print("=" * 55)


if __name__ == "__main__":
    asyncio.run(main())
