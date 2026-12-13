from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes.auth import router as auth_router
from app.routes.health import router as health_router
from app.routes.reports import router as reports_router
from app.routes.voice import router as voice_router

app = FastAPI(
    title="Aethrix API",
    description=(
        "Multilingual agricultural voice assistant "
        "for structured crop-health reporting, "
        "voice corrections and agricultural "
        "officer referral."
    ),
    version=settings.app_version,
    docs_url="/docs",
    redoc_url="/redoc",
)


# Allow the existing React frontend.

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_url.rstrip("/"),
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Register API routes.

app.include_router(health_router)
app.include_router(voice_router)
app.include_router(auth_router)
app.include_router(reports_router)


@app.get("/", tags=["Root"])
async def root():
    return {
        "service": "Aethrix Backend",
        "tagline": "Voice for the Field",
        "hackathon": "Hack Odisha 6.0",
        "track": "Gnani Voice AI",
        "domain": "Agriculture",
        "problem_statement": ("PS1 - Voice Crop-Health Log for Farmers"),
        "version": settings.app_version,
        "documentation": "/docs",
        "status": "running",
    }
