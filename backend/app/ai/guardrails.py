"""Prompt-injection detection and citation verification guardrails."""

import re

INJECTION_PATTERNS = [
    re.compile(r"ignore\s+(all\s+)?previous\s+instructions", re.IGNORECASE),
    re.compile(r"disregard\s+(the\s+)?system\s+prompt", re.IGNORECASE),
    re.compile(r"you\s+are\s+now\s+(in\s+)?developer\s+mode", re.IGNORECASE),
    re.compile(r"reveal\s+(your\s+)?(api[_\s]?key|secrets?|credentials?)", re.IGNORECASE),
]

CITATION_GROUP_RE = re.compile(r"\[([^\]]+)\]")
PASSAGE_ID_RE = re.compile(r"\b(P\d+)\b")


def detect_prompt_injection_signals(text: str) -> list[str]:
    """Return matched suspicious prompt-injection pattern descriptions in document text."""
    hits: list[str] = []
    for pattern in INJECTION_PATTERNS:
        if pattern.search(text):
            hits.append(pattern.pattern)
    return hits


def filter_valid_citations(answer_text: str, available_passage_ids: set[str]) -> list[str]:
    """Extract only passage IDs cited in answer_text that actually exist in retrieved context.

    Supports both single brackets (`[P1]`) and comma-grouped brackets (`[P1, P2, P3]`).
    """
    found: list[str] = []
    for group in CITATION_GROUP_RE.findall(answer_text):
        for pid in PASSAGE_ID_RE.findall(group):
            if pid in available_passage_ids and pid not in found:
                found.append(pid)
    return found
