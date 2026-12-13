
from uuid import uuid4

from app.schemas.conversation import ConversationTurn
from app.schemas.crop_report import CropReport
from app.services.intelligence.escalation import evaluate_escalation
from app.services.persistence.repository import save_conversation_turn
from app.services.persistence.supabase_client import get_supabase_client


def main():
    db = get_supabase_client()

    test_id = uuid4().hex
    user_id = f"user_aethrix_synthetic_{test_id}"
    session_id = str(uuid4())

    report = CropReport(
        crop="Cotton",
        sowing_date="2026-10-10",
        growth_stage="Flowering",
        symptom="Widespread yellowing of leaves",
        area_affected="Entire 2 acre field",
        since_when="4 days",
    )

    escalation = evaluate_escalation(report)

    turn = ConversationTurn(
        session_id=session_id,
        turn_number=1,
        language="en-IN",
        transcript="Synthetic database integration test",
        status="confirmed",
        report=report,
        missing_fields=[],
        completed_fields=6,
        completeness=100.0,
        escalation=escalation,
        next_field=None,
        reply="Synthetic report confirmed.",
        confirmed=True,
    )

    print("TEST USER:", user_id)
    print("TEST SESSION:", session_id)

    save_conversation_turn(
        db=db,
        clerk_user_id=user_id,
        turn=turn,
    )

    tables = [
        "users",
        "voice_sessions",
        "crop_reports",
        "conversation_turns",
        "escalations",
    ]

    for table in tables:
        result = (
            db.table(table)
            .select("clerk_user_id")
            .eq("clerk_user_id", user_id)
            .execute()
        )

        if not result.data:
            raise RuntimeError(f"{table}: No record found")

        print(f"{table}: SAVED SUCCESSFULLY")

    print("DATABASE PERSISTENCE TEST PASSED")


if __name__ == "__main__":
    main()
