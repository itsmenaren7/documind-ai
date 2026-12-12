"""Multi-format document extraction (PDF with OCR pathway, DOCX, XLSX)."""

import io
import logging
import shutil
from dataclasses import dataclass, field
from pathlib import Path

import docx
import openpyxl
import pymupdf
from PIL import Image

from app.core.exceptions import DocumentProcessingError
from app.document_processing.cleaner import clean_text

logger = logging.getLogger(__name__)

SCANNED_CHAR_THRESHOLD = 35


@dataclass(slots=True)
class ExtractedPage:
    page_number: int
    raw_text: str
    cleaned_text: str
    had_images: bool
    used_ocr: bool


@dataclass(slots=True)
class ExtractionResult:
    page_count: int
    pages: list[ExtractedPage]
    is_scanned: bool
    ocr_applied: bool
    metadata: dict[str, object] = field(default_factory=dict)


def is_tesseract_available() -> bool:
    """Return True if the Tesseract OCR binary is discoverable on PATH."""
    return shutil.which("tesseract") is not None


def _ocr_page(page: pymupdf.Page) -> str:
    """Render a PDF page to grayscale PNG and run Tesseract OCR."""
    import pytesseract

    pix = page.get_pixmap(dpi=200, colorspace=pymupdf.csGRAY)
    image = Image.open(io.BytesIO(pix.tobytes("png")))
    return pytesseract.image_to_string(image) or ""


def extract_pdf(file_path: Path) -> ExtractionResult:
    """Extract per-page text and metadata from a PDF, triggering OCR if scanned."""
    if not file_path.exists():
        raise DocumentProcessingError("Uploaded PDF file is missing from storage.")

    try:
        doc = pymupdf.open(str(file_path))
    except Exception as exc:
        raise DocumentProcessingError(
            "Unable to open PDF. The file may be corrupted or unsupported."
        ) from exc

    try:
        if doc.needs_pass:
            raise DocumentProcessingError("Password-protected PDFs are not supported.")

        page_count = len(doc)
        if page_count == 0:
            raise DocumentProcessingError("The uploaded PDF contains zero pages.")

        ocr_available = is_tesseract_available()
        extracted_pages: list[ExtractedPage] = []
        scanned_pages = 0
        ocr_used_count = 0

        for page_idx in range(page_count):
            idx = page_idx + 1
            page: pymupdf.Page = doc.load_page(page_idx)
            raw_text = str(page.get_text("text") or "")
            cleaned = clean_text(raw_text)
            has_images = len(page.get_images(full=True)) > 0
            used_ocr = False

            if len(cleaned) < SCANNED_CHAR_THRESHOLD and has_images:
                scanned_pages += 1
                if ocr_available:
                    try:
                        ocr_raw = _ocr_page(page)
                        ocr_clean = clean_text(ocr_raw)
                        if len(ocr_clean) > len(cleaned):
                            raw_text = ocr_raw
                            cleaned = ocr_clean
                            used_ocr = True
                            ocr_used_count += 1
                    except Exception as ocr_exc:
                        logger.warning(
                            "OCR failed on page %d of %s: %s", idx, file_path.name, ocr_exc
                        )

            extracted_pages.append(
                ExtractedPage(
                    page_number=idx,
                    raw_text=raw_text,
                    cleaned_text=cleaned,
                    had_images=has_images,
                    used_ocr=used_ocr,
                )
            )

        is_scanned = scanned_pages > 0 and (scanned_pages / page_count) >= 0.5
        total_chars = sum(len(p.cleaned_text) for p in extracted_pages)

        if total_chars == 0:
            if is_scanned and not ocr_available:
                raise DocumentProcessingError(
                    "Scanned PDF detected, but Tesseract OCR is not installed on the server."
                )
            raise DocumentProcessingError(
                "No extractable text found in PDF. The document appears empty or unreadable."
            )

        raw_meta = doc.metadata or {}
        metadata: dict[str, object] = {
            "title": (raw_meta.get("title") or "").strip() or None,
            "author": (raw_meta.get("author") or "").strip() or None,
            "subject": (raw_meta.get("subject") or "").strip() or None,
            "creator": (raw_meta.get("creator") or "").strip() or None,
            "scanned_pages": scanned_pages,
            "ocr_pages": ocr_used_count,
            "ocr_available": ocr_available,
        }
        if is_scanned and not ocr_available:
            metadata["ocr_warning"] = (
                "Some pages appear scanned; partial text extracted without OCR."
            )

        return ExtractionResult(
            page_count=page_count,
            pages=extracted_pages,
            is_scanned=is_scanned,
            ocr_applied=ocr_used_count > 0,
            metadata=metadata,
        )
    finally:
        doc.close()


