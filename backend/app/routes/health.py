from fastapi import APIRouter

from app.config import settings

router = APIRouter(
    prefix="/api",
    tags=["Health"],
)


@router.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
    }
