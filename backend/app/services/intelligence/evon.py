import asyncio
import json
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime

import httpx

from app.config import settings

# ==========================================
# EVON CONFIGURATION
# ==========================================

MAX_RETRIES = 2

BASE_RETRY_DELAY = 2.0

MAX_RETRY_DELAY = 30.0

RETRYABLE_CODES = {
    "rate_limited",
    "model_overloaded",
}

QUOTA_CODES = {
    "daily_token_quota_exceeded",
    "insufficient_quota",
}


# ==========================================
# EVON SERVICE ERROR
# ==========================================


class EvonError(RuntimeError):
    pass


# ==========================================
# EXTRACT API ERROR CODE
# ==========================================


def get_error_code(response: httpx.Response) -> str:
    try:
        body = response.json()

        if not isinstance(body, dict):
            return ""

        error = body.get("error") or body.get("detail")

        if not isinstance(error, dict):
            return ""

        code = error.get("code") or error.get("error_code") or ""

        return str(code).strip().lower()

    except (ValueError, TypeError):
        return ""


# ==========================================
# READ RETRY-AFTER HEADER
# ==========================================


def get_retry_delay(
    response: httpx.Response,
    attempt: int,
) -> float:

    fallback = BASE_RETRY_DELAY * (2**attempt)

    retry_after = response.headers.get("Retry-After")

    if not retry_after:
        return fallback

    try:
        delay = float(retry_after)

        return max(fallback, delay)

    except ValueError:
        try:
            retry_date = parsedate_to_datetime(retry_after)

            if retry_date.tzinfo is None:
                retry_date = retry_date.replace(tzinfo=UTC)

            seconds = (retry_date - datetime.now(UTC)).total_seconds()

            return max(fallback, seconds)

        except (ValueError, TypeError, OverflowError):
            return fallback


# ==========================================
# SEND REQUEST WITH BOUNDED RETRIES
# ==========================================


async def request_evon(
    client: httpx.AsyncClient,
    url: str,
    headers: dict,
    payload: dict,
) -> httpx.Response:

    for attempt in range(MAX_RETRIES + 1):
        response = await client.post(
            url,
            headers=headers,
            json=payload,
            timeout=settings.gnani_timeout_seconds,
        )

        if response.status_code != 429:
            response.raise_for_status()

            return response

        error_code = get_error_code(response)

        # Daily quota exhaustion is not solved by
        # repeatedly sending the same request.

        if error_code in QUOTA_CODES:
            raise EvonError(
                "Gnani HTTP error: 429. "
                "API quota exhausted. "
                "Check your Gnani dashboard."
            )

        # Retry only known temporary restrictions.

        if error_code not in RETRYABLE_CODES:
            raise EvonError(
                "Gnani HTTP error: 429. "
                "Rate limit or quota restriction. "
                "Check available credits."
            )

        if attempt >= MAX_RETRIES:
            raise EvonError(
                "Gnani HTTP error: 429. "
                "Service remains rate limited "
                "after bounded retries."
            )

        delay = get_retry_delay(
            response=response,
            attempt=attempt,
        )

        if delay > MAX_RETRY_DELAY:
            raise EvonError(f"Gnani HTTP error: 429. Retry after {delay:.0f} seconds.")

        print(
            f"[EVON] Rate limited. "
            f"Retrying in {delay:.1f} seconds "
            f"({attempt + 1}/{MAX_RETRIES})."
        )

        await asyncio.sleep(delay)

    raise EvonError("Gnani request could not be completed.")


# ==========================================
# GENERATE STRUCTURED JSON
# ==========================================


async def generate_json(
    system_prompt: str,
    user_prompt: str,
    client: httpx.AsyncClient,
) -> dict:

    if not settings.gnani_configured:
        raise EvonError("Gnani API key is not configured.")

    url = f"{settings.gnani_base_url.rstrip('/')}/v1/chat/completions"

    headers = {
        "X-API-Key-ID": (settings.gnani_api_key.get_secret_value().strip()),
        "Content-Type": "application/json",
    }

    payload = {
        "model": settings.gnani_llm_model,
        "messages": [
            {
                "role": "system",
                "content": system_prompt,
            },
            {
                "role": "user",
                "content": user_prompt,
            },
        ],
        "temperature": 0,
        "max_tokens": 1200,
        "reasoning_effort": "none",
        "stream": False,
        "response_format": {
            "type": "json_object",
        },
    }

    try:
        response = await request_evon(
            client=client,
            url=url,
            headers=headers,
            payload=payload,
        )

        data = response.json()

        choice = data["choices"][0]

        if choice.get("finish_reason") != "stop":
            raise EvonError("Evon returned an incomplete response.")

        content = choice["message"]["content"]

        if not isinstance(content, str):
            raise EvonError("Invalid Evon response content.")

        result = json.loads(content)

        if not isinstance(result, dict):
            raise EvonError("Evon did not return a JSON object.")

        return result

    except httpx.HTTPStatusError as exc:
        raise EvonError(f"Gnani HTTP error: {exc.response.status_code}") from None

    except httpx.TimeoutException:
        raise EvonError("Gnani Evon request timed out.") from None

    except httpx.RequestError:
        raise EvonError("Unable to connect to Gnani Evon.") from None

    except (
        ValueError,
        KeyError,
        IndexError,
        TypeError,
    ):
        raise EvonError("Invalid JSON response from Gnani Evon.") from None
