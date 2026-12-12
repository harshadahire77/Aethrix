import argparse
import asyncio
import json
import tempfile
from pathlib import Path

from websockets.exceptions import WebSocketException

from app.services.voice.prisma import (
    PrismaError,
    transcribe_wav,
)


async def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--audio",
        default=str(Path(tempfile.gettempdir()) / "aethrix-prisma-sample.wav"),
    )

    parser.add_argument(
        "--language",
        default="en-IN",
    )

    args = parser.parse_args()

    print("=" * 50)
    print("AETHRIX - PRISMA STREAMING TEST")
    print("=" * 50)

    print("Audio:", args.audio)
    print("Language:", args.language)

    try:
        result = await transcribe_wav(
            path=args.audio,
            language=args.language,
        )

    except (
        TimeoutError,
        PrismaError,
        OSError,
        ValueError,
        EOFError,
        WebSocketException,
    ) as exc:
        print("TEST FAILED:", type(exc).__name__)

        if isinstance(exc, PrismaError):
            print(str(exc))

        raise SystemExit(1) from None

    print("\n" + "=" * 50)
    print("PRISMA STREAMING TEST PASSED")
    print("=" * 50)

    print(
        json.dumps(
            result,
            indent=2,
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    asyncio.run(main())
