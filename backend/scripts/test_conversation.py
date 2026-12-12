import argparse
import asyncio
import tempfile
from pathlib import Path

import httpx

from app.services.intelligence.conversation import (
    ConversationSession,
)
from app.services.voice.timbre import TimbreError


async def main():
    parser = argparse.ArgumentParser()

    parser.add_argument(
        "--audio",
        action="store_true",
        help="Use the existing synthetic Prisma audio sample.",
    )

    parser.add_argument(
        "--tts",
        action="store_true",
        help="Generate the final response as WAV audio.",
    )

    args = parser.parse_args()

    session = ConversationSession(
        language="en-IN",
    )

    print("=" * 60)
    print("AETHRIX - COMPLETE CONVERSATION TEST")
    print("=" * 60)

    print("Session ID:", session.session_id)

    async with httpx.AsyncClient() as client:
        # Turn 1: initial farmer input.

        if args.audio:
            audio_path = Path(tempfile.gettempdir()) / "aethrix-prisma-sample.wav"

            turn = await session.process_audio(
                path=audio_path,
                client=client,
            )

        else:
            turn = await session.process_text(
                transcript=(
                    "My cotton crop has yellow leaves "
                    "across the entire two acre field "
                    "for four days."
                ),
                client=client,
            )

        print("\nTURN 1:")
        print(turn.model_dump_json(indent=2))

        assert turn.completed_fields == 4
        assert turn.escalation.flagged
        assert turn.next_field == "sowing_date"

        # Turn 2: sowing date.

        turn = await session.process_text(
            transcript="10 October",
            client=client,
        )

        print("\nTURN 2:")
        print(turn.model_dump_json(indent=2))

        assert turn.completed_fields == 5
        assert turn.next_field == "growth_stage"

        # Turn 3: growth stage.

        turn = await session.process_text(
            transcript="Flowering stage",
            client=client,
        )

        print("\nTURN 3:")
        print(turn.model_dump_json(indent=2))

        assert turn.completed_fields == 6
        assert turn.status == "awaiting_confirmation"

        # Turn 4: area correction.

        turn = await session.process_text(
            transcript="Nahi, paanch acre.",
            client=client,
        )

        print("\nTURN 4:")
        print(turn.model_dump_json(indent=2))

        assert "5" in (turn.report.area_affected or "")

        assert turn.escalation.flagged
        assert "ESC-001" in turn.escalation.matched_rules

        # Generate the full read-back before confirmation.

        if args.tts:
            try:
                audio = await session.generate_audio(
                    turn=turn,
                    client=client,
                )

                path = Path(tempfile.gettempdir()) / "aethrix-conversation-readback.wav"

                path.write_bytes(audio)

                print("\nREAD-BACK AUDIO SAVED:")
                print(path)

            except (TimbreError, OSError) as exc:
                print("TTS TEST FAILED:", str(exc))

                raise SystemExit(1) from None

        # Turn 5: explicit confirmation.

        turn = await session.process_text(
            transcript="Yes",
            client=client,
        )

        print("\nTURN 5:")
        print(turn.model_dump_json(indent=2))

        assert turn.confirmed
        assert turn.escalation.flagged
        assert turn.completed_fields == 6

    print("\n" + "=" * 60)
    print("COMPLETE CONVERSATION TEST PASSED")
    print("=" * 60)

    print("[PASS] Six report fields collected")
    print("[PASS] Voice correction applied")
    print("[PASS] Urgent escalation retained")
    print("[PASS] Report confirmed")
    print("[INFO] Report currently stored in memory only")


if __name__ == "__main__":
    asyncio.run(main())
