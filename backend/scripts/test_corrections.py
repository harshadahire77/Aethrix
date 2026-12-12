import argparse
import asyncio

import httpx

from app.schemas.crop_report import CropReport
from app.services.intelligence.corrections import correct_report
from app.services.intelligence.escalation import evaluate_escalation
from app.services.intelligence.evon import EvonError


async def main():
    parser = argparse.ArgumentParser(description="Aethrix voice correction test")

    parser.add_argument(
        "--text",
        default="Nahi, paanch acre.",
    )

    parser.add_argument(
        "--field",
        default=None,
    )

    args = parser.parse_args()

    # Original synthetic farmer report

    previous_report = CropReport(
        crop="cotton",
        sowing_date=None,
        growth_stage=None,
        symptom="yellow leaves",
        area_affected="entire 2 acre field",
        since_when="4 days",
    )

    print("=" * 55)
    print("AETHRIX - VOICE CORRECTION TEST")
    print("=" * 55)

    print("\nORIGINAL REPORT:")

    print(previous_report.model_dump_json(indent=2))

    # Evaluate and retain the original escalation.

    previous_escalation = evaluate_escalation(previous_report)

    print("\nORIGINAL ESCALATION:")

    print(previous_escalation.model_dump_json(indent=2))

    print("\nFARMER CORRECTION:")
    print(args.text)

    # Send correction to Gnani Evon.

    try:
        async with httpx.AsyncClient() as client:
            result = await correct_report(
                previous_report=previous_report,
                correction=args.text,
                client=client,
                expected_field=args.field,
            )

    except (EvonError, ValueError) as exc:
        print("\nTEST FAILED:", str(exc))

        raise SystemExit(1) from None

    print("\nUPDATED REPORT:")

    print(result.model_dump_json(indent=2))

    # Preserve earlier escalation warnings.

    updated_escalation = evaluate_escalation(
        report=result.report,
        previous=previous_escalation,
    )

    print("\nUPDATED ESCALATION:")

    print(updated_escalation.model_dump_json(indent=2))

    # Identify changed report fields.

    changes = [
        field
        for field in previous_report.model_dump()
        if getattr(previous_report, field) != getattr(result.report, field)
    ]

    print("\nCHANGED FIELDS:")
    print(changes)

    # Verify default area correction.

    if args.text == "Nahi, paanch acre." and args.field is None:
        assert changes == ["area_affected"], "Unexpected report fields changed."

        assert "5" in (result.report.area_affected or ""), "Area correction failed."

        print("[PASS] Area corrected successfully.")

        print("[PASS] Other report fields preserved.")

    # Verify escalation retention.

    if previous_escalation.requires_escalation:
        assert updated_escalation.requires_escalation, (
            "Previous escalation warning was lost."
        )

        assert updated_escalation.flagged, "Report escalation flag was lost."

        assert set(previous_escalation.matched_rules).issubset(
            updated_escalation.matched_rules
        ), "Previous escalation rules were lost."

        print("[PASS] Urgent escalation retained.")

    # Report completeness.

    print("\nREPORT COMPLETENESS:")

    print(f"{result.completed_fields}/6 fields")

    print(f"{result.completeness}% complete")

    if result.next_question:
        print("\nNEXT QUESTION:")
        print(result.next_question)

    print("\n" + "=" * 55)
    print("VOICE CORRECTION TEST PASSED")
    print("=" * 55)


if __name__ == "__main__":
    asyncio.run(main())
