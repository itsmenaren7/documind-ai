"""Document ingestion, risk extraction, and RAG question-answering orchestration pipeline."""

import logging
import re
import time
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.ai.guardrails import detect_prompt_injection_signals, filter_valid_citations
from app.ai.prompts import PromptPassage, build_rag_prompts
from app.ai.providers import get_embedding_provider, get_llm_provider
from app.core.config import get_settings
from app.core.exceptions import AIProviderError, DocumentProcessingError
from app.document_processing.chunker import TextChunk, chunk_pages
from app.document_processing.extractor import extract_document
from app.models.entities import BackgroundJob, Document, DocumentChunk, RiskItem
from app.rag.vector_store import RetrievedChunk, search_similar_chunks
from app.schemas.research import CitationItem

logger = logging.getLogger(__name__)

RISK_RULES: list[tuple[re.Pattern[str], str, str]] = [
    (
        re.compile(r"\b(critical|leakage|structural failure|collapse|unsafe|hazard)\b", re.I),
        "safety",
        "critical",
    ),
    (
        re.compile(r"\b(failed inspection|defect|non-compliance|rework|rejected)\b", re.I),
        "quality",
        "high",
    ),
    (
        re.compile(r"\b(lagging|delayed|delay|slippage|behind schedule|overdue)\b", re.I),
        "schedule",
        "high",
    ),
    (
        re.compile(r"\b(overtime|overrun|penalty|extra cost|cost impact|budget risk)\b", re.I),
        "cost",
        "medium",
    ),
    (
        re.compile(r"\b(risk|warning|discrepancy|gap|missing|audit finding)\b", re.I),
        "compliance",
        "medium",
    ),
]


def _utcnow() -> datetime:
    return datetime.now(UTC)


def _extract_grounded_risks(doc: Document, chunks: list[TextChunk]) -> list[RiskItem]:
    """Scan extracted document sentences for grounded risk items with exact page references."""
    found: list[RiskItem] = []
    seen_titles: set[str] = set()
    for ch in chunks:
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+|\n", ch.content) if s.strip()]
        for sent in sentences:
            if len(sent) < 18:
                continue
            for pattern, category, severity in RISK_RULES:
                if pattern.search(sent):
                    title = sent[:180].rstrip(".")
                    if title.lower() in seen_titles:
                        break
                    seen_titles.add(title.lower())
                    found.append(
                        RiskItem(
                            owner_id=doc.owner_id,
                            project_id=doc.project_id,
                            document_id=doc.id,
                            title=title,
                            category=category,
                            severity=severity,
                            status="open",
                            source_page=ch.page_number,
                            evidence_excerpt=sent[:600],
                        )
                    )
                    break
            if len(found) >= 12:
                return found
    return found


def ingest_document(db: Session, *, document_id: UUID, job_id: UUID | None = None) -> Document:
    """Run extraction, cleaning, chunking, embedding generation, and vector/risk persistence."""
    settings = get_settings()
    doc = db.get(Document, document_id)
    if doc is None:
        raise DocumentProcessingError(f"Document {document_id} not found.")

    job = db.get(BackgroundJob, job_id) if job_id else None

    try:
        doc.status = "processing"
        doc.error_message = None
        if job:
            job.status = "running"
            job.started_at = _utcnow()
            job.progress_pct = 15
        db.commit()

        extraction = extract_document(Path(doc.storage_path), doc.file_format)
        if job:
            job.progress_pct = 45
            db.commit()

        chunks = chunk_pages(
            extraction.pages,
            chunk_size=settings.chunk_size_chars,
            chunk_overlap=settings.chunk_overlap_chars,
        )
        if not chunks:
            raise DocumentProcessingError("Document produced zero indexable text chunks.")

        embedder = get_embedding_provider(settings)
        embeddings: list[list[float]] = []
        batch_size = 16 if embedder.provider_name != "mock" else 32
        for start in range(0, len(chunks), batch_size):
            if start > 0 and embedder.provider_name != "mock":
                time.sleep(0.5)
            batch_texts = [c.content for c in chunks[start : start + batch_size]]
            embeddings.extend(embedder.embed_texts(batch_texts))

        if job:
            job.progress_pct = 80
            db.commit()

        db.execute(delete(DocumentChunk).where(DocumentChunk.document_id == doc.id))
        db.execute(delete(RiskItem).where(RiskItem.document_id == doc.id))

        chunk_models = [
            DocumentChunk(
                document_id=doc.id,
                owner_id=doc.owner_id,
                chunk_index=c.chunk_index,
                page_number=c.page_number,
                content=c.content,
                token_estimate=c.token_estimate,
                char_start=c.char_start,
                char_end=c.char_end,
                embedding=emb,
                metadata_json={"embedding_model": embedder.model_name},
            )
            for c, emb in zip(chunks, embeddings, strict=True)
        ]
        db.add_all(chunk_models)

        risk_models = _extract_grounded_risks(doc, chunks)
        if risk_models:
            db.add_all(risk_models)

        doc.page_count = extraction.page_count
        doc.is_scanned = extraction.is_scanned
        doc.ocr_applied = extraction.ocr_applied
        doc.status = "completed"
        doc.metadata_json = {
            **extraction.metadata,
            "chunk_count": len(chunk_models),
            "risks_detected": len(risk_models),
            "embedding_provider": embedder.provider_name,
            "embedding_model": embedder.model_name,
        }

        if job:
            job.status = "completed"
            job.progress_pct = 100
            job.completed_at = _utcnow()
            job.result_summary = (
                f"Indexed {len(chunk_models)} chunks across {extraction.page_count} page(s); "
                f"{len(risk_models)} risk item(s) flagged."
            )

        db.commit()
        db.refresh(doc)
        return doc

    except Exception as exc:
        db.rollback()
        safe_msg = (
            str(exc)
            if isinstance(exc, (DocumentProcessingError, AIProviderError))
            else "Document ingestion failed during processing."
        )
        logger.exception("Ingestion failed for document %s: %s", document_id, exc)
        doc_reload = db.get(Document, document_id)
        if doc_reload:
            doc_reload.status = "failed"
            doc_reload.error_message = safe_msg
        if job_id:
            job_reload = db.get(BackgroundJob, job_id)
            if job_reload:
                job_reload.status = "failed"
                job_reload.error_message = safe_msg
                job_reload.completed_at = _utcnow()
        db.commit()
        raise


