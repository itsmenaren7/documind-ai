"""Unit tests for PDF extraction, OCR detection, text cleaning, and chunking."""

from pathlib import Path

import pytest

from app.core.exceptions import DocumentProcessingError
from app.document_processing.chunker import chunk_pages
from app.document_processing.cleaner import clean_text
from app.document_processing.extractor import ExtractedPage, extract_pdf
from tests.conftest import make_pdf_bytes, make_scanned_image_pdf_bytes


def test_clean_text_normalizes_and_joins_hyphens() -> None:
    raw = "Artificial  intel-\nligence\u200b is   transforming\r\n\r\n\r\ndocument\x00 workflows."
    cleaned = clean_text(raw)
    assert cleaned == "Artificial intelligence is transforming\n\ndocument workflows."


def test_extract_pdf_preserves_pages_and_metadata(tmp_path: Path) -> None:
    pdf_path = tmp_path / "sample.pdf"
    pdf_path.write_bytes(
        make_pdf_bytes(
            [
                "Page one discusses neural retrieval architectures.",
                "Page two covers evaluation metrics.",
            ],
            title="RAG Engineering",
        )
    )
    result = extract_pdf(pdf_path)
    assert result.page_count == 2
    assert result.is_scanned is False
    assert result.metadata["title"] == "RAG Engineering"
    assert "neural retrieval" in result.pages[0].cleaned_text
    assert result.pages[1].page_number == 2


def test_extract_corrupted_pdf_raises_processing_error(tmp_path: Path) -> None:
    bad_pdf = tmp_path / "corrupt.pdf"
    bad_pdf.write_bytes(b"%PDF-1.4\nnot-actually-a-valid-pdf-structure")
    with pytest.raises(DocumentProcessingError):
        extract_pdf(bad_pdf)


def test_extract_scanned_pdf_flags_scanned(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    scanned = tmp_path / "scanned.pdf"
    scanned.write_bytes(make_scanned_image_pdf_bytes())
    monkeypatch.setattr("app.document_processing.extractor.is_tesseract_available", lambda: False)
    with pytest.raises(DocumentProcessingError, match="Scanned PDF detected"):
        extract_pdf(scanned)


def test_chunk_pages_respects_size_overlap_and_page_numbers() -> None:
    long_p1 = " ".join(f"Sentence {i} explains vector embeddings." for i in range(40))
    long_p2 = "Page two focuses on pgvector cosine indexing and latency."
    pages = [
        ExtractedPage(1, long_p1, long_p1, False, False),
        ExtractedPage(2, long_p2, long_p2, False, False),
    ]
    chunks = chunk_pages(pages, chunk_size=300, chunk_overlap=60)
    assert len(chunks) > 2
    assert all(c.page_number in {1, 2} for c in chunks)
    assert chunks[-1].page_number == 2
    assert all(len(c.content) <= 320 for c in chunks)


def test_chunk_pages_rejects_invalid_overlap() -> None:
    with pytest.raises(ValueError):
        chunk_pages([], chunk_size=200, chunk_overlap=200)
