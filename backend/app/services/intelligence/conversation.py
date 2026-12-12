from pathlib import Path
from uuid import uuid4

import httpx

from app.schemas.conversation import (
    ConversationStatus,
    ConversationTurn,
)
from app.schemas.crop_report import ExtractionResult
from app.services.intelligence.corrections import correct_report
from app.services.intelligence.escalation import (
    EscalationResult,
    evaluate_escalation,
)
from app.services.intelligence.extraction import extract_report
from app.services.voice.prisma import transcribe_wav
from app.services.voice.timbre import (
    MAX_TEXT_LENGTH,
    synthesize_speech,
)
from app.utils.languages import normalize_language
from app.utils.voice_messages import (
    build_question,
    build_readback,
    get_messages,
    is_confirmation,
)


class ConversationError(RuntimeError):
    pass


class ConversationSession:
    """
    One synthetic farmer reporting session.

    Create a separate instance for every conversation.
    Report data is currently stored in memory only.
    """

    def __init__(
        self,
        language: str = "en-IN",
    ):
        self.session_id = str(uuid4())

        self.language = normalize_language(language)

        self.turn_number = 0

        self.status: ConversationStatus = "collecting"

        self.result: ExtractionResult | None = None

        self.escalation: EscalationResult | None = None

    @property
    def confirmed(self) -> bool:
        return self.status == "confirmed"

    def _build_turn(
        self,
        transcript: str,
    ) -> ConversationTurn:
        if self.result is None or self.escalation is None:
            raise ConversationError("No active crop report.")

        messages = get_messages(self.language)

        report = self.result.report

        missing = report.missing_fields

        parts = []

        # Always deliver urgent warnings first.

        if self.escalation.requires_escalation:
            parts.append(messages.urgent)

        next_field = None

        if self.confirmed:
            parts.append(messages.completed)

        elif missing:
            next_field = missing[0]

            parts.append(
                build_question(
                    field=next_field,
                    language=self.language,
                )
            )

        else:
            parts.append(
                build_readback(
                    report=report,
                    language=self.language,
                )
            )

            parts.append(messages.confirm)

        reply = " ".join(parts)

        return ConversationTurn(
            session_id=self.session_id,
            turn_number=self.turn_number,
            language=self.language,
            transcript=transcript,
            status=self.status,
            report=report.model_copy(deep=True),
            missing_fields=missing,
            completed_fields=report.completed_fields,
            completeness=report.completeness,
            escalation=self.escalation.model_copy(deep=True),
            next_field=next_field,
            reply=reply,
            confirmed=self.confirmed,
        )

    async def process_text(
        self,
        transcript: str,
        client: httpx.AsyncClient,
    ) -> ConversationTurn:
        if self.confirmed:
            raise ConversationError("Report already confirmed. Start a new session.")

        transcript = transcript.strip()

        if not transcript:
            raise ValueError("Transcript cannot be empty.")

        if len(transcript) > 12000:
            raise ValueError("Transcript is too long.")

        # Explicit confirmation is only accepted after
        # all six fields are complete and read-back is ready.

        if is_confirmation(
            transcript,
            self.language,
        ):
            if self.status == "awaiting_confirmation":
                self.status = "confirmed"
                self.turn_number += 1

                return self._build_turn(transcript)

            if self.result is not None:
                self.turn_number += 1

                return self._build_turn(transcript)

            raise ConversationError("Describe a crop problem before confirming.")

        # First turn: extract a new report.

        if self.result is None:
            updated_result = await extract_report(
                transcript=transcript,
                client=client,
            )

        # Subsequent turns: update existing report.

        else:
            missing = self.result.report.missing_fields

            expected_field = missing[0] if missing else None

            updated_result = await correct_report(
                previous_report=self.result.report,
                correction=transcript,
                client=client,
                expected_field=expected_field,
            )

        # Preserve all previous urgent warnings.

        updated_escalation = evaluate_escalation(
            report=updated_result.report,
            previous=self.escalation,
        )

        self.result = updated_result

        self.escalation = updated_escalation

        self.turn_number += 1

        if self.result.is_complete:
            self.status = "awaiting_confirmation"

        else:
            self.status = "collecting"

        return self._build_turn(transcript)

    async def process_audio(
        self,
        path: str | Path,
        client: httpx.AsyncClient,
    ) -> ConversationTurn:
        if self.confirmed:
            raise ConversationError("Report already confirmed.")

        stt_result = await transcribe_wav(
            path=path,
            language=self.language,
        )

        return await self.process_text(
            transcript=stt_result["transcript"],
            client=client,
        )

    async def generate_audio(
        self,
        turn: ConversationTurn,
        client: httpx.AsyncClient,
    ) -> bytes:
        if turn.session_id != self.session_id:
            raise ConversationError("Response belongs to another session.")

        if len(turn.reply) > MAX_TEXT_LENGTH:
            raise ConversationError(
                "Response exceeds the TTS limit. Display the full text response."
            )

        return await synthesize_speech(
            text=turn.reply,
            client=client,
            language=turn.language,
        )
