from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

# ==========================================
# ENVIRONMENT CONFIGURATION
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

ENV_FILE = BASE_DIR / ".env"


# ==========================================
# APPLICATION SETTINGS
# ==========================================


class Settings(BaseSettings):
    app_name: str = "Aethrix"
    app_version: str = "0.1.0"
    app_env: str = "development"

    frontend_url: str = "http://localhost:5173"

    # Gnani API configuration

    gnani_api_key: SecretStr = SecretStr("")

    gnani_base_url: str = "https://api.vachana.ai"

    gnani_stt_ws_url: str = "wss://api.vachana.ai/stt/v3/stream"

    # Gnani AI models

    gnani_stt_model: str = "prisma-v3.0"

    gnani_llm_model: str = "evon-v3.5"

    gnani_tts_model: str = "timbre-v3.0"

    # Audio configuration

    gnani_sample_rate: int = 16000

    gnani_timeout_seconds: float = 45.0

    # Load environment variables
    # Clerk authentication
    clerk_issuer: str = ""
    SUPABASE_URL=https://iccbwhzsmvjchabquuat.supabase.co
    SUPABASE_SERVICE_ROLE_KEY=sb_publishable_NKwn3bAKeaiUe3b4EAK4rg_ZDdAAuSC
    from functools import lru_cache

from supabase import Client, create_client

from app.config import settings


@lru_cache
def get_supabase_client() -> Client:
    url = settings.supabase_url
    key = settings.supabase_service_role_key

    if not url or not key:
        raise RuntimeError(
            "Supabase credentials are not configured."
        )

    return create_client(url, key)
    clerk_authorized_parties: str = "http://localhost:5173"
    model_config = SettingsConfigDict(
        env_file=ENV_FILE,
        env_file_encoding="utf-8-sig",
        case_sensitive=False,
        extra="ignore",
    )

    # Check whether the API key is configured

    @property
    def gnani_configured(self) -> bool:

        key = self.gnani_api_key.get_secret_value().strip()

        return bool(key)


# ==========================================
# CACHED APPLICATION SETTINGS
# ==========================================


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
