import pytest

from ai_engine.scam_detection import detect_scam


def test_english_otp_scam():

    text = "Please share your otp immediately"

    result = detect_scam(text)

    assert result["is_suspicious"] is True
    assert "OTP_FRAUD" in result["detected_categories"]


def test_banking_scam():

    text = "Your bank account will be blocked"

    result = detect_scam(text)

    assert result["is_suspicious"] is True
    assert "BANKING_FRAUD" in result["detected_categories"]


def test_hindi_scam():

    text = "ओटीपी बताएं"

    result = detect_scam(text)

    assert result["is_suspicious"] is True


def test_marathi_scam():

    text = "ओटीपी सांगा"

    result = detect_scam(text)

    assert result["is_suspicious"] is True


def test_safe_message():

    text = "Hello, how are you?"

    result = detect_scam(text)

    assert result["is_suspicious"] is False
    assert result["risk_score"] == 0
