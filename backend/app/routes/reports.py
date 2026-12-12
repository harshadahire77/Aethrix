from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from app.schemas.crop_report import CropReport
from pydantic import BaseModel, ConfigDict

from app.routes.auth import get_current_user
from app.security.clerk import AuthenticatedUser
from app.services.persistence.supabase_client import get_supabase_client

router = APIRouter(
    prefix="/api/reports",
    tags=["Crop Reports"],
)
class ReportCreate(CropReport):
    pass


@router.post("/", status_code=201)
async def create_report(
    payload: ReportCreate,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
):
    try:
        db = get_supabase_client()

        result = (
            db.table("crop_reports")
            .insert({
                "clerk_user_id": user.user_id,
                **payload.model_dump(),
                "report_confirmed": False,
                "completeness": payload.completeness,
            })
            .select("*")
            .single()
            .execute()
        )

        return result.data

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to create crop report.",
        ) from None

class ReportUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    crop: str | None = None
    sowing_date: str | None = None
    growth_stage: str | None = None
    symptom: str | None = None
    area_affected: str | None = None
    since_when: str | None = None


@router.get("/")
async def list_reports(
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    try:
        db = get_supabase_client()

        result = (
            db.table("crop_reports")
            .select("*")
            .eq("clerk_user_id", user.user_id)
            .order("created_at", desc=True)
            .range(offset, offset + limit - 1)
            .execute()
        )

        return {
            "reports": result.data,
            "limit": limit,
            "offset": offset,
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve crop reports.",
        ) from None


@router.get("/{report_id}")
async def get_report(
    report_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
):
    try:
        db = get_supabase_client()

        result = (
            db.table("crop_reports")
            .select("*")
            .eq("report_id", report_id)
            .eq("clerk_user_id", user.user_id)
            .limit(1)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Report not found.")

        return result.data[0]

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to retrieve crop report.",
        ) from None


@router.patch("/{report_id}")
async def update_report(
    report_id: str,
    payload: ReportUpdate,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
):
    if not payload.model_fields_set:
        raise HTTPException(
            status_code=400,
            detail="Provide at least one field to update.",
        )

    try:
        db = get_supabase_client()

        result = (
            db.table("crop_reports")
            .update(payload.model_dump(exclude_unset=True))
            .select("*")
            .eq("report_id", report_id)
            .eq("clerk_user_id", user.user_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Report not found.")

        return result.data[0]

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to update crop report.",
        ) from None


@router.delete("/{report_id}")
async def delete_report(
    report_id: str,
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
):
    try:
        db = get_supabase_client()

        result = (
            db.table("crop_reports")
            .delete()
            .select("*")
            .eq("report_id", report_id)
            .eq("clerk_user_id", user.user_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Report not found.")

        return {"deleted": True, "report_id": report_id}

    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=503,
            detail="Unable to delete crop report.",
        ) from None
