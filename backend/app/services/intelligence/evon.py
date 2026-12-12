import json

import httpx

from app.config import settings


class EvonError(RuntimeError):
    pass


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
        "response_format": {"type": "json_object"},
    }

    try:
        response = await client.post(
            url,
            headers=headers,
            json=payload,
            timeout=settings.gnani_timeout_seconds,
        )

        response.raise_for_status()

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
