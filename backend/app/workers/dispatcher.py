"""Unified background job dispatcher supporting Celery+Redis and local worker pool."""

import logging
from concurrent.futures import Future, ThreadPoolExecutor
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.database.session import SessionLocal
from app.rag.pipeline import ingest_document
from app.workers.celery_app import celery_app, process_document_task

logger = logging.getLogger(__name__)

_executor = ThreadPoolExecutor(max_workers=4, thread_name_prefix="documind-worker")


def _run_local_ingestion(document_id: UUID, job_id: UUID, session_factory=SessionLocal) -> None:
    db: Session = session_factory()
    try:
        ingest_document(db, document_id=document_id, job_id=job_id)
    except Exception as exc:
        logger.warning("Background ingestion finished with error for %s: %s", document_id, exc)
    finally:
        db.close()


def enqueue_document_ingestion(
    document_id: UUID,
    job_id: UUID,
    *,
    session_factory=SessionLocal,
) -> Future | None:
    """Dispatch document ingestion to Celery or local ThreadPoolExecutor."""
    settings = get_settings()
    if settings.task_backend == "celery":
        process_document_task.delay(str(document_id), str(job_id))
        return None
    return _executor.submit(_run_local_ingestion, document_id, job_id, session_factory)


def check_redis_health() -> dict[str, object]:
    """Check Redis connectivity when Celery backend is enabled or configured."""
    settings = get_settings()
    if settings.task_backend != "celery":
        return {"status": "skipped", "detail": "Using local in-process worker pool"}
    try:
        import redis

        client = redis.Redis.from_url(
            settings.redis_url, socket_connect_timeout=2, socket_timeout=2
        )
        ok = bool(client.ping())
        return {"status": "up" if ok else "down"}
    except Exception:
        return {"status": "down"}


def check_worker_health() -> dict[str, object]:
    """Check background worker availability."""
    settings = get_settings()
    if settings.task_backend != "celery":
        return {"status": "up", "mode": "local_thread_pool"}
    try:
        inspect = celery_app.control.inspect(timeout=1.5)
        active = inspect.ping()
        return {"status": "up" if active else "degraded", "mode": "celery"}
    except Exception:
        return {"status": "down", "mode": "celery"}
