import httpx
import pytest

from app.main import app


@pytest.fixture
def transport():
    return httpx.ASGITransport(app=app)


@pytest.mark.asyncio
async def test_root(transport):
    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get("/")

    assert response.status_code == 200

    data = response.json()

    assert data["service"] == "Aethrix Backend"
    assert data["status"] == "running"


@pytest.mark.asyncio
async def test_health(transport):
    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get("/api/health")

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "healthy"
    assert data["service"] == "Aethrix"


@pytest.mark.asyncio
async def test_openapi(transport):
    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get("/openapi.json")

    assert response.status_code == 200

    assert response.json()["info"]["title"] == "Aethrix API"


@pytest.mark.asyncio
async def test_health_does_not_expose_secrets(transport):
    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get("/api/health")

    assert response.status_code == 200

    data = response.json()

    assert "gnani_api_key" not in data
    assert "api_key" not in data
