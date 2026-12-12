import asyncio
import json
from time import time

from fastapi import WebSocket

from app.security.clerk import (
    MAX_TOKEN_LENGTH,
    AuthenticatedUser,
    AuthenticationError,
    AuthenticationUnavailable,
    verify_clerk_token,
)

AUTH_TIMEOUT = 10
REFRESH_GRACE_SECONDS = 30

MAX_AUTH_MESSAGE_LENGTH = MAX_TOKEN_LENGTH + 512

UNAUTHORIZED_CLOSE_CODE = 4401
AUTH_UNAVAILABLE_CLOSE_CODE = 1013


# ==========================================
# PARSE AUTHENTICATION MESSAGE
# ==========================================


def parse_message(event: dict) -> dict | None:
    raw = event.get("text")

    if not isinstance(raw, str):
        return None

    if len(raw) > MAX_AUTH_MESSAGE_LENGTH:
        return None

    try:
        message = json.loads(raw)
    except ValueError:
        return None

    if not isinstance(message, dict):
        return None

    return message


# ==========================================
# REJECT UNAUTHORIZED CONNECTION
# ==========================================


async def reject_connection(
    websocket: WebSocket,
    message: str,
    code: int = UNAUTHORIZED_CLOSE_CODE,
):
    await websocket.send_json(
        {
            "type": "auth_error",
            "message": message,
        }
    )

    await websocket.close(code=code)


# ==========================================
# VERIFY CLERK AUTHENTICATION MESSAGE
# ==========================================


async def verify_auth_message(
    websocket: WebSocket,
    message: dict,
) -> AuthenticatedUser:
    token = message.get("token")

    if not isinstance(token, str) or not token.strip() or len(token) > MAX_TOKEN_LENGTH:
        raise AuthenticationError("Invalid authentication token.")

    user = await verify_clerk_token(token)

    # Require a currently valid token.

    if user.expires_at <= time():
        raise AuthenticationError("Authentication token expired.")

    # Bind browser origin to the verified token.

    origin = websocket.headers.get("origin")

    if origin is not None and origin != user.authorized_party:
        raise AuthenticationError("Token origin mismatch.")

    return user


# ==========================================
# AUTHENTICATED WEBSOCKET STATE
# ==========================================


class VoiceAuthentication:
    def __init__(
        self,
        user: AuthenticatedUser,
    ):
        self.user = user

    async def refresh(
        self,
        websocket: WebSocket,
        message: dict,
    ) -> bool:
        try:
            updated_user = await verify_auth_message(
                websocket,
                message,
            )

            # Never permit a different user or
            # Clerk session to take over the report.

            if (
                updated_user.user_id != self.user.user_id
                or updated_user.session_id != self.user.session_id
                or updated_user.authorized_party != self.user.authorized_party
            ):
                raise AuthenticationError("Session identity cannot change.")

            if updated_user.expires_at < self.user.expires_at:
                raise AuthenticationError("Outdated authentication token.")

        except AuthenticationError:
            await reject_connection(
                websocket,
                "Session renewal rejected.",
            )
            return False

        except AuthenticationUnavailable:
            await reject_connection(
                websocket,
                "Authentication service unavailable.",
                AUTH_UNAVAILABLE_CLOSE_CODE,
            )
            return False

        self.user = updated_user

        websocket.state.authenticated_user = updated_user

        await websocket.send_json(
            {
                "type": "auth_refreshed",
                "expires_at": updated_user.expires_at,
            }
        )

        return True

    # ======================================
    # RECEIVE AUTHENTICATED MESSAGES
    # ======================================

    async def receive(
        self,
        websocket: WebSocket,
        idle_timeout: float,
    ) -> dict | None:
        while True:
            remaining = self.user.expires_at + REFRESH_GRACE_SECONDS - time()

            if remaining <= 0:
                await reject_connection(
                    websocket,
                    "Session expired.",
                )
                return None

            timeout = min(
                idle_timeout,
                remaining,
            )

            try:
                event = await asyncio.wait_for(
                    websocket.receive(),
                    timeout=timeout,
                )

            except TimeoutError:
                if time() >= self.user.expires_at:
                    await reject_connection(
                        websocket,
                        "Session expired.",
                    )

                else:
                    await websocket.close(code=1000)

                return None

            if event["type"] == "websocket.disconnect":
                return event

            if time() >= (self.user.expires_at + REFRESH_GRACE_SECONDS):
                await reject_connection(
                    websocket,
                    "Session expired.",
                )
                return None

            message = parse_message(event)

            # Renewal does not interrupt recording
            # or replace the conversation session.

            if message is not None and message.get("type") == "auth_refresh":
                success = await self.refresh(
                    websocket,
                    message,
                )

                if not success:
                    return None

                continue

            # Expired tokens cannot authorize
            # any new audio or text processing.

            if time() >= self.user.expires_at:
                await reject_connection(
                    websocket,
                    "Session expired.",
                )
                return None

            return event


# ==========================================
# INITIAL WEBSOCKET AUTHENTICATION
# ==========================================


async def authenticate_socket(
    websocket: WebSocket,
) -> VoiceAuthentication | None:
    await websocket.send_json(
        {
            "type": "auth_required",
            "timeout_seconds": AUTH_TIMEOUT,
        }
    )

    try:
        event = await asyncio.wait_for(
            websocket.receive(),
            timeout=AUTH_TIMEOUT,
        )

    except TimeoutError:
        await reject_connection(
            websocket,
            "Authentication timed out.",
        )
        return None

    if event["type"] == "websocket.disconnect":
        return None

    message = parse_message(event)

    if message is None or message.get("type") != "authenticate":
        await reject_connection(
            websocket,
            "Authentication required.",
        )
        return None

    try:
        user = await verify_auth_message(
            websocket,
            message,
        )

    except AuthenticationError:
        await reject_connection(
            websocket,
            "Invalid or expired session.",
        )
        return None

    except AuthenticationUnavailable:
        await reject_connection(
            websocket,
            "Authentication service unavailable.",
            AUTH_UNAVAILABLE_CLOSE_CODE,
        )
        return None

    websocket.state.authenticated_user = user

    await websocket.send_json(
        {
            "type": "authenticated",
            "user_id": user.user_id,
            "expires_at": user.expires_at,
        }
    )

    return VoiceAuthentication(user)
