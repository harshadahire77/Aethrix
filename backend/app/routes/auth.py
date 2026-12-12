from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from app.security.clerk import (
    AuthenticatedUser,
    AuthenticationError,
    AuthenticationUnavailable,
    verify_clerk_token,
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


bearer_scheme = HTTPBearer(
    auto_error=False,
)


# ==========================================
# AUTHENTICATION DEPENDENCY
# ==========================================


async def get_current_user(
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
) -> AuthenticatedUser:

    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={
                "WWW-Authenticate": "Bearer",
            },
        )

    if credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication scheme.",
            headers={
                "WWW-Authenticate": "Bearer",
            },
        )

    try:
        return await verify_clerk_token(credentials.credentials)

    except AuthenticationError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session.",
            headers={
                "WWW-Authenticate": "Bearer",
            },
        ) from None

    except AuthenticationUnavailable:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication service unavailable.",
        ) from None


# ==========================================
# AUTHENTICATED USER ENDPOINT
# ==========================================


@router.get("/me")
async def get_me(
    user: Annotated[
        AuthenticatedUser,
        Depends(get_current_user),
    ],
):
    return {
        "authenticated": True,
        "user_id": user.user_id,
        "session_id": user.session_id,
        "expires_at": user.expires_at,
    }
