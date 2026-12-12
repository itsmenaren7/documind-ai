"""Grounded multi-document comparison service."""

import re
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.ai.prompts import build_comparison_prompts
from app.ai.providers import get_embedding_provider, get_llm_provider
from app.core.config import get_settings
from app.core.exceptions import ValidationError
from app.models.entities import Document, DocumentChunk, Report
from app.rag.pipeline import build_citations_from_chunks
from app.rag.vector_store import RetrievedChunk, search_similar_chunks
from app.schemas.reports import CompareDocumentsResponse, ComparisonFinding

WORD_RE = re.compile(r"[a-z]{4,}")
STOP_WORDS = {
    "this",
    "that",
    "with",
    "from",
    "have",
    "will",
    "been",
    "were",
    "they",
    "their",
    "there",
    "which",
    "about",
    "into",
    "more",
    "than",
    "when",
    "what",
    "where",
    "document",
}


def _collect_doc_passages(
    db: Session,
    *,
    user_id: UUID,
    docs: list[Document],
    focus_topic: str | None,
) -> dict[UUID, list[RetrievedChunk]]:
    settings = get_settings()
    per_doc: dict[UUID, list[RetrievedChunk]] = {}

    if focus_topic:
        embedder = get_embedding_provider(settings)
        q_vec = embedder.embed_query(focus_topic)
        for doc in docs:
            hits = search_similar_chunks(
                db,
                owner_id=user_id,
                query_embedding=q_vec,
                document_ids=[doc.id],
                top_k=3,
                min_similarity=0.05,
            )
            per_doc[doc.id] = hits
    else:
        for doc in docs:
            chunks = (
                db.execute(
                    select(DocumentChunk)
                    .where(DocumentChunk.document_id == doc.id, DocumentChunk.owner_id == user_id)
                    .order_by(DocumentChunk.chunk_index.asc())
                    .limit(3)
                )
                .scalars()
                .all()
            )
            per_doc[doc.id] = [
                RetrievedChunk(
                    chunk_id=c.id,
                    document_id=doc.id,
                    document_name=doc.original_filename,
                    page_number=c.page_number,
                    chunk_index=c.chunk_index,
                    content=c.content,
                    similarity=1.0,
                )
                for c in chunks
            ]
    return per_doc


