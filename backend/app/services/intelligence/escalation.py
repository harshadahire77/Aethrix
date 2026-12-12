import re

from pydantic import BaseModel

from app.schemas.crop_report import CropReport

# ==========================================
# ESCALATION CONFIGURATION
# ==========================================

RULE_VERSION = "1.0.1"

URGENT_MESSAGE = "Contact your local agriculture officer now."

DEFAULT_MESSAGE = (
    "No prototype escalation rule matched. This does not establish crop health."
)


# ==========================================
# ESCALATION RESPONSE SCHEMA
# ==========================================


class EscalationResult(BaseModel):
    requires_escalation: bool
    flagged: bool
    severity: str
    matched_rules: list[str]
    reasons: list[str]
    message: str
    rule_version: str = RULE_VERSION


# ==========================================
# PATTERN MATCHING UTILITY
# ==========================================


def matches(pattern: str, text: str) -> bool:
    return bool(
        re.search(
            pattern,
            text,
            flags=re.IGNORECASE,
        )
    )


# ==========================================
# MAIN ESCALATION ENGINE
# ==========================================


def evaluate_escalation(
    report: CropReport,
    previous: EscalationResult | None = None,
) -> EscalationResult:

    # Normalize report information.

    crop = (report.crop or "").lower()
    symptom = (report.symptom or "").lower()
    area = (report.area_affected or "").lower()

    text = f"{symptom} {area}"

    matched_rules: list[str] = []
    reasons: list[str] = []

    # Register a matched escalation rule.

    def add_rule(rule_id: str, reason: str):
        if rule_id not in matched_rules:
            matched_rules.append(rule_id)

        if reason not in reasons:
            reasons.append(reason)

    # ======================================
    # SYMPTOM AND SEVERITY DETECTION
    # ======================================

    widespread = matches(
        r"\b(?:widespread|entire|whole|all plants|"
        r"entire field|across the field|"
        r"most plants|throughout)\b",
        text,
    )

    severe = matches(
        r"\b(?:sudden|suddenly|rapid|rapidly|"
        r"severe|severely|extensive|mass)\b",
        text,
    )

    yellowing = matches(
        r"\b(?:yellow|yellowing|yellowish)\b",
        symptom,
    )

    wilting = matches(
        r"\bwilt(?:s|ed|ing)?\b",
        symptom,
    )

    pest_activity = matches(
        r"\b(?:pests?|insects?|infestation|"
        r"swarms?|locusts?)\b",
        symptom,
    )

    unusual = matches(
        r"\b(?:unusual|unknown|unfamiliar|"
        r"large numbers|swarm|swarms)\b",
        symptom,
    )

    # ======================================
    # ESC-001: WIDESPREAD YELLOWING
    # ======================================

    if yellowing and widespread:
        add_rule(
            "ESC-001",
            "Widespread leaf yellowing reported.",
        )

    # ======================================
    # ESC-002: SUDDEN OR SEVERE WILTING
    # ======================================

    if wilting and (severe or widespread):
        add_rule(
            "ESC-002",
            "Sudden or extensive wilting reported.",
        )

    # ======================================
    # ESC-003: UNUSUAL PEST ACTIVITY
    # ======================================

    if pest_activity and (severe or widespread or unusual):
        add_rule(
            "ESC-003",
            "Unusual or extensive pest activity reported.",
        )

    # ======================================
    # ESC-004: RAPID SPREAD OF SYMPTOMS
    # ======================================

    if matches(
        r"\b(?:rapidly spreading|rapid spread|"
        r"spreading quickly|spreading fast|"
        r"spreading rapidly|quickly spreading)\b",
        symptom,
    ):
        add_rule(
            "ESC-004",
            "Rapid spread of symptoms reported.",
        )

    # ======================================
    # ESC-005: POSSIBLE OUTBREAK
    # ======================================

    if matches(
        r"\b(?:outbreak|mass crop death|"
        r"mass plant death)\b",
        symptom,
    ):
        add_rule(
            "ESC-005",
            "Possible outbreak reported.",
        )

    # ======================================
    # ESC-006: PADDY WARNING SYMPTOMS
    # ======================================

    if matches(r"\b(?:rice|paddy)\b", crop) and matches(
        r"\b(?:water[- ]soaked|"
        r"straw[- ]colou?red|"
        r"wilting|"
        r"yellow leaf margins|"
        r"yellowing from leaf margins|"
        r"yellowing at leaf edges)\b",
        symptom,
    ):
        add_rule(
            "ESC-006",
            "Paddy warning symptoms reported.",
        )

    # ======================================
    # RETAIN PREVIOUS ESCALATION WARNINGS
    # ======================================

    previous_urgent = previous is not None and previous.requires_escalation

    if previous is not None and previous_urgent:
        matched_rules = list(dict.fromkeys(previous.matched_rules + matched_rules))

        reasons = list(dict.fromkeys(previous.reasons + reasons))

    # ======================================
    # FINAL ESCALATION DECISION
    # ======================================

    urgent = bool(matched_rules) or previous_urgent

    severity = "urgent" if urgent else "unclassified"

    message = URGENT_MESSAGE if urgent else DEFAULT_MESSAGE

    # ======================================
    # RETURN STRUCTURED RESPONSE
    # ======================================

    return EscalationResult(
        requires_escalation=urgent,
        flagged=urgent,
        severity=severity,
        matched_rules=matched_rules,
        reasons=reasons,
        message=message,
        rule_version=RULE_VERSION,
    )
