CATEGORY_EXPLANATIONS = {
    "OTP_FRAUD": "The conversation contains a request for sensitive OTP information.",

    "BANKING_FRAUD": "The conversation contains suspicious banking-related statements.",

    "UPI_FRAUD": "The conversation contains potentially unsafe UPI payment instructions.",

    "LOTTERY_FRAUD": "The conversation contains suspicious lottery or prize claims.",

    "JOB_FRAUD": "The conversation contains potentially fraudulent job payment requests.",

    "INVESTMENT_FRAUD": "The conversation contains suspicious investment promises.",

    "URGENCY_THREAT": "The conversation uses urgency or threats to influence the user."
}


def generate_explanation(detection_result):

    categories = detection_result.get(
        "detected_categories", []
    )

    indicators = detection_result.get(
        "suspicious_indicators", []
    )

    explanations = []

    for category in categories:

        explanation = CATEGORY_EXPLANATIONS.get(
            category,
            "Suspicious activity detected."
        )

        explanations.append(explanation)

    return {
        "summary": (
            "Potential scam indicators detected."
            if categories
            else "No known scam indicators detected."
        ),
        "reasons": explanations,
        "suspicious_indicators": indicators,
        "recommendation": (
            "Do not share OTP, PIN, passwords or banking details. "
            "Verify the request through official channels."
            if categories
            else "Continue to remain cautious with unknown callers."
        )
    }
