"""Document, chunk, and background job schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class DocumentResponse(BaseModel):
    id: UUID
    project_id: UUID | None = None
    filename: str
    original_filename: str
    sha256_hash: str
    file_size_bytes: int
    mime_type: str
    file_format: str = "pdf"
    page_count: int
    is_scanned: bool
    ocr_applied: bool
    status: str
    error_message: str | None = None
    metadata_json: dict = Field(default_factory=dict)
    chunk_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentUploadItemResult(BaseModel):
    document: DocumentResponse
    job_id: UUID


class DocumentUploadResponse(BaseModel):
    uploaded: list[DocumentUploadItemResult]
    count: int


class DocumentChunkResponse(BaseModel):
    id: UUID
    document_id: UUID
    chunk_index: int
    page_number: int
    content: str
    token_estimate: int
    char_start: int
    char_end: int

    model_config = {"from_attributes": True}


class BackgroundJobResponse(BaseModel):
    id: UUID
    document_id: UUID | None = None
    job_type: str
    status: str
    progress_pct: int
    result_summary: str | None = None
    error_message: str | None = None
    started_at: datetime | None = None
    completed_at: datetime | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
