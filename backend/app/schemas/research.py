"""RAG search, citation, and research conversation schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class CitationItem(BaseModel):
    passage_id: str
    document_id: UUID
    document_name: str
    page_number: int
    chunk_index: int
    excerpt: str
    retrieval_similarity: float = Field(
        ge=0.0,
        le=1.0,
        description="Cosine similarity from vector retrieval (not factual confidence).",
    )


class SemanticSearchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=2000)
    document_ids: list[UUID] | None = None
    top_k: int = Field(default=6, ge=1, le=20)


class SemanticSearchResponse(BaseModel):
    query: str
    results: list[CitationItem]
    total_found: int


class ResearchSessionCreate(BaseModel):
    title: str = Field(default="New Research Session", min_length=1, max_length=200)
    selected_document_ids: list[UUID] = Field(default_factory=list)
    project_id: UUID | None = None


class ResearchSessionUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    selected_document_ids: list[UUID] | None = None


class ResearchAskRequest(BaseModel):
    question: str = Field(min_length=2, max_length=4000)
    document_ids: list[UUID] | None = None
    mode: str = Field(
        default="analyst",
        pattern="^(analyst|simplified|summary|fact_extract)$",
        description="Response style: analyst, simplified, summary, or fact_extract.",
    )
    top_k: int = Field(default=6, ge=1, le=15)


class ResearchMessageResponse(BaseModel):
    id: UUID
    session_id: UUID
    role: str
    content: str
    citations_json: list[CitationItem] = Field(default_factory=list)
    retrieval_metadata_json: dict = Field(default_factory=dict)
    created_at: datetime

    model_config = {"from_attributes": True}


class ResearchSessionResponse(BaseModel):
    id: UUID
    project_id: UUID | None = None
    title: str
    selected_document_ids: list[str] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime
    messages: list[ResearchMessageResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}
