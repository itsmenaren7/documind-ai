"""Dashboard analytics, time-series metrics, and background job status aggregation."""

from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.entities import (
    BackgroundJob,
    Document,
    DocumentChunk,
    Project,
    Report,
    ResearchMessage,
    ResearchSession,
    RiskItem,
)
from app.schemas.documents import BackgroundJobResponse
from app.schemas.enterprise import (
    DailyMetricPoint,
    ExecutiveAnalyticsResponse,
    FormatDistributionPoint,
    ProjectPerformancePoint,
    RiskAnalyticsPoint,
)
from app.schemas.reports import DashboardStatsResponse
from app.schemas.research import ResearchSessionResponse
from app.services.document_service import serialize_document


def get_dashboard_stats(db: Session, *, user_id: UUID) -> DashboardStatsResponse:
    docs = (
        db.execute(
            select(Document)
            .where(Document.owner_id == user_id)
            .order_by(Document.created_at.desc())
        )
        .scalars()
        .all()
    )
    total_documents = len(docs)
    processed_documents = sum(1 for d in docs if d.status == "completed")
    processing_documents = sum(1 for d in docs if d.status in {"pending", "processing"})
    failed_documents = sum(1 for d in docs if d.status == "failed")
    total_storage_bytes = sum(d.file_size_bytes for d in docs)

    total_chunks = int(
        db.execute(
            select(func.count(DocumentChunk.id)).where(DocumentChunk.owner_id == user_id)
        ).scalar_one()
        or 0
    )
    total_reports = int(
        db.execute(select(func.count(Report.id)).where(Report.owner_id == user_id)).scalar_one()
        or 0
    )
    sessions = (
        db.execute(
            select(ResearchSession)
            .where(ResearchSession.owner_id == user_id)
            .order_by(ResearchSession.updated_at.desc())
        )
        .scalars()
        .all()
    )
    recent_jobs = (
        db.execute(
            select(BackgroundJob)
            .where(BackgroundJob.owner_id == user_id)
            .order_by(BackgroundJob.created_at.desc())
            .limit(8)
        )
        .scalars()
        .all()
    )

    return DashboardStatsResponse(
        total_documents=total_documents,
        processed_documents=processed_documents,
        processing_documents=processing_documents,
        failed_documents=failed_documents,
        total_chunks=total_chunks,
        total_storage_bytes=total_storage_bytes,
        total_reports=total_reports,
        total_research_sessions=len(sessions),
        recent_documents=[serialize_document(d) for d in docs[:5]],
        recent_jobs=[BackgroundJobResponse.model_validate(j) for j in recent_jobs],
        recent_sessions=[
            ResearchSessionResponse(
                id=s.id,
                title=s.title,
                selected_document_ids=s.selected_document_ids or [],
                created_at=s.created_at,
                updated_at=s.updated_at,
                messages=[],
            )
            for s in sessions[:5]
        ],
    )


