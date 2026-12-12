"""Pydantic schemas for Projects, Risks, Security Center, Audit Logs, User RBAC, and Analytics."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    code: str = Field(min_length=2, max_length=40)
    sector: str = Field(default="construction", max_length=64)
    location: str = Field(default="Dubai, UAE", max_length=160)
    description: str = Field(default="", max_length=2000)


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    status: Literal["active", "at_risk", "completed"] | None = None
    location: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)


class ProjectResponse(BaseModel):
    id: UUID
    name: str
    code: str
    sector: str
    location: str
    status: str
    description: str
    document_count: int = 0
    open_risk_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RiskItemResponse(BaseModel):
    id: UUID
    project_id: UUID | None = None
    document_id: UUID | None = None
    document_name: str | None = None
    title: str
    category: str
    severity: str
    status: str
    source_page: int | None = None
    evidence_excerpt: str
    created_at: datetime
    resolved_at: datetime | None = None

    model_config = {"from_attributes": True}


class RiskUpdateRequest(BaseModel):
    status: Literal["open", "resolved"]


class ProjectAnalyticsResponse(BaseModel):
    project: ProjectResponse
    document_count: int
    processed_count: int
    failed_count: int
    total_chunks: int
    format_distribution: list[dict[str, object]]
    open_risks: int
    resolved_risks: int
    risks: list[RiskItemResponse]
    construction_signals: dict[str, list[dict[str, object]]]
    ai_summary: str | None = None
    ai_summary_citations: list[dict[str, object]] = Field(default_factory=list)


class DailyMetricPoint(BaseModel):
    date: str
    uploads: int = 0
    processed: int = 0
    failed: int = 0
    queries: int = 0
    responses: int = 0


class FormatDistributionPoint(BaseModel):
    format: str
    count: int
    percentage: float


class ProjectPerformancePoint(BaseModel):
    project_id: str
    project_name: str
    documents: int
    processed: int
    open_risks: int


class RiskAnalyticsPoint(BaseModel):
    severity: str
    open_count: int
    resolved_count: int


class ExecutiveAnalyticsResponse(BaseModel):
    has_historical_data: bool
    total_documents: int
    processed_documents: int
    total_projects: int
    ai_queries: int
    processing_success_rate: float | None
    outstanding_risks: int
    resolved_risks: int
    last_synchronized_at: datetime
    daily_processing: list[DailyMetricPoint]
    format_distribution: list[FormatDistributionPoint]
    project_performance: list[ProjectPerformancePoint]
    risk_breakdown: list[RiskAnalyticsPoint]


class AuditLogResponse(BaseModel):
    id: UUID
    actor_email: str
    actor_role: str
    action: str
    resource_type: str
    resource_id: str | None = None
    status: str
    ip_address: str
    details_json: dict = Field(default_factory=dict)
    created_at: datetime

    model_config = {"from_attributes": True}


class SecurityTestResultResponse(BaseModel):
    id: UUID
    test_code: str
    test_name: str
    category: str
    severity: str
    expected_result: str
    actual_result: str
    status: str
    execution_ms: float
    description: str
    methodology: str
    evidence: str
    affected_component: str
    remediation: str
    executed_at: datetime

    model_config = {"from_attributes": True}


class SecurityRunResponse(BaseModel):
    id: UUID
    triggered_by_email: str
    total_tests: int
    passed_tests: int
    failed_tests: int
    not_tested_count: int
    needs_review_count: int
    security_score: float | None
    methodology_note: str
    created_at: datetime
    results: list[SecurityTestResultResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class SecurityOverviewResponse(BaseModel):
    latest_run: SecurityRunResponse | None = None
    category_summary: list[dict[str, object]] = Field(default_factory=list)
    severity_summary: list[dict[str, object]] = Field(default_factory=list)
    historical_runs: list[dict[str, object]] = Field(default_factory=list)
    insufficient_evidence: bool = True


class UserAccessUpdateRequest(BaseModel):
    role: Literal["admin", "project_manager", "security_analyst", "researcher"] | None = None
    is_active: bool | None = None
