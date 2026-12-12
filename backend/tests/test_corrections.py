import json

import httpx
import pytest
from pydantic import SecretStr

from app.config import settings
from app.schemas.crop_report import CropReport
from app.services.intelligence.corrections import (
    apply_patch,
    correct_report,
)
from app.services.intelligence.evon import EvonError
from app.utils.normalization import (
    normalize_quantity,
)


@pytest.fixture
def report():

    return CropReport(
        crop="Cotton",
        sowing_date=None,
        growth_stage=None,
        symptom="Yellow leaves",
        area_affected="2 acres",
        since_when="4 days",
    )


def test_area_correction(report):

    updated = apply_patch(
        report,
        {"area_affected": "5 acres"},
    )

    assert updated.area_affected == "5 acres"

    assert report.area_affected == "2 acres"


def test_other_fields_preserved(report):

    updated = apply_patch(
        report,
        {"area_affected": "5 acres"},
    )

    for field in report.model_dump():
        if field != "area_affected":
            assert getattr(updated, field) == getattr(report, field)


def test_add_missing_field(report):

    updated = apply_patch(
        report,
        {"sowing_date": "10 October"},
    )

    assert updated.completed_fields == 5


def test_empty_patch(report):

    assert apply_patch(report, {}) == report


def test_invalid_field(report):

    with pytest.raises(EvonError):
        apply_patch(
            report,
            {"diagnosis": "Unknown"},
        )


def test_invalid_value(report):

    with pytest.raises(EvonError):
        apply_patch(
            report,
            {"area_affected": 5},
        )


@pytest.mark.parametrize(
    ("original", "expected"),
    [
        ("two acres", "2 acres"),
        ("four days", "4 days"),
        ("paanch acre", "5 acre"),
        ("entire two acre field", "entire 2 acre field"),
        (None, None),
    ],
)
def test_normalization(original, expected):

    assert normalize_quantity(original) == expected


@pytest.mark.asyncio
async def test_mocked_voice_correction(
    monkeypatch,
    report,
):

    monkeypatch.setattr(
        settings,
        "gnani_api_key",
        SecretStr("offline-test-key"),
    )

    def handler(request):

        return httpx.Response(
            200,
            json={
                "choices": [
                    {
                        "finish_reason": "stop",
                        "message": {
                            "content": json.dumps({"area_affected": "5 acres"}),
                        },
                    }
                ],
            },
        )

    transport = httpx.MockTransport(handler)

    async with httpx.AsyncClient(transport=transport) as client:
        result = await correct_report(
            report,
            "Nahi, paanch acre.",
            client,
        )

    assert result.report.area_affected == "5 acres"

    assert result.report.crop == "Cotton"

    assert result.report.since_when == "4 days"
