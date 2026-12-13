import logging
from datetime import datetime
from typing import Annotated

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from postgrest.exceptions import APIError
from pydantic import BaseModel

from app.routes.auth import get_current_user
from app.schemas.crop_report import CropReport
from app.security.clerk import AuthenticatedUser
from app.services.intelligence.escalation import EscalationResult
from app.services.persistence.supabase_client import get_supabase_client

router = APIRouter(prefix="/api/reports", tags=["Reports"])
logger = logging.getLogger(__name__)


class SavedReport(BaseModel):
    session_id: str
    language: str
    confirmed: bool = True
    report: CropReport
    escalation: EscalationResult
    saved_at: datetime


class ReportsResponse(BaseModel):
    reports: list[SavedReport]
    next_offset: int | None


@router.get("", response_model=ReportsResponse)
def list_reports(
    response: Response,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ReportsResponse:
    """Return only confirmed snapshots owned by the authenticated Clerk user."""
    response.headers["Cache-Control"] = "private, no-store"
    try:
        db = get_supabase_client()
        result = (
            db.table("conversation_turns")
            .select(
                "session_id,language,report_snapshot,escalation_snapshot,created_at"
            )
            .eq("clerk_user_id", user.user_id)
            .eq("confirmed", True)
            .eq("status", "confirmed")
            .order("created_at", desc=True)
            .order("turn_id", desc=True)
            .range(offset, offset + limit)
            .execute()
        )
        rows = result.data
        reports = []
        for row in rows[:limit]:
            report = CropReport.model_validate(row["report_snapshot"])
            if not report.is_complete:
                raise ValueError("Incomplete confirmed report.")
            reports.append(
                SavedReport(
                    session_id=row["session_id"],
                    language=row["language"],
                    report=report,
                    escalation=EscalationResult.model_validate(
                        row["escalation_snapshot"]
                    ),
                    saved_at=row["created_at"],
                )
            )
        return ReportsResponse(
            reports=reports,
            next_offset=offset + limit if len(rows) > limit else None,
        )
    except (
        APIError, httpx.HTTPError, RuntimeError, ValueError, KeyError, TypeError
    ) as exc:
        # Do not expose database errors, credentials or report content.
        logger.warning("Report retrieval failed: %s", type(exc).__name__)
        raise HTTPException(503, "Report history is temporarily unavailable.") from None
