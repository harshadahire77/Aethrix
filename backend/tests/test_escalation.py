import pytest

from app.schemas.crop_report import CropReport
from app.services.intelligence.escalation import (
    URGENT_MESSAGE,
    evaluate_escalation,
)


def make_report(**changes):

    data = {
        "crop": "Cotton",
        "sowing_date": None,
        "growth_stage": None,
        "symptom": None,
        "area_affected": None,
        "since_when": None,
    }

    data.update(changes)

    return CropReport.model_validate(data)


@pytest.mark.parametrize(
    ("symptom", "area", "rule_id"),
    [
        (
            "Yellow leaves",
            "Entire two acre field",
            "ESC-001",
        ),
        (
            "Sudden wilting",
            "2 acres",
            "ESC-002",
        ),
        (
            "Unusual pest infestation",
            None,
            "ESC-003",
        ),
        (
            "Symptoms spreading rapidly",
            None,
            "ESC-004",
        ),
        (
            "Possible pest outbreak",
            None,
            "ESC-005",
        ),
    ],
)
def test_urgent_rules(symptom, area, rule_id):

    report = make_report(
        symptom=symptom,
        area_affected=area,
    )

    result = evaluate_escalation(report)

    assert result.requires_escalation is True

    assert result.flagged is True

    assert result.severity == "urgent"

    assert rule_id in result.matched_rules

    assert result.message == URGENT_MESSAGE


def test_paddy_warning():

    report = make_report(
        crop="Paddy",
        symptom="Water-soaked streaks",
    )

    result = evaluate_escalation(report)

    assert "ESC-006" in result.matched_rules


def test_localized_symptoms():

    report = make_report(
        symptom="Yellow leaves on a few plants",
    )

    result = evaluate_escalation(report)

    assert result.requires_escalation is False

    assert result.severity == "unclassified"


def test_missing_symptoms():

    report = make_report()

    result = evaluate_escalation(report)

    assert result.flagged is False

    assert result.matched_rules == []


def test_incomplete_report_still_escalates():

    report = make_report(
        symptom="Sudden severe wilting",
    )

    assert report.is_complete is False

    result = evaluate_escalation(report)

    assert result.requires_escalation is True
