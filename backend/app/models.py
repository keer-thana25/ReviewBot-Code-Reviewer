"""
SQLAlchemy ORM models: users, reviews, findings.
"""
import datetime
from sqlalchemy import (
    Column, Integer, String, Text, Float, DateTime, ForeignKey, Enum
)
from sqlalchemy.orm import relationship
import enum

from app.database import Base


class SeverityEnum(str, enum.Enum):
    critical = "critical"
    high = "high"
    medium = "medium"
    low = "low"


class CategoryEnum(str, enum.Enum):
    bug = "bug"
    security = "security"
    performance = "performance"
    style = "style"
    syntax = "syntax"


class VerificationEnum(str, enum.Enum):
    verified = "Verified"
    ai_suggestion = "AI suggestion"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    reviews = relationship("Review", back_populates="owner", cascade="all, delete-orphan")


class Review(Base):
    __tablename__ = "reviews"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    title = Column(String(255), nullable=False)
    code_snippet = Column(Text, nullable=False)
    score = Column(Float, nullable=True)
    summary = Column(Text, nullable=True)
    status = Column(String(50), default="pending")  # pending, completed, failed
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    owner = relationship("User", back_populates="reviews")
    findings = relationship("Finding", back_populates="review", cascade="all, delete-orphan")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    review_id = Column(Integer, ForeignKey("reviews.id"), nullable=False)
    line = Column(Integer, nullable=True)
    severity = Column(String(20), nullable=False)
    category = Column(String(20), nullable=False)
    title = Column(String(500), nullable=False)
    explanation = Column(Text, nullable=False)
    suggested_fix = Column(Text, nullable=True)
    code_at_line = Column(Text, nullable=True)
    verification = Column(String(20), nullable=False)  # Verified | AI suggestion
    source = Column(String(50), nullable=True)  # ruff | bandit | gemini | merged

    review = relationship("Review", back_populates="findings")
