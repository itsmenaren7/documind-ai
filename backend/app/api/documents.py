"""Document upload, filtering, sorting, pagination, chunk inspection, and deletion routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status
from sqlalchemy.orm import Session, sessionmaker

from app.database.session import get_db
from app.models.entities import User
from app.schemas.documents import (
    DocumentChunkResponse,
    DocumentResponse,
    DocumentUploadItemResult,
    DocumentUploadResponse,
)
from app.services.auth_service import get_current_user
from app.services.document_service import (
    delete_user_document,
    get_document_chunks,
    get_user_document,
    list_user_documents,
    save_uploaded_pdfs,
    serialize_document,
)
from app.workers.dispatcher import enqueue_document_ingestion

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentUploadResponse, status_code=status.HTTP_202_ACCEPTED)
async def upload_documents(
    files: list[UploadFile] = File(...),
    project_id: UUID | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentUploadResponse:
    pairs = await save_uploaded_pdfs(db, user=current_user, files=files, project_id=project_id)
    worker_session_factory = sessionmaker(autocommit=False, autoflush=False, bind=db.get_bind())
    results: list[DocumentUploadItemResult] = []
    for doc, job in pairs:
        enqueue_document_ingestion(doc.id, job.id, session_factory=worker_session_factory)
        results.append(DocumentUploadItemResult(document=serialize_document(doc, 0), job_id=job.id))
    return DocumentUploadResponse(uploaded=results, count=len(results))


@router.get("", response_model=list[DocumentResponse])
def get_documents(
    project_id: UUID | None = Query(default=None),
    file_format: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None),
    sort_by: str = Query(default="created_at"),
    sort_dir: str = Query(default="desc"),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentResponse]:
    return list_user_documents(
        db,
        user_id=current_user.id,
        project_id=project_id,
        file_format=file_format,
        status_filter=status_filter,
        search=search,
        sort_by=sort_by,
        sort_dir=sort_dir,
        limit=limit,
        offset=offset,
    )


@router.get("/{document_id}", response_model=DocumentResponse)
def get_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentResponse:
    doc = get_user_document(db, user_id=current_user.id, document_id=document_id)
    chunks = get_document_chunks(db, user_id=current_user.id, document_id=document_id)
    return serialize_document(doc, len(chunks))


@router.get("/{document_id}/chunks", response_model=list[DocumentChunkResponse])
def read_document_chunks(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentChunkResponse]:
    chunks = get_document_chunks(db, user_id=current_user.id, document_id=document_id)
    return [DocumentChunkResponse.model_validate(c) for c in chunks]


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    delete_user_document(db, user_id=current_user.id, document_id=document_id, actor=current_user)
