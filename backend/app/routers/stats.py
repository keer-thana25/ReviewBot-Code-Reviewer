"""
Stats route: aggregated totals for the current user.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Review, Finding, User
from app.schemas import StatsOut
from app.dependencies import get_current_user

router = APIRouter()


@router.get("/stats", response_model=StatsOut)
def get_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return review and issue counts for the current user."""
    reviews = (
        db.query(Review)
        .filter(Review.user_id == current_user.id, Review.status == "completed")
        .all()
    )
    reviews_done = len(reviews)
    review_ids = [r.id for r in reviews]

    findings = (
        db.query(Finding)
        .filter(Finding.review_id.in_(review_ids))
        .all()
        if review_ids
        else []
    )
    issues_found = len(findings)
    verified_issues = sum(1 for f in findings if f.verification == "Verified")

    return StatsOut(
        reviews_done=reviews_done,
        issues_found=issues_found,
        verified_issues=verified_issues,
    )
