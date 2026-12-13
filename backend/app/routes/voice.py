import json
import logging
from asyncio import to_thread

import httpx
from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.config import settings
from app.schemas.conversation import ConversationTurn
from app.security.voice_auth import authenticate_socket
from app.services.intelligence.conversation import (
    ConversationError,
    ConversationSession,
)
from app.services.intelligence.evon import EvonError
from app.services.persistence.repository import save_conversation_turn
from app.services.persistence.supabase_client import get_supabase_client
from app.services.voice.prisma import PrismaError
from app.services.voice.prisma_live import (
    MAX_AUDIO_BYTES,
    MAX_AUDIO_SECONDS,
    SAMPLE_RATE,
    PrismaLiveStream,
)
from app.services.voice.timbre import TimbreError

# ==========================================
# WEBSOCKET CONFIGURATION
# ==========================================

router = APIRouter(tags=["Voice"])
logger = logging.getLogger(__name__)

CHANNELS = 1

MAX_CHUNK_BYTES = 65536

MAX_JSON_LENGTH = 16384

IDLE_TIMEOUT = 180


# ==========================================
# STRUCTURED ERROR RESPONSE
# ==========================================


async def send_error(
    websocket: WebSocket,
    code: str,
    message: str,
):
    await websocket.send_json(
        {
            "type": "error",
            "code": code,
            "message": message,
            "recoverable": True,
        }
    )


def persist_turn(clerk_user_id: str, turn: ConversationTurn) -> None:
    save_conversation_turn(
        db=get_supabase_client(),
        clerk_user_id=clerk_user_id,
        turn=turn,
    )


# ==========================================
# PROCESS CONVERSATION TURN
# ==========================================


async def process_turn(
    websocket: WebSocket,
    session: ConversationSession,
    client: httpx.AsyncClient,
    text: str,
    notify_processing: bool = True,
):
    if notify_processing:
        await websocket.send_json(
            {
                "type": "processing",
            }
        )

    # Process transcript using Evon.

    try:
        turn = await session.process_text(
            transcript=text,
            client=client,
        )

    except EvonError:
        await send_error(
            websocket,
            "AI_UNAVAILABLE",
            "The AI service is temporarily unavailable. "
            "Your previous report is retained. "
            "Please try your last input again.",
        )
        return

    except (ConversationError, ValueError):
        await send_error(
            websocket,
            "INVALID_INPUT",
            "Unable to process this input.",
        )
        return

    # ======================================
    # SEND STRUCTURED REPORT FIRST
    # ======================================

    # Deliver the report and urgent warning
    # before generating spoken audio.

    await websocket.send_json(
        {
            "type": "turn_result",
            "data": turn.model_dump(mode="json"),
        }
    )

    if settings.supabase_persistence_enabled:
        try:
            await to_thread(
                persist_turn,
                websocket.state.authenticated_user.user_id,
                turn,
            )
        except Exception as exc:  # noqa: BLE001
            # Never log credentials, transcript contents or raw API errors.
            logger.warning("Report persistence failed: %s", type(exc).__name__)
            saved = False
        else:
            saved = True

        await websocket.send_json(
            {
                "type": "persistence_status",
                "turn_number": turn.turn_number,
                "saved": saved,
            }
        )

    # ======================================
    # GENERATE TIMBRE SPEECH
    # ======================================

    try:
        audio = await session.generate_audio(
            turn=turn,
            client=client,
        )

    except (TimbreError, ConversationError, ValueError):
        await websocket.send_json(
            {
                "type": "audio_unavailable",
                "message": (
                    "Speech generation failed. Please read the displayed response."
                ),
            }
        )

    else:
        await websocket.send_json(
            {
                "type": "audio_ready",
                "content_type": "audio/wav",
                "size_bytes": len(audio),
                "turn_number": turn.turn_number,
            }
        )

        await websocket.send_bytes(audio)

    # ======================================
    # COMPLETE CURRENT TURN
    # ======================================

    await websocket.send_json(
        {
            "type": "turn_done",
            "turn_number": turn.turn_number,
            "confirmed": turn.confirmed,
        }
    )


# ==========================================
# AUTHENTICATED LIVE VOICE WEBSOCKET
# ==========================================


