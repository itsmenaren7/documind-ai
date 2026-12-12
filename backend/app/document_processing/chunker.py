"""Boundary-aware text chunking with configurable chunk size, overlap, and page metadata."""

from dataclasses import dataclass

from app.document_processing.extractor import ExtractedPage


@dataclass(slots=True)
class TextChunk:
    chunk_index: int
    page_number: int
    content: str
    token_estimate: int
    char_start: int
    char_end: int


def _find_split_point(text: str, start: int, target_end: int) -> int:
    """Prefer splitting at paragraph, sentence, or whitespace boundaries near target_end."""
    if target_end >= len(text):
        return len(text)

    window_start = max(start + (target_end - start) // 2, start + 1)
    for sep in ("\n\n", ". ", "? ", "! ", "\n", " "):
        idx = text.rfind(sep, window_start, target_end)
        if idx != -1:
            return idx + len(sep)
    return target_end


def chunk_pages(
    pages: list[ExtractedPage],
    *,
    chunk_size: int = 1000,
    chunk_overlap: int = 200,
) -> list[TextChunk]:
    """Split extracted pages into overlapping chunks while preserving exact page numbers."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if chunk_overlap < 0 or chunk_overlap >= chunk_size:
        raise ValueError("chunk_overlap must be >= 0 and < chunk_size")

    chunks: list[TextChunk] = []
    global_index = 0

    for page in pages:
        text = page.cleaned_text
        if not text:
            continue

        cursor = 0
        text_len = len(text)

        while cursor < text_len:
            target_end = min(cursor + chunk_size, text_len)
            end = _find_split_point(text, cursor, target_end)
            if end <= cursor:
                end = target_end

            segment = text[cursor:end].strip()
            if segment:
                chunks.append(
                    TextChunk(
                        chunk_index=global_index,
                        page_number=page.page_number,
                        content=segment,
                        token_estimate=max(1, len(segment) // 4),
                        char_start=cursor,
                        char_end=end,
                    )
                )
                global_index += 1

            if end >= text_len:
                break

            next_cursor = max(end - chunk_overlap, cursor + 1)
            cursor = next_cursor

    return chunks
