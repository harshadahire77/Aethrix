from supabase import Client


def save_conversation_turn(
    db: Client,
    clerk_user_id: str,
    turn,
) -> None:
    """Save a conversation turn, crop report, and escalation."""

    db.table("users").upsert({
        "clerk_user_id": clerk_user_id,
    }).execute()

    db.table("voice_sessions").upsert({
        "session_id": turn.session_id,
        "clerk_user_id": clerk_user_id,
        "language": turn.language,
        "status": turn.status,
    }).execute()

    report = turn.report.model_dump()

    saved_report = (
        db.table("crop_reports")
        .upsert({
            "clerk_user_id": clerk_user_id,
            "session_id": turn.session_id,
            **report,
            "report_confirmed": turn.confirmed,
            "completeness": turn.completeness,
        }, on_conflict="session_id")
        .select("report_id")
        .single()
        .execute()
    )

    report_id = saved_report.data["report_id"]

    saved_turn = (
        db.table("conversation_turns")
        .upsert({
            "session_id": turn.session_id,
            "clerk_user_id": clerk_user_id,
            "turn_number": turn.turn_number,
            "language": turn.language,
            "transcript": turn.transcript,
            "status": turn.status,
            "report_snapshot": report,
            "missing_fields": turn.missing_fields,
            "completed_fields": turn.completed_fields,
            "completeness": turn.completeness,
            "escalation_snapshot": turn.escalation.model_dump(),
            "next_field": turn.next_field,
            "ai_reply": turn.reply,
            "confirmed": turn.confirmed,
        }, on_conflict="session_id,turn_number")
        .select("turn_id")
        .single()
        .execute()
    )

    turn_id = saved_turn.data["turn_id"]
    escalation = turn.escalation

    if escalation.requires_escalation or escalation.flagged:
        db.table("escalations").upsert({
            "clerk_user_id": clerk_user_id,
            "session_id": turn.session_id,
            "report_id": report_id,
            "turn_id": turn_id,
            "requires_escalation": escalation.requires_escalation,
            "flagged": escalation.flagged,
            "severity": escalation.severity,
            "matched_rules": escalation.matched_rules,
            "reasons": escalation.reasons,
            "message": escalation.message,
            "rule_version": escalation.rule_version,
        }, on_conflict="turn_id").execute()
