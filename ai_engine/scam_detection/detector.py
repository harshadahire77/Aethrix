from .rules import SCAM_RULES
from .risk_score import calculate_risk_score


def detect_scam(text):

    if not isinstance(text, str) or not text.strip():
        return {
            "is_suspicious": False,
            "detected_categories": [],
            "suspicious_indicators": [],
            "risk_score": 0,
            "risk_level": "LOW"
        }

    text = text.casefold()

    detected_categories = {}
    suspicious_indicators = []

    for category, rule in SCAM_RULES.items():

        for keyword in rule["keywords"]:

            if keyword.casefold() in text:

                detected_categories[category] = rule["weight"]

                suspicious_indicators.append(keyword)

                break

    risk = calculate_risk_score(detected_categories)

    return {
        "is_suspicious": len(detected_categories) > 0,
        "detected_categories": list(detected_categories.keys()),
        "suspicious_indicators": suspicious_indicators,
        "risk_score": risk["risk_score"],
        "risk_level": risk["risk_level"]
    }
