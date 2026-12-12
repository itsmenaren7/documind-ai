"""Celery worker configuration and background tasks."""

import logging
from uuid import UUID

from celery import Celery

from app.core.config import get_settings
from app.database.session import SessionLocal
from app.rag.pipeline import ingest_document

logger = logging.getLogger(__name__)
settings = get_settings()

celery_app = Celery(
    "documind_worker",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)
celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
    task_track_started=True,
    task_acks_late=True,
    broker_connection_retry_on_startup=True,
)


@celery_app.task(name="documind.process_document", bind=True, max_retries=2)
def process_document_task(self, document_id: str, job_id: str) -> dict[str, str]:
    """Celery task to ingest and vector-index a PDF document."""
    db = SessionLocal()
    try:
        doc = ingest_document(db, document_id=UUID(document_id), job_id=UUID(job_id))
        return {"document_id": str(doc.id), "status": doc.status}
    except Exception as exc:
        logger.error("Celery task failed for document %s: %s", document_id, exc)
        return {"document_id": document_id, "status": "failed"}
    finally:
        db.close()
