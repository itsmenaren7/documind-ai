"""Document comparison, report generation, analytics, jobs, and runtime settings routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import NotFoundError
from app.database.session import get_db
from app.document_processing.extractor import is_tesseract_available
from app.models.entities import BackgroundJob, User
from app.schemas.documents import BackgroundJobResponse
from app.schemas.enterprise import ExecutiveAnalyticsResponse
from app.schemas.reports import (
    CompareDocumentsRequest,
    CompareDocumentsResponse,
    DashboardStatsResponse,
    GenerateReportRequest,
    ReportResponse,
    RuntimeSettingsResponse,
)
from app.services.audit_service import record_audit_event
from app.services.auth_service import get_current_user
from app.services.comparison_service import compare_documents
from app.services.dashboard_service import get_dashboard_stats, get_executive_analytics
from app.services.report_service import (
    generate_report,
    get_report,
    list_reports,
    render_report_csv,
    render_report_pdf_bytes,
)

router = APIRouter(tags=["Intelligence"])


@router.post("/compare", response_model=CompareDocumentsResponse)
def run_comparison(
    payload: CompareDocumentsRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> CompareDocumentsResponse:
    return compare_documents(
        db,
        user_id=current_user.id,
        document_ids=payload.document_ids,
        focus_topic=payload.focus_topic,
        save_as_report=payload.save_as_report,
    )


@router.post(
    "/reports/generate", response_model=ReportResponse, status_code=status.HTTP_201_CREATED
)
def create_report(
    payload: GenerateReportRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReportResponse:
    report = generate_report(
        db,
        user_id=current_user.id,
        report_type=payload.report_type,
        document_ids=payload.document_ids,
        project_id=payload.project_id,
        title=payload.title,
        custom_focus=payload.custom_focus,
        actor=current_user,
    )
    return ReportResponse.model_validate(report)


@router.get("/reports", response_model=list[ReportResponse])
def get_reports(
    project_id: UUID | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ReportResponse]:
    reports = list_reports(db, user_id=current_user.id, project_id=project_id)
    return [ReportResponse.model_validate(r) for r in reports]


@router.get("/reports/{report_id}", response_model=ReportResponse)
def read_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ReportResponse:
    report = get_report(db, user_id=current_user.id, report_id=report_id)
    return ReportResponse.model_validate(report)


@router.get("/reports/{report_id}/export")
def export_report(
    report_id: UUID,
    format: str = "markdown",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    report = get_report(db, user_id=current_user.id, report_id=report_id)
    fmt = format.lower()
    record_audit_event(
        db,
        action="report.export",
        resource_type="report",
        resource_id=str(report.id),
        actor_id=current_user.id,
        actor_email=current_user.email,
        actor_role=current_user.role,
        details={"format": fmt},
        commit=True,
    )
    if fmt == "json":
        return Response(
            content=ReportResponse.model_validate(report).model_dump_json(indent=2),
            media_type="application/json",
            headers={"Content-Disposition": f'attachment; filename="report_{report.id}.json"'},
        )
    if fmt == "csv":
        return Response(
            content=render_report_csv(report),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": f'attachment; filename="report_{report.id}.csv"'},
        )
    if fmt == "pdf":
        return Response(
            content=render_report_pdf_bytes(report),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="report_{report.id}.pdf"'},
        )
    return Response(
        content=report.content_markdown,
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="report_{report.id}.md"'},
    )


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardStatsResponse:
    return get_dashboard_stats(db, user_id=current_user.id)


@router.get("/analytics/overview", response_model=ExecutiveAnalyticsResponse)
def executive_analytics(
    days: int = Query(default=14, ge=1, le=90),
    project_id: UUID | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ExecutiveAnalyticsResponse:
    return get_executive_analytics(db, user_id=current_user.id, days=days, project_id=project_id)


@router.get("/jobs", response_model=list[BackgroundJobResponse])
def list_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BackgroundJobResponse]:
    jobs = (
        db.execute(
            select(BackgroundJob)
            .where(BackgroundJob.owner_id == current_user.id)
            .order_by(BackgroundJob.created_at.desc())
            .limit(30)
        )
        .scalars()
        .all()
    )
    return [BackgroundJobResponse.model_validate(j) for j in jobs]


@router.get("/jobs/{job_id}", response_model=BackgroundJobResponse)
def get_job(
    job_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BackgroundJobResponse:
    job = db.execute(
        select(BackgroundJob).where(
            BackgroundJob.id == job_id, BackgroundJob.owner_id == current_user.id
        )
    ).scalar_one_or_none()
    if job is None:
        raise NotFoundError("Background job not found.")
    return BackgroundJobResponse.model_validate(job)


@router.get("/settings/runtime", response_model=RuntimeSettingsResponse)
def runtime_settings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RuntimeSettingsResponse:
    settings = get_settings()
    llm_model = (
        settings.gemini_model
        if settings.llm_provider == "gemini"
        else settings.openai_model
        if settings.llm_provider == "openai"
        else "deterministic-rag-analyst-v1"
    )
    emb_model = (
        settings.gemini_embedding_model
        if settings.embedding_provider == "gemini"
        else settings.openai_embedding_model
        if settings.embedding_provider == "openai"
        else "deterministic-feature-hash-384"
    )
    dialect = db.bind.dialect.name if db.bind is not None else "unknown"
    return RuntimeSettingsResponse(
        app_name=settings.app_name,
        app_env=settings.app_env,
        llm_provider=settings.llm_provider,
        embedding_provider=settings.embedding_provider,
        llm_model=llm_model,
        embedding_model=emb_model,
        chunk_size_chars=settings.chunk_size_chars,
        chunk_overlap_chars=settings.chunk_overlap_chars,
        retrieval_top_k=settings.retrieval_top_k,
        max_upload_size_mb=settings.max_upload_size_mb,
        max_files_per_upload=settings.max_files_per_upload,
        database_dialect=dialect,
        task_backend=settings.task_backend,
        ocr_available=is_tesseract_available(),
    )