@router.websocket("/ws/voice")
async def voice_socket(websocket: WebSocket):

    # Development stays loopback-only. Production requires an exact HTTPS
    # browser origin, and the Clerk JWT handshake below remains mandatory.
    origin = websocket.headers.get("origin")
    allowed_origin = settings.frontend_url.rstrip("/")

    if settings.app_env == "development":
        peer = websocket.client
        if peer is None or peer.host not in {"127.0.0.1", "::1"}:
            await websocket.close(code=1008)
            return
        if origin is not None and origin != allowed_origin:
            await websocket.close(code=1008)
            return
    elif settings.app_env == "production":
        if not allowed_origin.startswith("https://") or origin != allowed_origin:
            await websocket.close(code=1008)
            return
    else:
        await websocket.close(code=1008)
        return

    # ======================================
    # ACCEPT WEBSOCKET CONNECTION
    # ======================================

    await websocket.accept()

    session: ConversationSession | None = None

    stream: PrismaLiveStream | None = None

    try:
        # ==================================
        # CLERK JWT AUTHENTICATION
        # ==================================

        # Authentication must succeed before
        # allowing sessions or Gnani requests.

        authentication = await authenticate_socket(websocket)

        if authentication is None:
            return

        # The verified user is available through:
        # authentication.user.user_id
        # websocket.state.authenticated_user

        async with httpx.AsyncClient() as client:
            # ==================================
            # SEND CONNECTION CONFIGURATION
            # ==================================

            await websocket.send_json(
                {
                    "type": "connected",
                    "service": "Aethrix Voice API",
                    "sample_rate": SAMPLE_RATE,
                    "channels": CHANNELS,
                    "audio_format": "pcm_s16le",
                    "max_audio_seconds": MAX_AUDIO_SECONDS,
                    "streaming": True,
                }
            )

            # ==================================
            # AUTHENTICATED MESSAGE LOOP
            # ==================================

            while True:
                # This method validates token expiration
                # and handles authentication renewal.

                event = await authentication.receive(
                    websocket=websocket,
                    idle_timeout=IDLE_TIMEOUT,
                )

                if event is None:
                    break

                if event["type"] == "websocket.disconnect":
                    break

                # ==============================
                # FORWARD BINARY AUDIO TO PRISMA
                # ==============================

                chunk = event.get("bytes")

                if chunk is not None:
                    if stream is None:
                        await send_error(
                            websocket,
                            "NOT_RECORDING",
                            "Start recording first.",
                        )
                        continue

                    # Enforce recording size limits.

                    if (
                        len(chunk) > MAX_CHUNK_BYTES
                        or stream.bytes_received + len(chunk) > MAX_AUDIO_BYTES
                    ):
                        await stream.close()

                        stream = None

                        await send_error(
                            websocket,
                            "AUDIO_LIMIT_EXCEEDED",
                            "Recording exceeds audio limits.",
                        )
                        continue

                    # Forward audio immediately.

                    try:
                        await stream.feed(chunk)

                    except (PrismaError, ValueError):
                        await stream.close()

                        stream = None

                        await send_error(
                            websocket,
                            "STT_FAILED",
                            "Live speech recognition failed. Please record again.",
                        )

                    continue

                # ==============================
                # VALIDATE JSON CONTROL MESSAGE
                # ==============================

                raw_message = event.get("text")

                if raw_message is None:
                    continue

                if len(raw_message) > MAX_JSON_LENGTH:
                    await send_error(
                        websocket,
                        "MESSAGE_TOO_LARGE",
                        "Control message is too large.",
                    )
                    continue

                try:
                    message = json.loads(raw_message)

                    if not isinstance(message, dict):
                        raise TypeError("Expected a JSON object.")

                except (ValueError, TypeError):
                    await send_error(
                        websocket,
                        "INVALID_JSON",
                        "Send a valid JSON object.",
                    )
                    continue

                action = message.get("type")

                # ==============================
                # CREATE CONVERSATION SESSION
                # ==============================

                if action == "start":
                    if session is not None:
                        await send_error(
                            websocket,
                            "SESSION_EXISTS",
                            "A session is already active.",
                        )
                        continue

                    language = message.get(
                        "language",
                        "en-IN",
                    )

                    if not isinstance(language, str):
                        await send_error(
                            websocket,
                            "INVALID_LANGUAGE",
                            "Invalid language selection.",
                        )
                        continue

                    try:
                        session = ConversationSession(
                            language=language,
                        )

                    except ValueError:
                        await send_error(
                            websocket,
                            "INVALID_LANGUAGE",
                            "Unsupported language.",
                        )
                        continue

                    # Use only the verified Clerk user ID.
                    # Never trust a user ID from client JSON.

                    await websocket.send_json(
                        {
                            "type": "session_started",
                            "session_id": session.session_id,
                            "language": session.language,
                            "user_id": (authentication.user.user_id),
                        }
                    )

                    continue

                # ==============================
                # CLOSE CONNECTION
                # ==============================

                if action == "close":
                    await websocket.close(code=1000)
                    return

                # ==============================
                # CONNECTION KEEPALIVE
                # ==============================

                if action == "ping":
                    await websocket.send_json(
                        {
                            "type": "pong",
                        }
                    )
                    continue

                # ==============================
                # VALIDATE SESSION STATE
                # ==============================

                if session is None:
                    await send_error(
                        websocket,
                        "SESSION_REQUIRED",
                        "Start a session first.",
                    )
                    continue

                if session.confirmed:
                    await send_error(
                        websocket,
                        "REPORT_CONFIRMED",
                        "Report confirmed. Open a new session.",
                    )
                    continue

                # ==============================
                # START LIVE RECORDING
                # ==============================

                if action == "audio_start":
                    if stream is not None:
                        await send_error(
                            websocket,
                            "ALREADY_RECORDING",
                            "Recording is already active.",
                        )
                        continue

                    stream = PrismaLiveStream(
                        language=session.language,
                    )

                    await websocket.send_json(
                        {
                            "type": "recording_started",
                            "streaming": True,
                        }
                    )

                # ==============================
                # FINALIZE LIVE RECORDING
                # ==============================

                elif action == "audio_end":
                    if stream is None:
                        await send_error(
                            websocket,
                            "NOT_RECORDING",
                            "No active recording.",
                        )
                        continue

                    active_stream = stream

                    stream = None

                    # Reject empty audio without
                    # initiating an AI request.

                    if not active_stream.bytes_received:
                        await active_stream.close()

                        await send_error(
                            websocket,
                            "EMPTY_AUDIO",
                            "No microphone audio received.",
                        )
                        continue

                    try:
                        await websocket.send_json(
                            {
                                "type": "processing",
                            }
                        )

                        # Finalize the Prisma transcript.

                        transcript = await active_stream.finish()

                    except (PrismaError, ValueError):
                        await send_error(
                            websocket,
                            "STT_FAILED",
                            "Speech recognition failed. Please try again.",
                        )
                        continue

                    finally:
                        await active_stream.close()

                    # Process transcript using Evon.
                    # Deliver report and Timbre audio.
                    await process_turn(
                        websocket=websocket,
                        session=session,
                        client=client,
                        text=transcript,
                        notify_processing=False,
                    )
                # ==============================
                # CANCEL ACTIVE RECORDING
                # ==============================

                elif action == "audio_cancel":
                    if stream is not None:
                        await stream.close()

                        stream = None

                    await websocket.send_json(
                        {
                            "type": "recording_cancelled",
                        }
                    )

                # ==============================
                # TEXT INPUT FALLBACK
                # ==============================

                elif action == "text":
                    if stream is not None:
                        await send_error(
                            websocket,
                            "RECORDING_ACTIVE",
                            "Stop recording before sending text.",
                        )
                        continue

                    text = message.get("text")

                    if (
                        not isinstance(text, str)
                        or not text.strip()
                        or len(text) > 12000
                    ):
                        await send_error(
                            websocket,
                            "INVALID_TEXT",
                            "Provide valid report text.",
                        )
                        continue

                    await process_turn(
                        websocket=websocket,
                        session=session,
                        client=client,
                        text=text,
                    )

                # ==============================
                # UNSUPPORTED ACTION
                # ==============================

                else:
                    await send_error(
                        websocket,
                        "UNKNOWN_ACTION",
                        "Unsupported WebSocket action.",
                    )

    # ======================================
    # HANDLE CONNECTION DISCONNECT
    # ======================================

    except WebSocketDisconnect:
        pass

    except TimeoutError:
        await websocket.close(code=1000)

    # ======================================
    # RELEASE STREAMING RESOURCES
    # ======================================

    finally:
        if stream is not None:
            await stream.close()
