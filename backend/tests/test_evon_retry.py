import json

import httpx
import pytest
from pydantic import SecretStr

from app.config import settings
from app.services.intelligence import evon
from app.services.intelligence.evon import (
    EvonError,
    generate_json,
)


@pytest.fixture
def mock_key(monkeypatch):
    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )


@pytest.mark.asyncio
async def test_retry_after_rate_limit(
    mock_key,
    monkeypatch,
):
    calls = 0
    delays = []

    async def fake_sleep(seconds):
        delays.append(seconds)

    monkeypatch.setattr(
        evon.asyncio,
        "sleep",
        fake_sleep,
    )

    def handler(request):
        nonlocal calls

        calls += 1

        if calls == 1:
            return httpx.Response(
                429,
                headers={"Retry-After": "3"},
                json={
                    "detail": {
                        "error_code": "RATE_LIMITED",
                    }
                },
            )

        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "finish_reason": "stop",
                        "message": {"content": json.dumps({"crop": "cotton"})},
                    }
                ]
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        result = await generate_json(
            "Extract crop information.",
            "Cotton crop.",
            client,
        )

    assert result == {"crop": "cotton"}
    assert calls == 2
    assert delays == [3.0]


@pytest.mark.asyncio
async def test_daily_quota_not_retried(mock_key):
    calls = 0

    def handler(request):
        nonlocal calls

        calls += 1

        return httpx.Response(
            429,
            json={
                "error": {
                    "code": "daily_token_quota_exceeded",
                }
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(
            EvonError,
            match="quota exhausted",
        ):
            await generate_json(
                "Test",
                "Synthetic report",
                client,
            )

    assert calls == 1


@pytest.mark.asyncio
async def test_maximum_retry_limit(
    mock_key,
    monkeypatch,
):
    calls = 0

    async def fake_sleep(seconds):
        pass

    monkeypatch.setattr(
        evon.asyncio,
        "sleep",
        fake_sleep,
    )

    def handler(request):
        nonlocal calls

        calls += 1

        return httpx.Response(
            429,
            json={
                "detail": {
                    "error_code": "RATE_LIMITED",
                }
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(
            EvonError,
            match="bounded retries",
        ):
            await generate_json(
                "Test",
                "Synthetic report",
                client,
            )

    assert calls == 3


@pytest.mark.asyncio
async def test_long_retry_after_not_retried(
    mock_key,
):
    calls = 0

    def handler(request):
        nonlocal calls

        calls += 1

        return httpx.Response(
            429,
            headers={"Retry-After": "120"},
            json={
                "detail": {
                    "error_code": "RATE_LIMITED",
                }
            },
        )

    async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
        with pytest.raises(
            EvonError,
            match="Retry after",
        ):
            await generate_json(
                "Test",
                "Synthetic report",
                client,
            )

    assert calls == 1
