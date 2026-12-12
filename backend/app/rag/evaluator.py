"""RAG retrieval and grounding evaluation metrics."""

import re
from dataclasses import dataclass

import numpy as np

from app.ai.guardrails import filter_valid_citations


@dataclass(slots=True)
class RAGEvalMetrics:
    recall_at_k: float
    citation_precision: float
    grounded_term_coverage: float


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    """Compute cosine similarity between two dense vectors."""
    a = np.array(vec_a, dtype=np.float32)
    b = np.array(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


def evaluate_rag_response(
    *,
    answer_text: str,
    retrieved_passage_ids: list[str],
    retrieved_texts: list[str],
    expected_keywords: list[str],
) -> RAGEvalMetrics:
    """Measure retrieval keyword recall, citation validity precision, and answer grounding."""
    combined_context = " ".join(retrieved_texts).lower()
    if expected_keywords:
        hits = sum(1 for kw in expected_keywords if kw.lower() in combined_context)
        recall = hits / len(expected_keywords)
    else:
        recall = 1.0

    raw_cited = re.findall(r"\[(P\d+)\]", answer_text)
    valid_cited = filter_valid_citations(answer_text, set(retrieved_passage_ids))
    if raw_cited:
        citation_precision = len([c for c in raw_cited if c in set(valid_cited)]) / len(raw_cited)
    else:
        citation_precision = 0.0

    answer_lower = answer_text.lower()
    if expected_keywords:
        ans_hits = sum(1 for kw in expected_keywords if kw.lower() in answer_lower)
        coverage = ans_hits / len(expected_keywords)
    else:
        coverage = 1.0

    return RAGEvalMetrics(
        recall_at_k=round(recall, 4),
        citation_precision=round(citation_precision, 4),
        grounded_term_coverage=round(coverage, 4),
    )
