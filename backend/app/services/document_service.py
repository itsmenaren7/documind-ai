"""Document upload, multi-format validation, storage, filtering, pagination, and deletion."""

import uuid
from pathlib import Path
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import NotFoundError, ValidationError
from app.core.security import safe_resolve_path, sanitize_filename, validate_document_bytes
from app.models.entities import BackgroundJob, Document, DocumentChunk, Project, User
from app.schemas.documents import DocumentResponse
from app.services.audit_service import record_audit_event


def serialize_document(doc: Document, chunk_count: int | None = None) -> DocumentResponse:
    """Serialize Document ORM without exposing internal storage_path."""
    if chunk_count is None:
        chunk_count = int(doc.metadata_json.get("chunk_count", 0)) if doc.metadata_json else 0
    return DocumentResponse(
        id=doc.id,
        project_id=doc.project_id,
        filename=doc.filename,
        original_filename=doc.original_filename,
        sha256_hash=doc.sha256_hash,
        file_size_bytes=doc.file_size_bytes,
        mime_type=doc.mime_type,
        file_format=doc.file_format or "pdf",
        page_count=doc.page_count,
        is_scanned=doc.is_scanned,
        ocr_applied=doc.ocr_applied,
        status=doc.status,
        error_message=doc.error_message,
        metadata_json=doc.metadata_json or {},
        chunk_count=chunk_count,
        created_at=doc.created_at,
        updated_at=doc.updated_at,
    )


async def save_uploaded_pdfs(
    db: Session,
    *,
    user: User,
    files: list[UploadFile],
    project_id: UUID | None = None,
) -> list[tuple[Document, BackgroundJob]]:
    """Validate uploaded documents (PDF/DOCX/XLSX), store safely, and enqueue ingestion jobs."""
    settings = get_settings()
    if not files:
        raise ValidationError("At least one document file must be provided.")
    if len(files) > settings.max_files_per_upload:
        raise ValidationError(
            "Too many files in a single upload. "
            f"Maximum allowed is {settings.max_files_per_upload}."
        )

    if project_id is not None:
        proj = db.execute(
            select(Project).where(Project.id == project_id, Project.owner_id == user.id)
        ).scalar_one_or_none()
        if proj is None:
            raise ValidationError("Selected project was not found.")

    user_dir = safe_resolve_path(settings.upload_path, str(user.id))
    user_dir.mkdir(parents=True, exist_ok=True)

    created_pairs: list[tuple[Document, BackgroundJob]] = []
    for upload in files:
        raw_name = upload.filename or "document.pdf"
        clean_name = sanitize_filename(raw_name)
        content = await upload.read()
        sha256, fmt, mime = validate_document_bytes(
            content, raw_name, settings.max_upload_size_bytes
        )

        doc_id = uuid.uuid4()
        stored_name = f"{doc_id}_{clean_name}"
        target_path = safe_resolve_path(user_dir, stored_name)
        target_path.write_bytes(content)

        doc = Document(
            id=doc_id,
            owner_id=user.id,
            project_id=project_id,
            filename=stored_name,
            original_filename=clean_name,
            storage_path=str(target_path),
            sha256_hash=sha256,
            file_size_bytes=len(content),
            mime_type=mime,
            file_format=fmt,
            status="pending",
            metadata_json={"format": fmt},
        )
        job = BackgroundJob(
            owner_id=user.id,
            document_id=doc.id,
            job_type=f"{fmt}_ingestion",
            status="queued",
            progress_pct=0,
        )
        db.add(doc)
        db.add(job)
        created_pairs.append((doc, job))

    record_audit_event(
        db,
        action="document.upload",
        resource_type="document_batch",
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        details={
            "count": len(created_pairs),
            "project_id": str(project_id) if project_id else None,
            "files": [d.original_filename for d, _ in created_pairs],
        },
    )
    db.commit()
    for doc, job in created_pairs:
        db.refresh(doc)
        db.refresh(job)
    return created_pairs


def list_user_documents(
    db: Session,
    *,
    user_id: UUID,
    project_id: UUID | None = None,
    file_format: str | None = None,
    status_filter: str | None = None,
    search: str | None = None,
    sort_by: str = "created_at",
    sort_dir: str = "desc",
    limit: int = 100,
    offset: int = 0,
) -> list[DocumentResponse]:
    stmt = select(Document).where(Document.owner_id == user_id)
    if project_id is not None:
        stmt = stmt.where(Document.project_id == project_id)
    if file_format and file_format != "all":
        stmt = stmt.where(Document.file_format == file_format.lower())
    if status_filter and status_filter != "all":
        stmt = stmt.where(Document.status == status_filter.lower())
    if search and search.strip():
        stmt = stmt.where(Document.original_filename.ilike(f"%{search.strip()}%"))

    sort_col = {
        "created_at": Document.created_at,
        "name": Document.original_filename,
        "size": Document.file_size_bytes,
        "pages": Document.page_count,
        "status": Document.status,
    }.get(sort_by, Document.created_at)

    stmt = stmt.order_by(sort_col.asc() if sort_dir == "asc" else sort_col.desc())
    stmt = stmt.offset(offset).limit(min(limit, 200))

    docs = list(db.execute(stmt).scalars().all())
    if not docs:
        return []

    counts_rows = db.execute(
        select(DocumentChunk.document_id, func.count(DocumentChunk.id))
        .where(DocumentChunk.owner_id == user_id)
        .group_by(DocumentChunk.document_id)
    ).all()
    counts = {doc_id: int(cnt) for doc_id, cnt in counts_rows}
    return [serialize_document(doc, counts.get(doc.id, 0)) for doc in docs]


def get_user_document(db: Session, *, user_id: UUID, document_id: UUID) -> Document:
    doc = db.execute(
        select(Document).where(Document.id == document_id, Document.owner_id == user_id)
    ).scalar_one_or_none()
    if doc is None:
        raise NotFoundError("Document not found.")
    return doc


def get_document_chunks(db: Session, *, user_id: UUID, document_id: UUID) -> list[DocumentChunk]:
    get_user_document(db, user_id=user_id, document_id=document_id)
    return list(
        db.execute(
            select(DocumentChunk)
            .where(DocumentChunk.document_id == document_id, DocumentChunk.owner_id == user_id)
            .order_by(DocumentChunk.chunk_index.asc())
        )
        .scalars()
        .all()
    )


def delete_user_document(
    db: Session, *, user_id: UUID, document_id: UUID, actor: User | None = None
) -> None:
    doc = get_user_document(db, user_id=user_id, document_id=document_id)
    file_path = Path(doc.storage_path)
    doc_name = doc.original_filename
    db.delete(doc)
    if actor is not None:
        record_audit_event(
            db,
            action="document.delete",
            resource_type="document",
            resource_id=str(document_id),
            actor_id=actor.id,
            actor_email=actor.email,
            actor_role=actor.role,
            details={"filename": doc_name},
        )
    db.commit()
    if file_path.exists() and file_path.is_file():
        file_path.unlink(missing_ok=True)
