"""Structured intelligence report generation and multi-format export (MD, JSON, CSV, PDF)."""

import csv
import io
from datetime import UTC, datetime
from uuid import UUID

import pymupdf
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.prompts import build_report_prompts
from app.ai.providers import get_embedding_provider, get_llm_provider
from app.core.config import get_settings
from app.core.exceptions import NotFoundError, ValidationError
from app.models.entities import (
    Document,
    DocumentChunk,
    Project,
    Report,
    ResearchMessage,
    ResearchSession,
    RiskItem,
    SecurityTestRun,
    User,
)
from app.rag.pipeline import build_citations_from_chunks
from app.rag.vector_store import RetrievedChunk, search_similar_chunks
from app.services.audit_service import record_audit_event

REPORT_LABELS = {
    "executive_summary": "Executive Summary",
    "detailed_research": "Detailed Research Summary",
    "key_findings": "Important Findings Report",
    "key_extraction": "Key Information Extraction",
    "risk_inconsistency": "Risk & Inconsistency Report",
    "qa_report": "Question & Answer Brief",
    "project_intelligence": "Project Intelligence Report",
    "document_processing": "Document Processing Report",
    "security_audit": "Security Audit Report",
    "risk_assessment": "Risk Assessment Report",
    "ai_activity": "AI Activity Report",
}

REPORT_QUERIES = {
    "executive_summary": "main objectives conclusions summary outcomes scope",
    "detailed_research": "methodology findings analysis evidence technical details",
    "key_findings": "key findings results metrics discoveries recommendations",
    "key_extraction": "dates organizations metrics entities deadlines obligations requirements",
    "risk_inconsistency": "risk warning limitation failure discrepancy compliance gap",
    "qa_report": "key questions answers definitions procedures responsibilities",
    "project_intelligence": "schedule progress quality safety contractor cost risks",
    "risk_assessment": "critical high risk defect delay safety hazard mitigation",
}


def _generate_system_report(
    db: Session,
    *,
    user: User,
    report_type: str,
    project_id: UUID | None,
    title: str | None,
) -> Report:
    """Build deterministic data-backed reports for system/security/processing/AI activity."""
    now_str = datetime.now(UTC).strftime("%Y-%m-%d %H:%M UTC")
    label = REPORT_LABELS.get(report_type, report_type)
    lines = [
        f"# DocuMind AI — {label}",
        f"**Generated**: {now_str} | **Requested by**: {user.email}",
        "",
    ]
    structured: dict[str, object] = {"report_label": label, "generated_at": now_str}

    if report_type == "document_processing":
        stmt = select(Document).where(Document.owner_id == user.id)
        if project_id:
            stmt = stmt.where(Document.project_id == project_id)
        docs = list(db.execute(stmt.order_by(Document.created_at.desc())).scalars().all())
        lines.append("## Document Processing Summary")
        lines.append(f"- Total Documents: **{len(docs)}**")
        lines.append(f"- Processed: **{sum(1 for d in docs if d.status == 'completed')}**")
        lines.append(f"- Failed: **{sum(1 for d in docs if d.status == 'failed')}**")
        lines.append("")
        for d in docs[:30]:
            lines.append(
                f"- `{d.original_filename}` ({d.file_format.upper()}) — **{d.status}** · "
                f"{d.page_count} page(s) · {d.file_size_bytes} bytes"
            )
        structured["rows"] = [
            {
                "filename": d.original_filename,
                "format": d.file_format,
                "status": d.status,
                "pages": d.page_count,
                "size_bytes": d.file_size_bytes,
            }
            for d in docs
        ]

    elif report_type == "security_audit":
        run = (
            db.execute(select(SecurityTestRun).order_by(SecurityTestRun.created_at.desc()).limit(1))
            .scalars()
            .first()
        )
        lines.append("## Security Verification Summary")
        if not run:
            lines.append("Insufficient evidence: no live security verification runs executed yet.")
            structured["rows"] = []
        else:
            lines.append(
                f"- Latest Run: {run.created_at.isoformat()} | Score: **{run.security_score}%** "
                f"({run.passed_tests} passed / {run.failed_tests} failed / "
                f"{run.needs_review_count} needs review)"
            )
            lines.append(f"- Methodology: {run.methodology_note}")
            lines.append("")
            for res in run.results:
                lines.append(
                    f"- **[{res.test_code}] {res.test_name}** ({res.category}, "
                    f"{res.severity}): **{res.status.upper()}** — {res.actual_result}"
                )
            structured["rows"] = [
                {
                    "test_code": r.test_code,
                    "category": r.category,
                    "severity": r.severity,
                    "status": r.status,
                    "actual_result": r.actual_result,
                }
                for r in run.results
            ]

    elif report_type == "ai_activity":
        sessions = list(
            db.execute(
                select(ResearchSession)
                .where(ResearchSession.owner_id == user.id)
                .order_by(ResearchSession.updated_at.desc())
            )
            .scalars()
            .all()
        )
        s_ids = [s.id for s in sessions]
        msgs = (
            list(
                db.execute(select(ResearchMessage).where(ResearchMessage.session_id.in_(s_ids)))
                .scalars()
                .all()
            )
            if s_ids
            else []
        )
        lines.append("## AI Assistant Activity Summary")
        lines.append(f"- Research Sessions: **{len(sessions)}**")
        lines.append(f"- User Queries: **{sum(1 for m in msgs if m.role == 'user')}**")
        lines.append(f"- Grounded Responses: **{sum(1 for m in msgs if m.role == 'assistant')}**")
        structured["rows"] = [
            {
                "session": s.title,
                "updated_at": s.updated_at.isoformat(),
                "messages": len(s.messages),
            }
            for s in sessions
        ]

    elif report_type == "risk_assessment":
        risk_stmt = select(RiskItem).where(RiskItem.owner_id == user.id)
        if project_id:
            risk_stmt = risk_stmt.where(RiskItem.project_id == project_id)
        risks = list(db.execute(risk_stmt.order_by(RiskItem.created_at.desc())).scalars().all())
        lines.append("## Risk Assessment Summary")
        lines.append(f"- Total Flagged Risks: **{len(risks)}**")
        lines.append(f"- Open: **{sum(1 for r in risks if r.status == 'open')}**")
        lines.append(f"- Resolved: **{sum(1 for r in risks if r.status == 'resolved')}**")
        lines.append("")
        for r in risks[:40]:
            lines.append(
                f"- **[{r.severity.upper()} | {r.status}]** ({r.category}) {r.title} "
                f"(p. {r.source_page or '?'})"
            )
        structured["rows"] = [
            {
                "title": r.title,
                "category": r.category,
                "severity": r.severity,
                "status": r.status,
                "page": r.source_page,
            }
            for r in risks
        ]

    lines.append("")
    lines.append("## Methodology & Limitations")
    lines.append(
        "Generated directly from DocuMind AI live database records. Unexecuted checks or "
        "unprocessed documents are never included as verified facts."
    )

    resolved_title = (title or f"{label} — {datetime.now(UTC).date().isoformat()}")[:255]
    report = Report(
        owner_id=user.id,
        project_id=project_id,
        report_type=report_type,
        title=resolved_title,
        source_document_ids=[],
        content_markdown="\n".join(lines),
        structured_data_json=structured,
        status="completed",
    )
    db.add(report)
    record_audit_event(
        db,
        action="report.generate",
        resource_type="report",
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        details={"report_type": report_type},
    )
    db.commit()
    db.refresh(report)
    return report