def build_citations_from_chunks(
    chunks: list[RetrievedChunk],
) -> tuple[list[PromptPassage], list[CitationItem]]:
    """Assign [P1..Pn] passage IDs and construct verified CitationItem objects."""
    prompt_passages: list[PromptPassage] = []
    citations: list[CitationItem] = []
    for idx, ch in enumerate(chunks, start=1):
        pid = f"P{idx}"
        prompt_passages.append(
            PromptPassage(
                passage_id=pid,
                document_name=ch.document_name,
                page_number=ch.page_number,
                content=ch.content,
            )
        )
        citations.append(
            CitationItem(
                passage_id=pid,
                document_id=ch.document_id,
                document_name=ch.document_name,
                page_number=ch.page_number,
                chunk_index=ch.chunk_index,
                excerpt=ch.content[:320] + ("..." if len(ch.content) > 320 else ""),
                retrieval_similarity=ch.similarity,
            )
        )
    return prompt_passages, citations


def answer_research_question(
    db: Session,
    *,
    owner_id: UUID,
    question: str,
    document_ids: list[UUID] | None = None,
    project_id: UUID | None = None,
    history: list[tuple[str, str]] | None = None,
    mode: str = "analyst",
    top_k: int | None = None,
) -> tuple[str, list[CitationItem], dict[str, object]]:
    """Execute full RAG retrieval + grounded LLM synthesis for a user question."""
    settings = get_settings()
    k = top_k or settings.retrieval_top_k

    doc_stmt = select(Document.id).where(
        Document.owner_id == owner_id,
        Document.status == "completed",
    )
    if project_id is not None:
        doc_stmt = doc_stmt.where(Document.project_id == project_id)
    if document_ids:
        doc_stmt = doc_stmt.where(Document.id.in_(document_ids))
    available_docs = list(db.execute(doc_stmt).scalars().all())
    if not available_docs:
        return (
            "No processed documents are available in the selected scope. "
            "Please upload and wait for at least one document to finish processing.",
            [],
            {"retrieved_count": 0, "grounded": False, "reason": "no_completed_documents"},
        )

    embedder = get_embedding_provider(settings)
    query_vec = embedder.embed_query(question)
    retrieved = search_similar_chunks(
        db,
        owner_id=owner_id,
        query_embedding=query_vec,
        document_ids=available_docs,
        top_k=k,
        min_similarity=settings.retrieval_min_similarity,
    )

    if not retrieved:
        return (
            "Information not found in the selected documents. "
            "No document passages met the semantic relevance threshold for your query.",
            [],
            {
                "retrieved_count": 0,
                "grounded": False,
                "embedding_provider": embedder.provider_name,
            },
        )

    prompt_passages, all_citations = build_citations_from_chunks(retrieved)
    injection_warnings = [
        {"passage_id": p.passage_id, "signals": hits}
        for p in prompt_passages
        if (hits := detect_prompt_injection_signals(p.content))
    ]
    if injection_warnings:
        logger.warning(
            "Prompt-injection pattern detected in retrieved document chunks: %s", injection_warnings
        )

    system_prompt, user_prompt = build_rag_prompts(
        question=question,
        passages=prompt_passages,
        history=history,
        mode=mode,
    )

    llm = get_llm_provider(settings)
    llm_result = llm.generate(system_prompt, user_prompt)
    valid_cited_ids = filter_valid_citations(llm_result.text, {c.passage_id for c in all_citations})

    if valid_cited_ids:
        cited_set = set(valid_cited_ids)
        returned_citations = [c for c in all_citations if c.passage_id in cited_set]
    else:
        returned_citations = all_citations

    metadata: dict[str, object] = {
        "retrieved_count": len(retrieved),
        "cited_passage_ids": valid_cited_ids,
        "grounded": True,
        "llm_provider": llm_result.provider,
        "llm_model": llm_result.model,
        "embedding_provider": embedder.provider_name,
        "injection_signals_detected": len(injection_warnings) > 0,
        "similarity_note": (
            "retrieval_similarity reflects vector proximity, not guaranteed factual confidence."
        ),
    }
    return llm_result.text, returned_citations, metadata
