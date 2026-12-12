import asyncio
from functools import lru_cache
from urllib.parse import urlsplit

import jwt
from pydantic import BaseModel, ConfigDict

from app.config import settings

# ==========================================
# AUTHENTICATION CONFIGURATION
# ==========================================

JWT_ALGORITHM = "RS256"

CLOCK_SKEW_SECONDS = 5

MAX_TOKEN_LENGTH = 16384

JWKS_CACHE_SECONDS = 300

JWKS_TIMEOUT_SECONDS = 5


# ==========================================
# AUTHENTICATION ERRORS
# ==========================================


class AuthenticationError(RuntimeError):
    pass


class AuthenticationUnavailable(RuntimeError):
    pass


# ==========================================
# AUTHENTICATED USER SCHEMA
# ==========================================


class AuthenticatedUser(BaseModel):
    model_config = ConfigDict(frozen=True)

    user_id: str
    session_id: str
    authorized_party: str
    issued_at: int
    expires_at: int


# ==========================================
# TRUSTED CLERK CONFIGURATION
# ==========================================


def get_issuer() -> str:
    issuer = settings.clerk_issuer.strip().rstrip("/")

    parsed = urlsplit(issuer)

    if (
        parsed.scheme != "https"
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
        or parsed.path
        or parsed.query
        or parsed.fragment
    ):
        raise AuthenticationUnavailable("Clerk issuer is not configured correctly.")

    return issuer


def get_authorized_parties() -> set[str]:
    parties = {
        origin.strip().rstrip("/")
        for origin in settings.clerk_authorized_parties.split(",")
        if origin.strip()
    }

    if not parties:
        raise AuthenticationUnavailable("Clerk authorized parties are not configured.")

    return parties


# ==========================================
# CACHED CLERK PUBLIC SIGNING KEYS
# ==========================================


@lru_cache(maxsize=4)
def get_jwks_client(issuer: str):
    return jwt.PyJWKClient(
        f"{issuer}/.well-known/jwks.json",
        cache_jwk_set=True,
        lifespan=JWKS_CACHE_SECONDS,
        timeout=JWKS_TIMEOUT_SECONDS,
    )


# ==========================================
# SYNCHRONOUS JWT VERIFICATION
# ==========================================


def verify_token(token: str) -> AuthenticatedUser:
    token = token.strip()

    if not token:
        raise AuthenticationError("Authentication token is missing.")

    if len(token) > MAX_TOKEN_LENGTH:
        raise AuthenticationError("Authentication token is too large.")

    issuer = get_issuer()

    authorized_parties = get_authorized_parties()

    try:
        # Inspect the header only to validate
        # the expected signing algorithm and key ID.

        header = jwt.get_unverified_header(token)

        if header.get("alg") != JWT_ALGORITHM:
            raise AuthenticationError("Unsupported token algorithm.")

        if header.get("typ") != "JWT":
            raise AuthenticationError("Invalid token type.")

        key_id = header.get("kid")

        if not isinstance(key_id, str) or not key_id:
            raise AuthenticationError("Token signing key is missing.")

        # Obtain the public key from the configured
        # Clerk instance, never from an untrusted URL.

        jwks_client = get_jwks_client(issuer)

        signing_key = jwks_client.get_signing_key_from_jwt(token)

        # Verify signature and required claims.

        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=[JWT_ALGORITHM],
            issuer=issuer,
            leeway=CLOCK_SKEW_SECONDS,
            options={
                "require": [
                    "iss",
                    "sub",
                    "sid",
                    "azp",
                    "iat",
                    "nbf",
                    "exp",
                ],
                "verify_signature": True,
                "verify_exp": True,
                "verify_nbf": True,
                "verify_iat": True,
                "verify_iss": True,
                "verify_aud": True,
            },
        )

        # Validate the origin that obtained the token.

        party = claims["azp"]

        if not isinstance(party, str) or party not in authorized_parties:
            raise AuthenticationError("Token origin is not authorized.")

        # Reject pending Clerk sessions.

        if claims.get("sts") == "pending":
            raise AuthenticationError("Clerk session is pending.")

        user_id = claims["sub"]

        session_id = claims["sid"]

        if not isinstance(user_id, str) or not user_id.startswith("user_"):
            raise AuthenticationError("Invalid Clerk user identity.")

        if not isinstance(session_id, str) or not session_id.startswith("sess_"):
            raise AuthenticationError("Invalid Clerk session identity.")

        return AuthenticatedUser(
            user_id=user_id,
            session_id=session_id,
            authorized_party=party,
            issued_at=claims["iat"],
            expires_at=claims["exp"],
        )

    except jwt.ExpiredSignatureError:
        raise AuthenticationError("Authentication token has expired.") from None

    except jwt.PyJWKClientConnectionError:
        raise AuthenticationUnavailable("Clerk signing keys are unavailable.") from None

    except jwt.PyJWTError:
        raise AuthenticationError("Invalid authentication token.") from None

    except (ValueError, TypeError, KeyError):
        raise AuthenticationError("Invalid token claims.") from None


# ==========================================
# ASYNCHRONOUS JWT VERIFICATION
# ==========================================


async def verify_clerk_token(
    token: str,
) -> AuthenticatedUser:
    # JWKS retrieval is synchronous.
    # Use a worker thread to avoid blocking FastAPI.

    return await asyncio.to_thread(
        verify_token,
        token,
    )
