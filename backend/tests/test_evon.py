import json

import httpx
import pytest
from pydantic import SecretStr, ValidationError

from app.config import settings
from app.schemas.crop_report import CropReport
from app.services.intelligence.evon import EvonError
from app.services.intelligence.extraction import (
    build_result,
    extract_report,
)

SAMPLE_REPORT = {
    "crop": "Cotton",
    "sowing_date": None,
    "growth_stage": None,
    "symptom": "Widespread yellow leaves",
    "area_affected": "2 acres",
    "since_when": "4 days",
}


def test_missing_fields():

    report = CropReport.model_validate(SAMPLE_REPORT)

    assert report.missing_fields == [
        "sowing_date",
        "growth_stage",
    ]


def test_report_completeness():

    report = CropReport.model_validate(SAMPLE_REPORT)

    assert report.completed_fields == 4

    assert report.completeness == 66.67

    assert report.is_complete is False


def test_next_question():

    report = CropReport.model_validate(SAMPLE_REPORT)

    result = build_result(report)

    assert result.next_question == ("When did you sow this crop?")


def test_complete_report():

    report = CropReport.model_validate(
        {
            **SAMPLE_REPORT,
            "sowing_date": "10 October 2026",
            "growth_stage": "Flowering",
        }
    )

    result = build_result(report)

    assert result.is_complete is True

    assert result.completeness == 100

    assert result.next_question is None


def test_unknown_values():

    report = CropReport.model_validate(
        {
            **SAMPLE_REPORT,
            "crop": "unknown",
            "symptom": "Not provided",
        }
    )

    assert report.crop is None

    assert report.symptom is None


def test_unexpected_fields_rejected():

    with pytest.raises(ValidationError):
        CropReport.model_validate(
            {
                **SAMPLE_REPORT,
                "diagnosis": "Unverified diagnosis",
            }
        )


def test_missing_json_key_rejected():

    data = SAMPLE_REPORT.copy()

    del data["crop"]

    with pytest.raises(ValidationError):
        CropReport.model_validate(data)


@pytest.mark.asyncio
async def test_empty_transcript():

    async with httpx.AsyncClient() as client:
        with pytest.raises(ValueError):
            await extract_report("", client)


@pytest.mark.asyncio
async def test_mocked_evon_extraction(monkeypatch):

    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    def handler(request):

        payload = json.loads(request.content)

        assert payload["model"] == (settings.gnani_llm_model)

        assert payload["response_format"] == {"type": "json_object"}

        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "finish_reason": "stop",
                        "message": {"content": json.dumps(SAMPLE_REPORT)},
                    }
                ]
            },
        )

    transport = httpx.MockTransport(handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await extract_report(
            "My cotton crop has yellow leaves.",
            client,
        )

    assert result.report.crop == "Cotton"

    assert result.completed_fields == 4


@pytest.mark.asyncio
async def test_gnani_api_failure(monkeypatch):

    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    def handler(request):

        return httpx.Response(429)

    transport = httpx.MockTransport(handler)

    async with httpx.AsyncClient(transport=transport) as client:
        with pytest.raises(
            EvonError,
            match="429",
        ):
            await extract_report(
                "Synthetic crop report.",
                client,
            )
