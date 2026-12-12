import httpx

from app.config import settings


def main():
    print("=" * 50)
    print("AETHRIX - GNANI API CONNECTIVITY TEST")
    print("=" * 50)

    # Check API configuration
    if not settings.gnani_configured:
        print("ERROR: Gnani API key is not configured.")
        print("Check backend/.env")
        raise SystemExit(1)

    print("[OK] API key configured")

    url = f"{settings.gnani_base_url.rstrip('/')}/v1/chat/completions"

    headers = {
        "X-API-Key-ID": (settings.gnani_api_key.get_secret_value()),
        "Content-Type": "application/json",
    }

    payload = {
        "model": settings.gnani_llm_model,
        "messages": [
            {
                "role": "system",
                "content": (
                    "You are Aethrix, a crop-health "
                    "reporting assistant for farmers. "
                    "Do not provide pesticide names, "
                    "dosages or treatment advice."
                ),
            },
            {
                "role": "user",
                "content": "Introduce yourself in one sentence.",
            },
        ],
        "temperature": 0.2,
        "max_tokens": 128,
        "reasoning_effort": "none",
        "stream": False,
    }

    print("[OK] Model:", settings.gnani_llm_model)
    print("[OK] Endpoint:", url)
    print("\nSending request to Gnani API...")

    try:
        response = httpx.post(
            url,
            headers=headers,
            json=payload,
            timeout=settings.gnani_timeout_seconds,
        )

        print("HTTP status:", response.status_code)

        response.raise_for_status()

        data = response.json()

        answer = data["choices"][0]["message"]["content"]

        if not isinstance(answer, str) or not answer.strip():
            print("ERROR: Empty model response.")
            raise SystemExit(1)

        print("\n" + "=" * 50)
        print("GNANI API CONNECTION SUCCESSFUL")
        print("=" * 50)

        print("\nAI Response:")
        print(answer)

    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code

        errors = {
            400: "Invalid request parameters.",
            401: "Invalid API key.",
            403: "Model access denied.",
            404: "Endpoint or model not found.",
            429: "Rate limit or quota exceeded.",
        }

        print(
            "ERROR:",
            errors.get(status, f"HTTP error {status}"),
        )

        raise SystemExit(1) from None

    except httpx.TimeoutException:
        print("ERROR: Request timed out.")
        raise SystemExit(1) from None

    except httpx.RequestError:
        print("ERROR: Could not connect to Gnani.")
        raise SystemExit(1) from None

    except (ValueError, KeyError, IndexError, TypeError):
        print("ERROR: Unexpected API response.")
        raise SystemExit(1) from None


if __name__ == "__main__":
    main()
