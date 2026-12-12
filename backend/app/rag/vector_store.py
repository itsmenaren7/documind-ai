"""Vector similarity search supporting both PostgreSQL pgvector and SQLite+NumPy fallback."""

from dataclasses import dataclass
from uuid import UUID

import numpy as np
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import Document, DocumentChunk


@dataclass(slots=True)
class RetrievedChunk:
    chunk_id: UUID
    document_id: UUID
    document_name: str
    page_number: int
    chunk_index: int
    content: str
    similarity: float


def search_similar_chunks(
    db: Session,
    *,
    owner_id: UUID,
    query_embedding: list[float],
    document_ids: list[UUID] | None = None,
    top_k: int = 6,
    min_similarity: float = 0.15,
) -> list[RetrievedChunk]:
    """Perform cosine similarity vector search scoped to owner_id and optional document_ids."""
    dialect_name = db.bind.dialect.name if db.bind is not None else "sqlite"

    if dialect_name == "postgresql":
        distance_expr = DocumentChunk.embedding.cosine_distance(query_embedding)
        pg_stmt = (
            select(
                DocumentChunk,
                Document.original_filename,
                (1.0 - distance_expr).label("similarity"),
            )
            .join(Document, Document.id == DocumentChunk.document_id)
            .where(
                DocumentChunk.owner_id == owner_id,
                Document.status == "completed",
                DocumentChunk.embedding.is_not(None),
            )
        )
        if document_ids:
            pg_stmt = pg_stmt.where(DocumentChunk.document_id.in_(document_ids))
        pg_stmt = pg_stmt.order_by(distance_expr.asc()).limit(top_k)

        pg_rows = db.execute(pg_stmt).all()
        results: list[RetrievedChunk] = []
        for row in pg_rows:
            chunk: DocumentChunk = row[0]
            doc_name = str(row[1])
            sim_val = float(row[2] or 0.0)
            similarity = max(0.0, min(1.0, sim_val))
            if similarity >= min_similarity:
                results.append(
                    RetrievedChunk(
                        chunk_id=chunk.id,
                        document_id=chunk.document_id,
                        document_name=str(doc_name),
                        page_number=chunk.page_number,
                        chunk_index=chunk.chunk_index,
                        content=chunk.content,
                        similarity=round(similarity, 4),
                    )
                )
        return results

    # SQLite / generic dialect: exact vectorized cosine similarity via NumPy
    stmt = (
        select(DocumentChunk, Document.original_filename)
        .join(Document, Document.id == DocumentChunk.document_id)
        .where(
            DocumentChunk.owner_id == owner_id,
            Document.status == "completed",
            DocumentChunk.embedding.is_not(None),
        )
    )
    if document_ids:
        stmt = stmt.where(DocumentChunk.document_id.in_(document_ids))

    rows = db.execute(stmt).all()
    if not rows:
        return []

    q_vec = np.array(query_embedding, dtype=np.float32)
    q_norm = float(np.linalg.norm(q_vec))
    if q_norm == 0:
        return []
    q_vec = q_vec / q_norm

    scored: list[RetrievedChunk] = []
    for chunk, doc_name in rows:
        emb = chunk.embedding
        if not emb or len(emb) != len(query_embedding):
            continue
        c_vec = np.array(emb, dtype=np.float32)
        c_norm = float(np.linalg.norm(c_vec))
        if c_norm == 0:
            continue
        sim = float(np.dot(q_vec, c_vec / c_norm))
        sim = max(0.0, min(1.0, sim))
        if sim >= min_similarity:
            scored.append(
                RetrievedChunk(
                    chunk_id=chunk.id,
                    document_id=chunk.document_id,
                    document_name=doc_name,
                    page_number=chunk.page_number,
                    chunk_index=chunk.chunk_index,
                    content=chunk.content,
                    similarity=round(sim, 4),
                )
            )

    scored.sort(key=lambda item: item.similarity, reverse=True)
    return scored[:top_k]
