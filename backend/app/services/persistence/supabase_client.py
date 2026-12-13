from functools import lru_cache

from supabase import Client, create_client

from app.config import settings


@lru_cache
def get_supabase_client() -> Client:
    url = settings.supabase_url.strip()
    key = settings.supabase_service_role_key.get_secret_value().strip()

    if not url or not key:
        raise RuntimeError("Supabase credentials are not configured.")
    if not url.startswith("https://"):
        raise RuntimeError("SUPABASE_URL must use HTTPS.")
    if key.startswith("sb_publishable_"):
        raise RuntimeError("Use a server-side Supabase secret or legacy service_role key.")

    return create_client(url, key)
