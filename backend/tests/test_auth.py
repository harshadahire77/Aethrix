from datetime import UTC, datetime
from types import SimpleNamespace

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from app.config import settings
from app.main import app
from app.security import clerk
from app.security.clerk import (
    AuthenticationError,
    verify_clerk_token,
)

TEST_ISSUER = "https://test.clerk.accounts.dev"

TEST_ORIGIN = "http://localhost:5173"


# ==========================================
# SYNTHETIC RSA SIGNING KEY
# ==========================================


@pytest.fixture(scope="module")
def private_key():
    return rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )


# ==========================================
# MOCK CLERK JWKS CONFIGURATION
# ==========================================


@pytest.fixture(autouse=True)
def mock_clerk(monkeypatch, private_key):

    monkeypatch.setattr(
        settings,
        "clerk_issuer",
        TEST_ISSUER,
    )

    monkeypatch.setattr(
        settings,
        "clerk_authorized_parties",
        TEST_ORIGIN,
    )

    class FakeJWKSClient:
        def get_signing_key_from_jwt(self, token):
            return SimpleNamespace(
                key=private_key.public_key(),
            )

    monkeypatch.setattr(
        clerk,
        "get_jwks_client",
        lambda issuer: FakeJWKSClient(),
    )


# ==========================================
# GENERATE SYNTHETIC CLERK TOKEN
# ==========================================


@pytest.fixture
def make_token(private_key):
    def create(**overrides):
        now = int(datetime.now(UTC).timestamp())

        claims = {
            "iss": TEST_ISSUER,
            "sub": "user_test123",
            "sid": "sess_test123",
            "azp": TEST_ORIGIN,
            "iat": now,
            "nbf": now - 5,
            "exp": now + 60,
        }

        claims.update(overrides)

        return jwt.encode(
            claims,
            private_key,
            algorithm="RS256",
            headers={
                "kid": "test-key",
                "typ": "JWT",
            },
        )

    return create


# ==========================================
# TEST 1: VALID CLERK TOKEN
# ==========================================


@pytest.mark.asyncio
async def test_valid_token(make_token):
    user = await verify_clerk_token(make_token())

    assert user.user_id == "user_test123"

    assert user.session_id == "sess_test123"

    assert user.authorized_party == TEST_ORIGIN


# ==========================================
# TEST 2: EXPIRED TOKEN
# ==========================================


@pytest.mark.asyncio
async def test_expired_token(make_token):
    token = make_token(
        exp=1,
    )

    with pytest.raises(
        AuthenticationError,
        match="expired",
    ):
        await verify_clerk_token(token)


# ==========================================
# TEST 3: INVALID ISSUER
# ==========================================


@pytest.mark.asyncio
async def test_invalid_issuer(make_token):
    token = make_token(
        iss="https://untrusted.example",
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 4: UNAUTHORIZED ORIGIN
# ==========================================


@pytest.mark.asyncio
async def test_invalid_origin(make_token):
    token = make_token(
        azp="https://untrusted.example",
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 5: PENDING CLERK SESSION
# ==========================================


@pytest.mark.asyncio
async def test_pending_session(make_token):
    token = make_token(
        sts="pending",
    )

    with pytest.raises(
        AuthenticationError,
        match="pending",
    ):
        await verify_clerk_token(token)


# ==========================================
# TEST 6: INVALID USER ID
# ==========================================


@pytest.mark.asyncio
async def test_invalid_user_id(make_token):
    token = make_token(
        sub="invalid-user",
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 7: INVALID SESSION ID
# ==========================================


@pytest.mark.asyncio
async def test_invalid_session_id(make_token):
    token = make_token(
        sid="invalid-session",
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 8: TOKEN NOT YET VALID
# ==========================================


@pytest.mark.asyncio
async def test_future_token(make_token):
    now = int(datetime.now(UTC).timestamp())

    token = make_token(
        nbf=now + 120,
        exp=now + 180,
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 9: INVALID SIGNATURE
# ==========================================


@pytest.mark.asyncio
async def test_invalid_signature(make_token):
    token = make_token()

    claims = jwt.decode(
        token,
        options={
            "verify_signature": False,
        },
    )

    attacker_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )

    forged_token = jwt.encode(
        claims,
        attacker_key,
        algorithm="RS256",
        headers={
            "kid": "test-key",
            "typ": "JWT",
        },
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(forged_token)


# ==========================================
# TEST 10: UNSUPPORTED SIGNING ALGORITHM
# ==========================================


@pytest.mark.asyncio
async def test_wrong_algorithm():
    token = jwt.encode(
        {
            "sub": "user_test123",
        },
        "offline-synthetic-secret-key-123456",
        algorithm="HS256",
        headers={
            "kid": "test-key",
        },
    )

    with pytest.raises(AuthenticationError):
        await verify_clerk_token(token)


# ==========================================
# TEST 11: MISSING AUTHORIZATION HEADER
# ==========================================


@pytest.mark.asyncio
async def test_missing_authorization():
    transport = httpx.ASGITransport(app=app)

    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get("/api/auth/me")

    assert response.status_code == 401


# ==========================================
# TEST 12: INVALID BEARER TOKEN
# ==========================================


@pytest.mark.asyncio
async def test_invalid_bearer_token():
    transport = httpx.ASGITransport(app=app)

    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get(
            "/api/auth/me",
            headers={
                "Authorization": "Bearer invalid-token",
            },
        )

    assert response.status_code == 401


# ==========================================
# TEST 13: AUTHENTICATED HTTP REQUEST
# ==========================================


@pytest.mark.asyncio
async def test_authenticated_request(make_token):
    token = make_token()

    transport = httpx.ASGITransport(app=app)

    async with httpx.AsyncClient(
        transport=transport,
        base_url="http://testserver",
    ) as client:
        response = await client.get(
            "/api/auth/me",
            headers={
                "Authorization": f"Bearer {token}",
            },
        )

    assert response.status_code == 200

    data = response.json()

    assert data["authenticated"] is True

    assert data["user_id"] == "user_test123"

    assert data["session_id"] == "sess_test123"
