# Module 04 — Document Processing, OCR & Chunking

## 1. What We Built & Why It Matters
"Garbage in, garbage out." RAG quality depends heavily on clean text extraction and smart chunking. Our pipeline in `backend/app/document_processing/` validates `%PDF-` bytes, extracts page-by-page text with PyMuPDF (`extractor.py`), detects scanned pages for OCR, normalizes text (`cleaner.py`), and splits into overlapping chunks (`chunker.py`).

## 2. Pipeline Data Flow
`PDF Bytes -> validate_pdf_bytes() -> pymupdf.open() -> Page Loop (text density < 35 & has images -> OCR pathway) -> clean_text() -> chunk_pages()`

## 3. Important Implementation Details
- **Scanned PDF Detection**: If a page has fewer than `35` characters after cleaning AND contains embedded images (`page.get_images(full=True)`), we classify it as scanned and invoke `pytesseract` if Tesseract is installed.
- **De-hyphenation & Unicode Normalization**: `clean_text()` applies `NFKC` normalization, removes invisible zero-width characters (`\u200b`) and null bytes, and joins hyphenated words broken across PDF line wraps (`intel-\nligence` -> `intelligence`).
- **Boundary-Aware Chunking**: `chunk_pages()` never blindly slices at character 1000 mid-word; `_find_split_point()` snaps to `\n\n`, `. `, `? `, `! `, or spaces while maintaining `chunk_overlap` context.

---

## Hands-On Exercises
1. Test `clean_text()` with a noisy sample containing `\r\n`, zero-width spaces, and hyphenated words, and verify the output.
2. In `chunker.py`, trace what happens when `chunk_overlap=200` and `chunk_size=1000` on a 2,300-character single-page document. How many chunks are produced?
3. Add a helper in `cleaner.py` that strips repeating page headers/footers (e.g., `"Confidential — Page 4"`).

## Debugging Challenge
A user uploads an image renamed from `photo.png` to `scan.pdf`. Trace which function in DocuMind AI rejects it first, and what happens if someone uploads a valid `%PDF-1.4` header followed by corrupted binary bytes!

## Technical Interview Questions
1. Why is validating only the `.pdf` filename extension insufficient for upload security?
2. Why do we preserve `page_number` on every `DocumentChunk` instead of concatenating the entire PDF into one string before chunking?
3. What trade-offs exist between small chunks (e.g., 300 chars) and large chunks (e.g., 2,000 chars) in RAG?
4. Why do overlapping chunks (`chunk_overlap > 0`) improve retrieval recall?
5. How should an ingestion pipeline handle scanned PDFs when OCR is unavailable on the host?
