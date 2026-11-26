"""
Tests for auth, access control, and verification logic.
Run with: pytest tests/ -v
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base
from app.dependencies import get_db
from main import app

# ── Test database setup ──────────────────────────────────────────────────────

TEST_DB_URL = "sqlite:///./test_reviewbot.db"
engine = create_engine(TEST_DB_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Drop and recreate all tables at session start so each test run starts fresh
Base.metadata.drop_all(bind=engine)
Base.metadata.create_all(bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


# ── Helper ───────────────────────────────────────────────────────────────────

def register_and_login(email: str, password: str = "password123", name: str = "Test User") -> str:
    """Register a user and return the JWT token."""
    r = client.post("/api/auth/signup", json={
        "name": name, "email": email,
        "password": password, "confirm_password": password,
    })
    assert r.status_code == 201, r.json()
    return r.json()["access_token"]


# ── Auth tests ───────────────────────────────────────────────────────────────

def test_signup_success():
    r = client.post("/api/auth/signup", json={
        "name": "Alice",
        "email": "alice@example.com",
        "password": "securePass1",
        "confirm_password": "securePass1",
    })
    assert r.status_code == 201
    assert "access_token" in r.json()


def test_signup_duplicate_email():
    # Register once
    client.post("/api/auth/signup", json={
        "name": "Bob", "email": "bob@example.com",
        "password": "securePass1", "confirm_password": "securePass1",
    })
    # Try again with same email
    r = client.post("/api/auth/signup", json={
        "name": "Bob2", "email": "bob@example.com",
        "password": "securePass1", "confirm_password": "securePass1",
    })
    assert r.status_code == 409


def test_signup_password_mismatch():
    r = client.post("/api/auth/signup", json={
        "name": "Carol", "email": "carol@example.com",
        "password": "securePass1", "confirm_password": "different",
    })
    assert r.status_code == 422


def test_signup_short_password():
    r = client.post("/api/auth/signup", json={
        "name": "Dave", "email": "dave@example.com",
        "password": "short", "confirm_password": "short",
    })
    assert r.status_code == 422


def test_signin_success():
    client.post("/api/auth/signup", json={
        "name": "Eve", "email": "eve@example.com",
        "password": "password123", "confirm_password": "password123",
    })
    r = client.post("/api/auth/signin", json={
        "email": "eve@example.com", "password": "password123",
    })
    assert r.status_code == 200
    assert "access_token" in r.json()


def test_signin_wrong_password():
    client.post("/api/auth/signup", json={
        "name": "Frank", "email": "frank@example.com",
        "password": "password123", "confirm_password": "password123",
    })
    r = client.post("/api/auth/signin", json={
        "email": "frank@example.com", "password": "wrongpassword",
    })
    assert r.status_code == 401


def test_me_requires_auth():
    r = client.get("/api/auth/me")
    assert r.status_code == 403  # No token → forbidden


def test_me_with_valid_token():
    token = register_and_login("george@example.com")
    r = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200
    assert r.json()["email"] == "george@example.com"


# ── Access control tests ──────────────────────────────────────────────────────

def test_review_access_control():
    """User A cannot read or delete User B's review."""
    token_a = register_and_login("userA@example.com")
    token_b = register_and_login("userB@example.com")

    sample = "x = 1\nprint(x)\n"

    # Create a review as User A
    r = client.post(
        "/api/reviews",
        data={"code": sample, "title": "A's review"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert r.status_code == 202
    review_id = r.json()["id"]

    # User B tries to read it → 403
    r2 = client.get(
        f"/api/reviews/{review_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert r2.status_code == 403

    # User B tries to delete it → 403
    r3 = client.delete(
        f"/api/reviews/{review_id}",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert r3.status_code == 403


# ── Verification logic unit tests ─────────────────────────────────────────────

from app.agent import (
    RawFinding, verify_findings, compute_score, validate_code, VerifiedFinding
)


def _make_raw(source: str, line: int, code_at_line: str = None, severity: str = "medium") -> RawFinding:
    return RawFinding(
        line=line,
        severity=severity,
        category="bug",
        title=f"{source} finding at line {line}",
        explanation="Test finding",
        suggested_fix=None,
        code_at_line=code_at_line,
        source=source,
    )


CODE = "import os\neval(input())\npassword = 'secret'\n"
LINES = CODE.splitlines()


def test_static_findings_are_verified():
    ruff = [_make_raw("ruff", 1, "import os")]
    result = verify_findings(ruff, [], [], LINES)
    assert len(result) == 1
    assert result[0].verification == "Verified"
    assert result[0].source == "ruff"


def test_ai_finding_matching_code_is_suggestion():
    ai = [_make_raw("gemini", 2, "eval(input())")]
    result = verify_findings([], [], ai, LINES)
    assert len(result) == 1
    assert result[0].verification == "AI suggestion"


def test_ai_finding_wrong_code_discarded():
    ai = [_make_raw("gemini", 2, "this is wrong code")]
    result = verify_findings([], [], ai, LINES)
    assert len(result) == 0


def test_ai_finding_invalid_line_discarded():
    ai = [_make_raw("gemini", 999, "some code")]
    result = verify_findings([], [], ai, LINES)
    assert len(result) == 0


def test_static_and_ai_same_line_merged():
    ruff = [_make_raw("ruff", 2, "eval(input())")]
    ai = [_make_raw("gemini", 2, "eval(input())")]
    result = verify_findings(ruff, [], ai, LINES)
    # Should be ONE merged verified finding
    assert len(result) == 1
    assert result[0].verification == "Verified"
    assert "AI note:" in result[0].explanation


def test_two_different_issues_same_line_stay_separate():
    ruff = [_make_raw("ruff", 1, "import os")]
    bandit = [_make_raw("bandit", 1, "import os")]
    result = verify_findings(ruff, bandit, [], LINES)
    assert len(result) == 2


def test_score_full():
    result = compute_score([])
    assert result == 100.0


def test_score_critical():
    f = VerifiedFinding(1, "critical", "bug", "t", "e", None, None, "Verified", "ruff")
    assert compute_score([f]) == 80.0


def test_score_ai_half_weight():
    f = VerifiedFinding(1, "critical", "bug", "t", "e", None, None, "AI suggestion", "gemini")
    assert compute_score([f]) == 90.0


def test_score_floor_zero():
    findings = [
        VerifiedFinding(1, "critical", "bug", "t", "e", None, None, "Verified", "ruff")
        for _ in range(10)
    ]
    assert compute_score(findings) == 0.0


def test_validate_empty_code():
    with pytest.raises(ValueError, match="empty"):
        validate_code("")


def test_validate_too_many_lines():
    code = "\n".join(["x = 1"] * 501)
    with pytest.raises(ValueError, match="line limit"):
        validate_code(code)


def test_validate_syntax_error():
    findings = validate_code("def foo(:\n    pass\n")
    assert len(findings) == 1
    assert findings[0].category == "syntax"
