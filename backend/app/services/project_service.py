"""Project workspace management, risk tracking, and construction/project analytics service."""

import re
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import NotFoundError, ValidationError
from app.models.entities import Document, DocumentChunk, Project, RiskItem, User
from app.rag.pipeline import answer_research_question
from app.schemas.enterprise import (
    ProjectAnalyticsResponse,
    ProjectResponse,
    RiskItemResponse,
)
from app.services.audit_service import record_audit_event


def _serialize_project(
    db: Session,
    project: Project,
    doc_count: int | None = None,
    risk_count: int | None = None,
) -> ProjectResponse:
    if doc_count is None:
        doc_count = int(
            db.execute(
                select(func.count(Document.id)).where(Document.project_id == project.id)
            ).scalar_one()
            or 0
        )
    if risk_count is None:
        risk_count = int(
            db.execute(
                select(func.count(RiskItem.id)).where(
                    RiskItem.project_id == project.id, RiskItem.status == "open"
                )
            ).scalar_one()
            or 0
        )
    return ProjectResponse(
        id=project.id,
        name=project.name,
        code=project.code,
        sector=project.sector,
        location=project.location,
        status=project.status,
        description=project.description,
        document_count=doc_count,
        open_risk_count=risk_count,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def create_project(
    db: Session,
    *,
    user: User,
    name: str,
    code: str,
    sector: str,
    location: str,
    description: str,
) -> ProjectResponse:
    project = Project(
        owner_id=user.id,
        name=name.strip(),
        code=code.strip().upper(),
        sector=sector.strip(),
        location=location.strip(),
        description=description.strip(),
        status="active",
    )
    db.add(project)
    db.flush()
    record_audit_event(
        db,
        action="project.create",
        resource_type="project",
        resource_id=str(project.id),
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        details={"name": project.name, "code": project.code},
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(db, project, 0, 0)


def list_projects(db: Session, *, user_id: UUID) -> list[ProjectResponse]:
    projects = list(
        db.execute(
            select(Project).where(Project.owner_id == user_id).order_by(Project.created_at.desc())
        )
        .scalars()
        .all()
    )
    if not projects:
        return []
    doc_counts = {
        pid: int(cnt)
        for pid, cnt in db.execute(
            select(Document.project_id, func.count(Document.id))
            .where(Document.owner_id == user_id, Document.project_id.is_not(None))
            .group_by(Document.project_id)
        ).all()
    }
    risk_counts = {
        pid: int(cnt)
        for pid, cnt in db.execute(
            select(RiskItem.project_id, func.count(RiskItem.id))
            .where(
                RiskItem.owner_id == user_id,
                RiskItem.project_id.is_not(None),
                RiskItem.status == "open",
            )
            .group_by(RiskItem.project_id)
        ).all()
    }
    return [
        _serialize_project(db, p, doc_counts.get(p.id, 0), risk_counts.get(p.id, 0))
        for p in projects
    ]


def get_project(db: Session, *, user_id: UUID, project_id: UUID) -> Project:
    project = db.execute(
        select(Project).where(Project.id == project_id, Project.owner_id == user_id)
    ).scalar_one_or_none()
    if project is None:
        raise NotFoundError("Project not found.")
    return project


def update_project(
    db: Session,
    *,
    user: User,
    project_id: UUID,
    name: str | None = None,
    status: str | None = None,
    location: str | None = None,
    description: str | None = None,
) -> ProjectResponse:
    project = get_project(db, user_id=user.id, project_id=project_id)
    if name is not None:
        project.name = name.strip()
    if status is not None:
        project.status = status
    if location is not None:
        project.location = location.strip()
    if description is not None:
        project.description = description.strip()
    record_audit_event(
        db,
        action="project.update",
        resource_type="project",
        resource_id=str(project.id),
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
    )
    db.commit()
    db.refresh(project)
    return _serialize_project(db, project)


def list_risks(
    db: Session,
    *,
    user_id: UUID,
    project_id: UUID | None = None,
    status_filter: str | None = None,
) -> list[RiskItemResponse]:
    stmt = (
        select(RiskItem, Document.original_filename)
        .outerjoin(Document, Document.id == RiskItem.document_id)
        .where(RiskItem.owner_id == user_id)
        .order_by(RiskItem.created_at.desc())
    )
    if project_id is not None:
        stmt = stmt.where(RiskItem.project_id == project_id)
    if status_filter in {"open", "resolved"}:
        stmt = stmt.where(RiskItem.status == status_filter)
    rows = db.execute(stmt).all()
    return [
        RiskItemResponse(
            id=r.id,
            project_id=r.project_id,
            document_id=r.document_id,
            document_name=doc_name,
            title=r.title,
            category=r.category,
            severity=r.severity,
            status=r.status,
            source_page=r.source_page,
            evidence_excerpt=r.evidence_excerpt,
            created_at=r.created_at,
            resolved_at=r.resolved_at,
        )
        for r, doc_name in rows
    ]


def update_risk_status(
    db: Session, *, user: User, risk_id: UUID, new_status: str
) -> RiskItemResponse:
    risk = db.execute(
        select(RiskItem).where(RiskItem.id == risk_id, RiskItem.owner_id == user.id)
    ).scalar_one_or_none()
    if risk is None:
        raise NotFoundError("Risk item not found.")
    if new_status not in {"open", "resolved"}:
        raise ValidationError("Risk status must be 'open' or 'resolved'.")
    risk.status = new_status
    risk.resolved_at = datetime.now(UTC) if new_status == "resolved" else None
    record_audit_event(
        db,
        action="risk.status_updated",
        resource_type="risk",
        resource_id=str(risk.id),
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        details={"status": new_status},
    )
    db.commit()
    db.refresh(risk)
    doc = db.get(Document, risk.document_id) if risk.document_id else None
    return RiskItemResponse(
        id=risk.id,
        project_id=risk.project_id,
        document_id=risk.document_id,
        document_name=doc.original_filename if doc else None,
        title=risk.title,
        category=risk.category,
        severity=risk.severity,
        status=risk.status,
        source_page=risk.source_page,
        evidence_excerpt=risk.evidence_excerpt,
        created_at=risk.created_at,
        resolved_at=risk.resolved_at,
    )


def _extract_construction_signals(
    db: Session, *, user_id: UUID, doc_ids: list[UUID]
) -> dict[str, list[dict[str, object]]]:
    """Scan verified chunks for construction-specific records grounded in uploaded docs."""
    signals: dict[str, list[dict[str, object]]] = {
        "progress_and_delays": [],
        "quality_inspections": [],
        "safety_observations": [],
        "contractor_records": [],
    }
    if not doc_ids:
        return signals

    rows = db.execute(
        select(DocumentChunk, Document.original_filename)
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(DocumentChunk.owner_id == user_id, DocumentChunk.document_id.in_(doc_ids))
        .order_by(DocumentChunk.created_at.desc())
        .limit(80)
    ).all()

    patterns = {
        "progress_and_delays": re.compile(
            r"\b(progress|schedule|lagging|delay|milestone|installation|completion|days)\b", re.I
        ),
        "quality_inspections": re.compile(
            r"\b(inspection|quality|strength|mpa|curing|defect|rework|snag|testing)\b", re.I
        ),
        "safety_observations": re.compile(
            r"\b(safety|ppe|hazard|incident|leakage|waterproofing|compliance)\b", re.I
        ),
        "contractor_records": re.compile(
            r"\b(subcontractor|contractor|vendor|labor|procurement|aed|invoice)\b", re.I
        ),
    }

    for chunk, doc_name in rows:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n", chunk.content) if s.strip()]
        for sent in sentences:
            for key, regex in patterns.items():
                if len(signals[key]) < 5 and regex.search(sent):
                    signals[key].append(
                        {
                            "document": doc_name,
                            "page": chunk.page_number,
                            "excerpt": sent[:260],
                        }
                    )
    return signals


def get_project_analytics(
    db: Session, *, user_id: UUID, project_id: UUID, include_ai_summary: bool = False
) -> ProjectAnalyticsResponse:
    project = get_project(db, user_id=user_id, project_id=project_id)
    docs = list(
        db.execute(
            select(Document).where(Document.owner_id == user_id, Document.project_id == project_id)
        )
        .scalars()
        .all()
    )
    doc_ids = [d.id for d in docs]
    processed = sum(1 for d in docs if d.status == "completed")
    failed = sum(1 for d in docs if d.status == "failed")

    total_chunks = 0
    if doc_ids:
        total_chunks = int(
            db.execute(
                select(func.count(DocumentChunk.id)).where(DocumentChunk.document_id.in_(doc_ids))
            ).scalar_one()
            or 0
        )

    fmt_counts: dict[str, int] = {}
    for d in docs:
        fmt = (d.file_format or "pdf").upper()
        fmt_counts[fmt] = fmt_counts.get(fmt, 0) + 1
    format_dist = [{"format": k, "count": v} for k, v in fmt_counts.items()]

    risks = list_risks(db, user_id=user_id, project_id=project_id)
    open_risks = sum(1 for r in risks if r.status == "open")
    resolved_risks = sum(1 for r in risks if r.status == "resolved")

    signals = _extract_construction_signals(db, user_id=user_id, doc_ids=doc_ids)

    ai_summary: str | None = None
    ai_citations: list[dict[str, object]] = []
    if include_ai_summary and processed > 0:
        ans, cits, _ = answer_research_question(
            db,
            owner_id=user_id,
            question="Summarize project progress, delays, quality findings, and risks.",
            project_id=project_id,
            mode="summary",
            top_k=6,
        )
        ai_summary = ans
        ai_citations = [c.model_dump(mode="json") for c in cits]

    return ProjectAnalyticsResponse(
        project=_serialize_project(db, project, len(docs), open_risks),
        document_count=len(docs),
        processed_count=processed,
        failed_count=failed,
        total_chunks=total_chunks,
        format_distribution=format_dist,
        open_risks=open_risks,
        resolved_risks=resolved_risks,
        risks=risks,
        construction_signals=signals,
        ai_summary=ai_summary,
        ai_summary_citations=ai_citations,
    )
