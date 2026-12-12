def calculate_risk_score(detected_categories):

    score = sum(detected_categories.values())

    score = min(score, 100)

    if score >= 75:
        level = "CRITICAL"

    elif score >= 50:
        level = "HIGH"

    elif score >= 25:
        level = "MEDIUM"

    else:
        level = "LOW"

    return {
        "risk_score": score,
        "risk_level": level
    }
