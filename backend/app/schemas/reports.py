"""Document comparison, report generation, dashboard, and runtime settings schemas."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.documents import BackgroundJobResponse, DocumentResponse
from app.schemas.research import CitationItem, ResearchSessionResponse

ReportType = Literal[
    "executive_summary",
    "detailed_research",
    "key_findings",
    "key_extraction",
    "risk_inconsistency",
    "qa_report",
    "comparison",
    "project_intelligence",
    "document_processing",
    "security_audit",
    "risk_assessment",
    "ai_activity",
]


class CompareDocumentsRequest(BaseModel):
    document_ids: list[UUID] = Field(min_length=2, max_length=6)
    focus_topic: str | None = Field(default=None, max_length=500)
    save_as_report: bool = True


class ComparisonFinding(BaseModel):
    category: Literal["similarity", "difference", "conflict", "missing_information"]
    title: str
    description: str
    supporting_citations: list[CitationItem] = Field(default_factory=list)


class CompareDocumentsResponse(BaseModel):
    report_id: UUID | None = None
    documents_compared: list[str]
    summary: str
    similarities: list[ComparisonFinding] = Field(default_factory=list)
    differences: list[ComparisonFinding] = Field(default_factory=list)
    conflicts: list[ComparisonFinding] = Field(default_factory=list)
    missing_information: list[ComparisonFinding] = Field(default_factory=list)
    markdown_report: str


class GenerateReportRequest(BaseModel):
    report_type: Literal[
        "executive_summary",
        "detailed_research",
        "key_findings",
        "key_extraction",
        "risk_inconsistency",
        "qa_report",
        "project_intelligence",
        "document_processing",
        "security_audit",
        "risk_assessment",
        "ai_activity",
    ]
    document_ids: list[UUID] = Field(default_factory=list, max_length=25)
    project_id: UUID | None = None
    title: str | None = Field(default=None, max_length=255)
    custom_focus: str | None = Field(default=None, max_length=1000)


class ReportResponse(BaseModel):
    id: UUID
    project_id: UUID | None = None
    report_type: str
    title: str
    source_document_ids: list[str] = Field(default_factory=list)
    content_markdown: str
    structured_data_json: dict = Field(default_factory=dict)
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardStatsResponse(BaseModel):
    total_documents: int
    processed_documents: int
    processing_documents: int
    failed_documents: int
    total_chunks: int
    total_storage_bytes: int
    total_reports: int
    total_research_sessions: int
    recent_documents: list[DocumentResponse] = Field(default_factory=list)
    recent_jobs: list[BackgroundJobResponse] = Field(default_factory=list)
    recent_sessions: list[ResearchSessionResponse] = Field(default_factory=list)


class RuntimeSettingsResponse(BaseModel):
    app_name: str
    app_env: str
    llm_provider: str
    embedding_provider: str
    llm_model: str
    embedding_model: str
    chunk_size_chars: int
    chunk_overlap_chars: int
    retrieval_top_k: int
    max_upload_size_mb: int
    max_files_per_upload: int
    database_dialect: str
    task_backend: str
    ocr_available: bool