def compare_documents(
    db: Session,
    *,
    user_id: UUID,
    document_ids: list[UUID],
    focus_topic: str | None = None,
    save_as_report: bool = True,
) -> CompareDocumentsResponse:
    """Compare 2+ processed documents for similarities, differences, conflicts, and gaps."""
    unique_ids = list(dict.fromkeys(document_ids))
    if len(unique_ids) < 2:
        raise ValidationError("Select at least two distinct documents to compare.")

    docs = list(
        db.execute(
            select(Document).where(
                Document.owner_id == user_id,
                Document.id.in_(unique_ids),
            )
        )
        .scalars()
        .all()
    )
    if len(docs) != len(unique_ids):
        raise ValidationError("One or more selected documents could not be found.")
    incomplete = [d.original_filename for d in docs if d.status != "completed"]
    if incomplete:
        raise ValidationError(
            "All documents must finish processing before comparison. "
            f"Pending/failed: {', '.join(incomplete)}"
        )

    per_doc_chunks = _collect_doc_passages(db, user_id=user_id, docs=docs, focus_topic=focus_topic)
    flat_chunks = [chunk for doc in docs for chunk in per_doc_chunks.get(doc.id, [])]
    if not flat_chunks:
        raise ValidationError("Selected documents contain no indexed passages to compare.")

    prompt_passages, citations = build_citations_from_chunks(flat_chunks)
    doc_names = [d.original_filename for d in docs]

    # Build grounded structural findings per document pair
    doc_terms: dict[str, set[str]] = {}
    doc_citations: dict[str, list] = {}
    for doc in docs:
        doc_hits = [c for c in citations if c.document_id == doc.id]
        doc_citations[doc.original_filename] = doc_hits
        combined_text = " ".join(ch.content for ch in per_doc_chunks.get(doc.id, []))
        terms = {w for w in WORD_RE.findall(combined_text.lower()) if w not in STOP_WORDS}
        doc_terms[doc.original_filename] = terms

    shared_terms = sorted(set.intersection(*(doc_terms[name] for name in doc_names)))[:10]
    similarities: list[ComparisonFinding] = []
    if shared_terms:
        similarities.append(
            ComparisonFinding(
                category="similarity",
                title="Shared concepts and terminology",
                description=(
                    f"All compared documents reference common terms: {', '.join(shared_terms)}."
                ),
                supporting_citations=[c for name in doc_names for c in doc_citations[name][:1]],
            )
        )

    differences: list[ComparisonFinding] = []
    missing_info: list[ComparisonFinding] = []
    conflicts: list[ComparisonFinding] = []

    for name in doc_names:
        others_union = set().union(*(doc_terms[o] for o in doc_names if o != name))
        unique_terms = sorted(doc_terms[name] - others_union)[:8]
        if unique_terms:
            differences.append(
                ComparisonFinding(
                    category="difference",
                    title=f"Unique coverage in {name}",
                    description=f"{name} uniquely discusses: {', '.join(unique_terms)}.",
                    supporting_citations=doc_citations[name][:1],
                )
            )
        if not per_doc_chunks.get(next(d.id for d in docs if d.original_filename == name)):
            missing_info.append(
                ComparisonFinding(
                    category="missing_information",
                    title=f"No matching passages in {name}",
                    description=(
                        f"No relevant passages were retrieved from {name} for the requested focus."
                    ),
                    supporting_citations=[],
                )
            )

    # Detect numeric value divergence on shared lines/topics as potential conflict signal
    numbers_by_doc: dict[str, set[str]] = {}
    for doc in docs:
        txt = " ".join(ch.content for ch in per_doc_chunks.get(doc.id, []))
        numbers_by_doc[doc.original_filename] = set(re.findall(r"\b\d+(?:\.\d+)?%?", txt))
    if len(doc_names) >= 2:
        n1, n2 = numbers_by_doc[doc_names[0]], numbers_by_doc[doc_names[1]]
        if n1 and n2 and n1 != n2 and shared_terms:
            conflicts.append(
                ComparisonFinding(
                    category="conflict",
                    title="Potential metric or numeric discrepancy",
                    description=(
                        f"While covering shared topics ({', '.join(shared_terms[:4])}), "
                        f"{doc_names[0]} reports values {sorted(n1)[:4]} whereas "
                        f"{doc_names[1]} reports {sorted(n2)[:4]}. Verify context in cited pages."
                    ),
                    supporting_citations=(
                        doc_citations[doc_names[0]][:1] + doc_citations[doc_names[1]][:1]
                    ),
                )
            )

    sys_prompt, usr_prompt = build_comparison_prompts(
        document_names=doc_names,
        passages=prompt_passages,
        focus_topic=focus_topic,
    )
    llm_result = get_llm_provider(get_settings()).generate(sys_prompt, usr_prompt)

    report_id: UUID | None = None
    if save_as_report:
        report = Report(
            owner_id=user_id,
            report_type="comparison",
            title=f"Comparison: {' vs '.join(doc_names)[:200]}",
            source_document_ids=[str(d.id) for d in docs],
            content_markdown=llm_result.text,
            structured_data_json={
                "similarities": [s.model_dump(mode="json") for s in similarities],
                "differences": [d.model_dump(mode="json") for d in differences],
                "conflicts": [c.model_dump(mode="json") for c in conflicts],
                "missing_information": [m.model_dump(mode="json") for m in missing_info],
                "citations": [c.model_dump(mode="json") for c in citations],
            },
            status="completed",
        )
        db.add(report)
        db.commit()
        db.refresh(report)
        report_id = report.id

    return CompareDocumentsResponse(
        report_id=report_id,
        documents_compared=doc_names,
        summary=f"Compared {len(docs)} documents across {len(flat_chunks)} retrieved passages.",
        similarities=similarities,
        differences=differences,
        conflicts=conflicts,
        missing_information=missing_info,
        markdown_report=llm_result.text,
    )
