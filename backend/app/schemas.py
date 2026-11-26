"""
Pydantic schemas for request/response validation.
"""
from __future__ import annotations
import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, field_validator


# ── Auth ────────────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    confirm_password: str

    @field_validator("name")
    @classmethod
    def name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Name cannot be empty")
        return v.strip()

    @field_validator("password")
    @classmethod
    def password_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v: str, info) -> str:
        if "password" in info.data and v != info.data["password"]:
            raise ValueError("Passwords do not match")
        return v


class SigninRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True


# ── Findings ────────────────────────────────────────────────────────────────

class FindingOut(BaseModel):
    id: int
    line: Optional[int]
    severity: str
    category: str
    title: str
    explanation: str
    suggested_fix: Optional[str]
    code_at_line: Optional[str]
    verification: str
    source: Optional[str]

    class Config:
        from_attributes = True


# ── Reviews ─────────────────────────────────────────────────────────────────

class ReviewCreate(BaseModel):
    code: str
    title: Optional[str] = None


class ReviewSummary(BaseModel):
    id: int
    title: str
    score: Optional[float]
    status: str
    created_at: datetime.datetime
    finding_count: int

    class Config:
        from_attributes = True


class ReviewDetail(BaseModel):
    id: int
    title: str
    code_snippet: str
    score: Optional[float]
    summary: Optional[str]
    status: str
    error_message: Optional[str]
    created_at: datetime.datetime
    findings: List[FindingOut]

    class Config:
        from_attributes = True


# ── Stats ────────────────────────────────────────────────────────────────────

class StatsOut(BaseModel):
    reviews_done: int
    issues_found: int
    verified_issues: int
