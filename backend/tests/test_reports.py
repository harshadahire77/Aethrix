from types import SimpleNamespace
from unittest.mock import Mock

import httpx
import pytest

from app.main import app
from app.routes import reports
from app.routes.auth import get_current_user
from app.security.clerk import AuthenticatedUser


@pytest.fixture
def mock_db(monkeypatch):
    db = Mock()
    query = Mock()
    db.table.return_value = query
    for method in ("select", "eq", "order", "range"):
        getattr(query, method).return_value = query
    query.execute.return_value = SimpleNamespace(data=[])
    monkeypatch.setattr(reports, "get_supabase_client", lambda: db)
    return db, query


@pytest.fixture
def authenticated():
    async def fake_user():
        return AuthenticatedUser(
            user_id="user_test123",
            session_id="sess_test123",
            authorized_party="http://localhost:5173",
            issued_at=1,
            expires_at=9999999999,
        )

    app.dependency_overrides[get_current_user] = fake_user
    try:
        yield
    finally:
        app.dependency_overrides.pop(get_current_user, None)


async def request(path="/api/reports"):
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        return await client.get(path)


@pytest.mark.asyncio
async def test_reports_require_authentication(mock_db):
    db, _ = mock_db
    assert (await request()).status_code == 401
    db.table.assert_not_called()


@pytest.mark.asyncio
async def test_reports_scoped_to_verified_user(mock_db, authenticated):
    db, query = mock_db
    response = await request("/api/reports?clerk_user_id=user_other&limit=10&offset=2")
    assert response.status_code == 200
    assert response.json() == {"reports": [], "next_offset": None}
    assert response.headers["cache-control"] == "private, no-store"
    db.table.assert_called_once_with("conversation_turns")
    query.eq.assert_any_call("clerk_user_id", "user_test123")
    query.eq.assert_any_call("confirmed", True)
    query.eq.assert_any_call("status", "confirmed")
    query.range.assert_called_once_with(2, 12)


@pytest.mark.asyncio
async def test_reports_return_confirmed_snapshot(mock_db, authenticated):
    _, query = mock_db
    query.execute.return_value = SimpleNamespace(data=[{
        "session_id": "synthetic-session",
        "language": "en-IN",
        "created_at": "2026-10-10T00:00:00Z",
        "report_snapshot": {
            "crop": "Cotton",
            "sowing_date": "10 October",
            "growth_stage": "Flowering",
            "symptom": "Widespread yellowing",
            "area_affected": "Entire field",
            "since_when": "4 days",
        },
        "escalation_snapshot": {
            "requires_escalation": True,
            "flagged": True,
            "severity": "urgent",
            "matched_rules": ["ESC-001"],
            "reasons": ["Synthetic warning"],
            "message": "Contact your local agriculture officer now.",
            "rule_version": "1.0.1",
        },
    }])
    response = await request()
    assert response.status_code == 200
    record = response.json()["reports"][0]
    assert record["report"]["crop"] == "Cotton"
    assert record["confirmed"] is True
    assert record["escalation"]["requires_escalation"] is True
    assert "transcript" not in record


@pytest.mark.asyncio
async def test_reports_database_failure_is_sanitized(mock_db, authenticated):
    _, query = mock_db
    query.execute.side_effect = RuntimeError("private diagnostic details")
    response = await request()
    assert response.status_code == 503
    assert response.json() == {"detail": "Report history is temporarily unavailable."}


@pytest.mark.asyncio
async def test_reports_reject_invalid_limit(mock_db, authenticated):
    db, _ = mock_db
    assert (await request("/api/reports?limit=101")).status_code == 422
    db.table.assert_not_called()