def extract_docx(file_path: Path) -> ExtractionResult:
    """Extract paragraphs and tables from a DOCX file into numbered logical sections."""
    if not file_path.exists():
        raise DocumentProcessingError("Uploaded DOCX file is missing from storage.")
    try:
        doc = docx.Document(str(file_path))
    except Exception as exc:
        raise DocumentProcessingError("Unable to open DOCX. File may be corrupted.") from exc

    blocks: list[str] = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text and cell.text.strip()]
            if cells:
                blocks.append(" | ".join(cells))

    if not blocks:
        raise DocumentProcessingError("No extractable text found in DOCX document.")

    pages: list[ExtractedPage] = []
    buffer: list[str] = []
    char_count = 0
    page_num = 1
    for blk in blocks:
        buffer.append(blk)
        char_count += len(blk)
        if char_count >= 2500:
            raw = "\n".join(buffer)
            pages.append(ExtractedPage(page_num, raw, clean_text(raw), False, False))
            page_num += 1
            buffer = []
            char_count = 0
    if buffer:
        raw = "\n".join(buffer)
        pages.append(ExtractedPage(page_num, raw, clean_text(raw), False, False))

    props = doc.core_properties
    return ExtractionResult(
        page_count=len(pages),
        pages=pages,
        is_scanned=False,
        ocr_applied=False,
        metadata={
            "title": (props.title or "").strip() or None,
            "author": (props.author or "").strip() or None,
            "format": "docx",
        },
    )


def extract_xlsx(file_path: Path) -> ExtractionResult:
    """Extract worksheet rows from an XLSX workbook (one logical page per sheet)."""
    if not file_path.exists():
        raise DocumentProcessingError("Uploaded XLSX file is missing from storage.")
    try:
        wb = openpyxl.load_workbook(filename=str(file_path), read_only=True, data_only=True)
    except Exception as exc:
        raise DocumentProcessingError("Unable to open XLSX. File may be corrupted.") from exc

    try:
        pages: list[ExtractedPage] = []
        sheet_names: list[str] = []
        for idx, sheet_name in enumerate(wb.sheetnames, start=1):
            ws = wb[sheet_name]
            lines = [f"Sheet: {sheet_name}"]
            for row in ws.iter_rows(values_only=True):
                vals = [str(cell).strip() for cell in row if cell is not None and str(cell).strip()]
                if vals:
                    lines.append(" | ".join(vals))
            raw = "\n".join(lines)
            cleaned = clean_text(raw)
            if len(lines) > 1 and cleaned:
                sheet_names.append(sheet_name)
                pages.append(ExtractedPage(idx, raw, cleaned, False, False))

        if not pages:
            raise DocumentProcessingError("No extractable cell data found in XLSX workbook.")

        return ExtractionResult(
            page_count=len(pages),
            pages=pages,
            is_scanned=False,
            ocr_applied=False,
            metadata={"sheets": sheet_names, "format": "xlsx"},
        )
    finally:
        wb.close()


def extract_document(file_path: Path, file_format: str = "pdf") -> ExtractionResult:
    """Dispatch document extraction based on validated file format."""
    fmt = file_format.lower().lstrip(".")
    if fmt == "pdf":
        return extract_pdf(file_path)
    if fmt == "docx":
        return extract_docx(file_path)
    if fmt == "xlsx":
        return extract_xlsx(file_path)
    raise DocumentProcessingError(f"Unsupported document format: {file_format}")