def get_executive_analytics(
    db: Session,
    *,
    user_id: UUID,
    days: int = 14,
    project_id: UUID | None = None,
) -> ExecutiveAnalyticsResponse:
    """Compute genuine database-backed KPIs and time-series charts without fabricated deltas."""
    now = datetime.now(UTC)
    window_days = max(1, min(days, 90))
    start_date = (now - timedelta(days=window_days - 1)).date()

    doc_stmt = select(Document).where(Document.owner_id == user_id)
    if project_id is not None:
        doc_stmt = doc_stmt.where(Document.project_id == project_id)
    docs = list(db.execute(doc_stmt).scalars().all())

    projects = list(db.execute(select(Project).where(Project.owner_id == user_id)).scalars().all())

    sess_stmt = select(ResearchSession.id).where(ResearchSession.owner_id == user_id)
    if project_id is not None:
        sess_stmt = sess_stmt.where(ResearchSession.project_id == project_id)
    session_ids = list(db.execute(sess_stmt).scalars().all())

    messages: list[ResearchMessage] = []
    if session_ids:
        messages = list(
            db.execute(select(ResearchMessage).where(ResearchMessage.session_id.in_(session_ids)))
            .scalars()
            .all()
        )

    risk_stmt = select(RiskItem).where(RiskItem.owner_id == user_id)
    if project_id is not None:
        risk_stmt = risk_stmt.where(RiskItem.project_id == project_id)
    risks = list(db.execute(risk_stmt).scalars().all())

    total_docs = len(docs)
    processed_docs = sum(1 for d in docs if d.status == "completed")
    failed_docs = sum(1 for d in docs if d.status == "failed")
    finished = processed_docs + failed_docs
    success_rate = round((processed_docs / finished) * 100.0, 1) if finished > 0 else None

    ai_queries = sum(1 for m in messages if m.role == "user")
    outstanding_risks = sum(1 for r in risks if r.status == "open")
    resolved_risks = sum(1 for r in risks if r.status == "resolved")

    # Daily timeline initialized with actual zeros across selected date range
    daily_map: dict[str, DailyMetricPoint] = {}
    for offset in range(window_days):
        day_str = (start_date + timedelta(days=offset)).isoformat()
        daily_map[day_str] = DailyMetricPoint(date=day_str)

    distinct_dates: set[str] = set()
    for d in docs:
        d_str = d.created_at.date().isoformat()
        distinct_dates.add(d_str)
        if d_str in daily_map:
            daily_map[d_str].uploads += 1
            if d.status == "completed":
                daily_map[d_str].processed += 1
            elif d.status == "failed":
                daily_map[d_str].failed += 1

    for m in messages:
        m_str = m.created_at.date().isoformat()
        distinct_dates.add(m_str)
        if m_str in daily_map:
            if m.role == "user":
                daily_map[m_str].queries += 1
            else:
                daily_map[m_str].responses += 1

    # Format distribution
    fmt_counts: dict[str, int] = {}
    for d in docs:
        fmt = (d.file_format or "pdf").upper()
        fmt_counts[fmt] = fmt_counts.get(fmt, 0) + 1
    format_distribution = [
        FormatDistributionPoint(
            format=fmt,
            count=cnt,
            percentage=round((cnt / total_docs) * 100.0, 1) if total_docs > 0 else 0.0,
        )
        for fmt, cnt in sorted(fmt_counts.items())
    ]

    # Project performance
    all_user_docs = (
        docs
        if project_id is None
        else list(db.execute(select(Document).where(Document.owner_id == user_id)).scalars().all())
    )
    all_user_risks = (
        risks
        if project_id is None
        else list(db.execute(select(RiskItem).where(RiskItem.owner_id == user_id)).scalars().all())
    )
    project_performance: list[ProjectPerformancePoint] = []
    for p in projects:
        p_docs = [d for d in all_user_docs if d.project_id == p.id]
        p_open_risks = sum(1 for r in all_user_risks if r.project_id == p.id and r.status == "open")
        project_performance.append(
            ProjectPerformancePoint(
                project_id=str(p.id),
                project_name=p.name,
                documents=len(p_docs),
                processed=sum(1 for d in p_docs if d.status == "completed"),
                open_risks=p_open_risks,
            )
        )

    # Risk breakdown by severity
    risk_breakdown = [
        RiskAnalyticsPoint(
            severity=sev,
            open_count=sum(1 for r in risks if r.severity == sev and r.status == "open"),
            resolved_count=sum(1 for r in risks if r.severity == sev and r.status == "resolved"),
        )
        for sev in ("critical", "high", "medium", "low")
    ]

    return ExecutiveAnalyticsResponse(
        has_historical_data=len(distinct_dates) > 1,
        total_documents=total_docs,
        processed_documents=processed_docs,
        total_projects=len(projects),
        ai_queries=ai_queries,
        processing_success_rate=success_rate,
        outstanding_risks=outstanding_risks,
        resolved_risks=resolved_risks,
        last_synchronized_at=now,
        daily_processing=list(daily_map.values()),
        format_distribution=format_distribution,
        project_performance=project_performance,
        risk_breakdown=risk_breakdown,
    )
