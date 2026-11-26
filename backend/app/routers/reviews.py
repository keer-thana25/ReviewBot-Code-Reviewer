"""
Reviews routes: create, list, get, delete, retry-ai.
"""
import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Review, Finding, User
from app.schemas import ReviewSummary, ReviewDetail
from app.dependencies import get_current_user
from app.agent import run_review_pipeline

router = APIRouter()
MAX_UPLOAD_BYTES = 100 * 1024


def _auto_title(code: str, explicit: str | None, filename: str | None = None) -> str:
    """
    Title priority: explicit → filename → first real code line → date-stamped fallback.
    Skips blank lines, comments, docstrings, and decorators.
    """
    if explicit and explicit.strip():
        return explicit.strip()[:200]
    if filename:
        name = filename.rsplit(".", 1)[0] if "." in filename else filename
        return name[:200] or "Untitled Review"
    skip = ("#", '"""', "'''", '"', "'", "@")
    for line in code.splitlines():
        stripped = line.strip()
        if not stripped or any(stripped.startswith(p) for p in skip):
            continue
        return stripped[:80]
    date_str = datetime.datetime.now().strftime("%b %d, %Y")
    return f"Untitled Review – {date_str}"


def _get_owned_review(review_id: int, user_id: int, db: Session) -> Review:
    review = db.query(Review).filter(Review.id == review_id).first()
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    if review.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    return review


@router.post("", status_code=status.HTTP_202_ACCEPTED)
def create_review(
    code: str = Form(None),
    title: str = Form(None),
    file: UploadFile = File(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    filename = None
    if file is not None:
        raw_bytes = file.file.read()
        if len(raw_bytes) > MAX_UPLOAD_BYTES:
            raise HTTPException(413, "Uploaded file exceeds the 100 KB limit.")
        try:
            code = raw_bytes.decode("utf-8")
        except UnicodeDecodeError:
            raise HTTPException(422, "File is not valid UTF-8 text.")
        filename = file.filename

    if not code or not code.strip():
        raise HTTPException(422, "No code provided.")

    review = Review(
        user_id=current_user.id,
        title=_auto_title(code, title, filename),
        code_snippet=code,
        status="pending",
    )
    db.add(review)
    db.commit()
    db.refresh(review)

    review = run_review_pipeline(db, review, code)
    return {"id": review.id, "status": review.status}


@router.post("/{review_id}/retry-ai", status_code=status.HTTP_202_ACCEPTED)
def retry_ai_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Re-run the full pipeline on an existing review (useful after partial/failed)."""
    review = _get_owned_review(review_id, current_user.id, db)
    allowed = {"partial", "failed", "completed"}
    if review.status not in allowed:
        raise HTTPException(400, "Review is still being processed.")

    # Delete old findings and reset
    db.query(Finding).filter(Finding.review_id == review_id).delete()
    review.status = "pending"
    review.error_message = None
    review.summary = None
    review.score = None
    db.commit()

    review = run_review_pipeline(db, review, review.code_snippet)
    return {"id": review.id, "status": review.status}


@router.get("", response_model=List[ReviewSummary])
def list_reviews(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    reviews = (
        db.query(Review)
        .filter(Review.user_id == current_user.id)
        .order_by(Review.created_at.desc())
        .all()
    )
    result = []
    for r in reviews:
        finding_count = db.query(Finding).filter(Finding.review_id == r.id).count()
        result.append(ReviewSummary(
            id=r.id, title=r.title, score=r.score,
            status=r.status, created_at=r.created_at, finding_count=finding_count,
        ))
    return result


@router.get("/{review_id}", response_model=ReviewDetail)
def get_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return _get_owned_review(review_id, current_user.id, db)


@router.delete("/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(
    review_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    review = _get_owned_review(review_id, current_user.id, db)
    db.delete(review)
    db.commit()
