from functools import lru_cache

from supabase import Client, create_client

from app.config import settings


@lru_cache
def get_supabase_client() -> Client:
    url = settings.supabase_url
    key = settings.supabase_service_role_key.get_secret_value()

    if not url or not key:
        raise RuntimeError(
            "Supabase environment variables are missing."
        )

    return create_client(url, key)
