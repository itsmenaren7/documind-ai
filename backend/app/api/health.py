"""Health and readiness operational endpoints."""

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.ai.providers import get_embedding_provider, get_llm_provider
from app.core.config import get_settings
from app.database.session import check_database_health, get_db
from app.document_processing.extractor import is_tesseract_available
from app.models.entities import BackgroundJob
from app.workers.dispatcher import check_redis_health, check_worker_health

router = APIRouter(tags=["Operations"])


@router.get("/health")
def health_check() -> dict[str, str]:
    """Liveness probe returning safe application status."""
    settings = get_settings()
    return {
        "status": "healthy",
        "service": settings.app_name,
        "timestamp": datetime.now(UTC).isoformat(),
    }


@router.get("/ready")
def readiness_check(response: Response, db: Session = Depends(get_db)) -> dict[str, object]:
    """Readiness probe verifying database, Redis, worker, and AI provider readiness."""
    settings = get_settings()
    db_ok = check_database_health()
    redis_status = check_redis_health()
    worker_status = check_worker_health()

    ai_status: dict[str, object] = {"status": "up"}
    try:
        llm = get_llm_provider(settings)
        emb = get_embedding_provider(settings)
        ai_status["llm_provider"] = llm.provider_name
        ai_status["embedding_provider"] = emb.provider_name
    except Exception:
        ai_status = {"status": "degraded", "detail": "AI provider not configured"}

    failed_jobs = 0
    if db_ok:
        failed_jobs = int(
            db.execute(
                select(func.count(BackgroundJob.id)).where(BackgroundJob.status == "failed")
            ).scalar_one()
            or 0
        )

    redis_ok = redis_status.get("status") in {"up", "skipped"}
    overall_ready = db_ok and redis_ok

    if not overall_ready:
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return {
        "status": "ready" if overall_ready else "not_ready",
        "checks": {
            "database": "up" if db_ok else "down",
            "redis": redis_status,
            "worker": worker_status,
            "ai_provider": ai_status,
            "ocr_binary": "available" if is_tesseract_available() else "unavailable",
        },
        "metrics": {
            "failed_background_jobs": failed_jobs,
        },
        "timestamp": datetime.now(UTC).isoformat(),
    }
