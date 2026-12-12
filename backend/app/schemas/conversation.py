from typing import Literal

from pydantic import BaseModel

from app.schemas.crop_report import CropReport
from app.services.intelligence.escalation import EscalationResult

ConversationStatus = Literal[
    "collecting",
    "awaiting_confirmation",
    "confirmed",
]


class ConversationTurn(BaseModel):
    session_id: str
    turn_number: int
    language: str
    transcript: str

    status: ConversationStatus

    report: CropReport

    missing_fields: list[str]
    completed_fields: int
    completeness: float

    escalation: EscalationResult

    next_field: str | None

    reply: str

    confirmed: bool
