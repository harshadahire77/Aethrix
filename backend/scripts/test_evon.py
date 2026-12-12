import argparse
import asyncio

import httpx

from app.services.intelligence.evon import EvonError
from app.services.intelligence.extraction import (
    extract_report,
)

DEFAULT_TRANSCRIPT = (
    "My cotton crop has yellow leaves across the entire two acre field for four days."
)


async def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--text",
        default=DEFAULT_TRANSCRIPT,
    )

    args = parser.parse_args()

    print("=" * 55)
    print("AETHRIX - EVON REPORT EXTRACTION TEST")
    print("=" * 55)

    print("\nINPUT TRANSCRIPT:")
    print(args.text)

    try:
        async with httpx.AsyncClient() as client:
            result = await extract_report(
                transcript=args.text,
                client=client,
            )

    except (EvonError, ValueError) as exc:
        print("\nTEST FAILED:", str(exc))

        raise SystemExit(1) from None

    print("\nSTRUCTURED CROP REPORT:")

    print(result.model_dump_json(indent=2))

    print("\nREPORT COMPLETENESS:")

    print(f"{result.completed_fields}/6 fields")

    print(f"{result.completeness}% complete")

    if result.next_question:
        print("\nNEXT QUESTION:")
        print(result.next_question)

    else:
        print("\nReport ready for confirmation.")

    print("\n" + "=" * 55)
    print("EVON EXTRACTION TEST PASSED")
    print("=" * 55)


if __name__ == "__main__":
    asyncio.run(main())