def generate_report(
    db: Session,
    *,
    user_id: UUID,
    report_type: str,
    document_ids: list[UUID],
    project_id: UUID | None = None,
    title: str | None = None,
    custom_focus: str | None = None,
    actor: User | None = None,
) -> Report:
    if (
        report_type in {"document_processing", "security_audit", "ai_activity", "risk_assessment"}
        and not document_ids
    ):
        owner = actor or db.get(User, user_id)
        if owner is None:
            raise ValidationError("User not found.")
        return _generate_system_report(
            db, user=owner, report_type=report_type, project_id=project_id, title=title
        )

    settings = get_settings()
    unique_ids = list(dict.fromkeys(document_ids))
    if not unique_ids and project_id is not None:
        unique_ids = list(
            db.execute(
                select(Document.id).where(
                    Document.owner_id == user_id,
                    Document.project_id == project_id,
                    Document.status == "completed",
                )
            )
            .scalars()
            .all()
        )

    if not unique_ids:
        raise ValidationError("Select at least one processed document (or project with documents).")

    docs = list(
        db.execute(
            select(Document).where(Document.owner_id == user_id, Document.id.in_(unique_ids))
        )
        .scalars()
        .all()
    )
    if len(docs) != len(unique_ids):
        raise ValidationError("One or more selected documents were not found.")
    incomplete = [d.original_filename for d in docs if d.status != "completed"]
    if incomplete:
        raise ValidationError(
            f"All documents must finish processing first. Not ready: {', '.join(incomplete)}"
        )

    query = custom_focus.strip() if custom_focus else REPORT_QUERIES.get(report_type, "summary")
    embedder = get_embedding_provider(settings)
    q_vec = embedder.embed_query(query)
    retrieved = search_similar_chunks(
        db,
        owner_id=user_id,
        query_embedding=q_vec,
        document_ids=unique_ids,
        top_k=8,
        min_similarity=0.05,
    )

    if not retrieved:
        rows = db.execute(
            select(DocumentChunk, Document.original_filename)
            .join(Document, Document.id == DocumentChunk.document_id)
            .where(DocumentChunk.document_id.in_(unique_ids), DocumentChunk.owner_id == user_id)
            .order_by(DocumentChunk.chunk_index.asc())
            .limit(8)
        ).all()
        retrieved = [
            RetrievedChunk(
                chunk_id=c.id,
                document_id=c.document_id,
                document_name=name,
                page_number=c.page_number,
                chunk_index=c.chunk_index,
                content=c.content,
                similarity=1.0,
            )
            for c, name in rows
        ]

    if not retrieved:
        raise ValidationError("No indexed text passages found in the selected documents.")

    prompt_passages, citations = build_citations_from_chunks(retrieved)
    doc_names = [d.original_filename for d in docs]
    label = REPORT_LABELS.get(report_type, report_type)

    sys_prompt, usr_prompt = build_report_prompts(
        report_type=label,
        document_names=doc_names,
        passages=prompt_passages,
        custom_focus=custom_focus,
    )
    llm_result = get_llm_provider(settings).generate(sys_prompt, usr_prompt, max_tokens=2000)

    project_label = ""
    if project_id:
        proj = db.get(Project, project_id)
        if proj:
            project_label = f" ({proj.name})"

    resolved_title = (title or f"{label}{project_label} — {', '.join(doc_names)}")[:255]
    report = Report(
        owner_id=user_id,
        project_id=project_id,
        report_type=report_type,
        title=resolved_title,
        source_document_ids=[str(d.id) for d in docs],
        content_markdown=llm_result.text,
        structured_data_json={
            "report_label": label,
            "source_documents": doc_names,
            "citations": [c.model_dump(mode="json") for c in citations],
            "llm_provider": llm_result.provider,
            "llm_model": llm_result.model,
        },
        status="completed",
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


def list_reports(db: Session, *, user_id: UUID, project_id: UUID | None = None) -> list[Report]:
    stmt = select(Report).where(Report.owner_id == user_id)
    if project_id is not None:
        stmt = stmt.where(Report.project_id == project_id)
    return list(db.execute(stmt.order_by(Report.created_at.desc())).scalars().all())


def get_report(db: Session, *, user_id: UUID, report_id: UUID) -> Report:
    report = db.execute(
        select(Report).where(Report.id == report_id, Report.owner_id == user_id)
    ).scalar_one_or_none()
    if report is None:
        raise NotFoundError("Report not found.")
    return report


def render_report_csv(report: Report) -> str:
    """Export structured report rows or citations cleanly as CSV."""
    output = io.StringIO()
    writer = csv.writer(output)
    data = report.structured_data_json or {}
    rows = data.get("rows")
    if isinstance(rows, list) and rows and isinstance(rows[0], dict):
        headers = list(rows[0].keys())
        writer.writerow(headers)
        for row in rows:
            writer.writerow([row.get(h, "") for h in headers])
        return output.getvalue()

    citations = data.get("citations")
    if isinstance(citations, list) and citations and isinstance(citations[0], dict):
        headers = ["passage_id", "document_name", "page_number", "retrieval_similarity", "excerpt"]
        writer.writerow(headers)
        for cit in citations:
            writer.writerow([cit.get(h, "") for h in headers])
        return output.getvalue()

    writer.writerow(["title", "report_type", "created_at", "content_markdown"])
    writer.writerow(
        [report.title, report.report_type, report.created_at.isoformat(), report.content_markdown]
    )
    return output.getvalue()


def render_report_pdf_bytes(report: Report) -> bytes:
    """Render report branding, metadata, and Markdown text into a downloadable PDF."""
    doc = pymupdf.open()
    page = doc.new_page()
    y = 54
    line_height = 14

    def _write_line(text_val: str, *, fontsize: int = 10, bold: bool = False) -> None:
        nonlocal page, y
        if y > 745:
            page = doc.new_page()
            y = 54
        fontname = "helv" if not bold else "hebo"
        page.insert_text((50, y), text_val, fontsize=fontsize, fontname=fontname)
        y += line_height + (4 if fontsize > 11 else 0)

    _write_line("DocuMind AI — Enterprise Intelligence Report", fontsize=14, bold=True)
    _write_line(f"Title: {report.title}", fontsize=11, bold=True)
    _write_line(
        f"Type: {report.report_type} | Created: {report.created_at.isoformat()}", fontsize=9
    )
    y += 8

    for raw_line in report.content_markdown.splitlines():
        clean_line = raw_line.replace("**", "").strip()
        if not clean_line:
            y += 6
            continue
        while len(clean_line) > 92:
            _write_line(clean_line[:92])
            clean_line = clean_line[92:]
        _write_line(clean_line)

    pdf_bytes = bytes(doc.tobytes())
    doc.close()
    return pdf_bytes
