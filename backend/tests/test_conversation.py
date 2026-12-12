import httpx
import pytest

from app.schemas.crop_report import CropReport
from app.services.intelligence import conversation
from app.services.intelligence.conversation import (
    ConversationError,
    ConversationSession,
)
from app.services.intelligence.corrections import apply_patch
from app.services.intelligence.extraction import build_result
from app.utils.languages import SUPPORTED_LANGUAGES
from app.utils.voice_messages import (
    get_messages,
    is_confirmation,
)


@pytest.fixture
def sample_report():
    return CropReport(
        crop="Cotton",
        sowing_date=None,
        growth_stage=None,
        symptom="Yellow leaves",
        area_affected="Entire 2 acre field",
        since_when="4 days",
    )


@pytest.fixture
def mock_ai(monkeypatch, sample_report):
    async def fake_extract(transcript, client):
        return build_result(sample_report.model_copy(deep=True))

    async def fake_correct(
        previous_report,
        correction,
        client,
        expected_field=None,
    ):
        patches = {
            "10 October": {"sowing_date": "10 October"},
            "Flowering stage": {"growth_stage": "Flowering"},
            "Nahi, paanch acre.": {"area_affected": "5 acres"},
        }

        report = apply_patch(
            previous_report,
            patches.get(correction, {}),
        )

        return build_result(report)

    monkeypatch.setattr(
        conversation,
        "extract_report",
        fake_extract,
    )

    monkeypatch.setattr(
        conversation,
        "correct_report",
        fake_correct,
    )


# TEST 1 — Independent sessions


def test_unique_sessions():
    first = ConversationSession()
    second = ConversationSession()

    assert first.session_id != second.session_id


# TEST 2 — All ten language templates


def test_all_language_templates():
    for language in SUPPORTED_LANGUAGES:
        messages = get_messages(language)

        assert len(messages.labels) == 6
        assert messages.urgent
        assert messages.confirm


# TEST 3 — Explicit voice confirmation


def test_voice_confirmation():
    assert is_confirmation("Yes.", "en-IN")
    assert is_confirmation("हाँ", "hi-IN")
    assert is_confirmation("हो", "mr-IN")

    assert not is_confirmation(
        "Yes, but change it to five acres",
        "en-IN",
    )


# TEST 4 — Initial report extraction


@pytest.mark.asyncio
async def test_first_turn(mock_ai):
    session = ConversationSession()

    async with httpx.AsyncClient() as client:
        turn = await session.process_text(
            "Synthetic crop problem",
            client,
        )

    assert turn.status == "collecting"
    assert turn.completed_fields == 4
    assert turn.next_field == "sowing_date"
    assert turn.escalation.flagged


# TEST 5 — Prevent premature confirmation


@pytest.mark.asyncio
async def test_confirmation_before_completion(mock_ai):
    session = ConversationSession()

    async with httpx.AsyncClient() as client:
        await session.process_text(
            "Synthetic report",
            client,
        )

        turn = await session.process_text(
            "Yes",
            client,
        )

    assert not turn.confirmed
    assert turn.status == "collecting"


# TEST 6 — Preserve urgent escalation


@pytest.mark.asyncio
async def test_escalation_retained_after_correction(mock_ai):
    session = ConversationSession()

    async with httpx.AsyncClient() as client:
        await session.process_text(
            "Synthetic report",
            client,
        )

        turn = await session.process_text(
            "Nahi, paanch acre.",
            client,
        )

    assert turn.report.area_affected == "5 acres"
    assert turn.escalation.flagged
    assert "ESC-001" in turn.escalation.matched_rules


# TEST 7 — Complete conversation


@pytest.mark.asyncio
async def test_complete_conversation(mock_ai):
    session = ConversationSession()

    async with httpx.AsyncClient() as client:
        await session.process_text(
            "Synthetic report",
            client,
        )

        await session.process_text(
            "10 October",
            client,
        )

        turn = await session.process_text(
            "Flowering stage",
            client,
        )

        assert turn.status == "awaiting_confirmation"
        assert turn.completed_fields == 6
        assert turn.next_field is None

        turn = await session.process_text(
            "Nahi, paanch acre.",
            client,
        )

        assert turn.report.area_affected == "5 acres"
        assert turn.escalation.flagged
        assert turn.status == "awaiting_confirmation"

        turn = await session.process_text(
            "Yes",
            client,
        )

        assert turn.status == "confirmed"
        assert turn.confirmed
        assert turn.escalation.flagged
        assert turn.completed_fields == 6

        with pytest.raises(ConversationError):
            await session.process_text(
                "New crop problem",
                client,
            )


# TEST 8 — Reject empty transcript


@pytest.mark.asyncio
async def test_empty_transcript():
    session = ConversationSession()

    async with httpx.AsyncClient() as client:
        with pytest.raises(ValueError):
            await session.process_text(
                "   ",
                client,
            )


# TEST 9 — Marathi escalation response


@pytest.mark.asyncio
async def test_marathi_urgent_reply(mock_ai):
    session = ConversationSession(
        language="mr-IN",
    )

    async with httpx.AsyncClient() as client:
        turn = await session.process_text(
            "Synthetic Marathi report",
            client,
        )

    assert turn.reply.startswith(get_messages("mr-IN").urgent)

    assert turn.escalation.flagged
