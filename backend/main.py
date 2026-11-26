"""
ReviewBot Backend — main FastAPI application.
"""
import datetime
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base, SessionLocal
from app.models import Review
from app.routers import auth, reviews, stats


def _fix_stuck_reviews() -> None:
    """
    On startup, mark any reviews stuck in an intermediate state as 'partial'.
    These are reviews from a previous server run that never finished.
    """
    db = SessionLocal()
    try:
        stuck = ["pending", "validating", "analyzing", "ai_review", "verifying"]
        rows = db.query(Review).filter(Review.status.in_(stuck)).all()
        if rows:
            for r in rows:
                r.status = "partial"
                r.error_message = "Review was interrupted when the server restarted. Click Retry to re-run."
                if not r.summary:
                    r.summary = "Review interrupted."
            db.commit()
            print(f"[startup] Fixed {len(rows)} stuck review(s).")
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    _fix_stuck_reviews()
    yield


app = FastAPI(
    title="ReviewBot API",
    description="Verified AI code review service",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip().rstrip("/")
    for origin in settings.frontend_url.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(reviews.router, prefix="/api/reviews", tags=["reviews"])
app.include_router(stats.router, prefix="/api", tags=["stats"])


@app.get("/api/health")
def health_check():
    return {"status": "ok", "version": "1.0.0"}
