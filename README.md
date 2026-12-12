
https://github.com/user-attachments/assets/9c45e005-522d-47eb-becd-4e39ba249800
# DocuMind AI

**Intelligent Document Understanding, Grounded RAG Research & Report Platform**

DocuMind AI transforms unstructured PDF documents into searchable, citation-backed knowledge. Upload multi-page PDFs, run dense vector similarity search via PostgreSQL `pgvector`, ask analyst-level questions with verifiable page citations, compare documents for conflicts and gaps, and export structured Markdown/JSON intelligence reports.

---

## Product Showcase

### 1. Platform Launch Overview

https://github.com/user-attachments/assets/120a8536-6fb5-4553-8f9b-a2cf2d16b481



### 2. Multi-Field Capabilities & Architecture Tour


https://github.com/user-attachments/assets/59b9475e-b544-4036-add3-874f1b1dc984







---

## Problem Statement

Researchers, engineers, and analysts frequently work across dense multi-page PDFs (technical specs, policies, contracts, papers) where keyword search misses semantic meaning and generic chatbots hallucinate claims without verifiable sources. DocuMind AI enforces retrieval-first grounding, explicit source attribution (`document_name`, `page_number`, `excerpt`), cross-document comparison, and prompt-injection isolation.

---

## Core Features

- **Multi-PDF Document Management**: Batch upload (up to 10 files), `.pdf` & `%PDF-` magic-byte validation, SHA-256 hashing, asynchronous ingestion jobs, scanned-PDF detection with Tesseract OCR pathway, chunk inspection, and safe deletion.
- **Genuine Vector RAG Engine**: Text normalization (`NFKC`, de-hyphenation), page-preserving boundary-aware chunking, dense embeddings (Gemini, OpenAI, or deterministic feature-hashed test embeddings), PostgreSQL `pgvector` cosine search (plus SQLite + NumPy fallback for zero-Docker local dev), and citation verification.
- **AI Research Assistant**: Multi-turn sessions, document scope filtering, semantic passage search, and 4 response modes (`analyst`, `simplified`, `summary`, `fact_extract`).
- **Document Comparison**: Compare 2–6 documents to surface similarities, differences, potential numeric conflicts, and missing coverage.
- **Intelligent Report Generation**: Generate Executive Summaries, Detailed Research, Important Findings, Key Extractions, Risk & Inconsistency, and Q&A Briefs with Markdown/JSON export.
- **Document Intelligence Dashboard**: Live KPIs for documents, processing status, failed jobs, chunk counts, storage usage, and recent research sessions.
- **Security-First Engineering**: `bcrypt` + JWT auth, strict per-user tenant isolation, path traversal guards, sliding-window rate limiting, untrusted-data prompt delimiters, and non-leaking error handlers.

---

## Architecture

```mermaid
flowchart TB
    FE["React + TypeScript + Vite + Tailwind"] -->|REST + Bearer JWT| API["FastAPI Backend"]
    API -->|Enqueue| Worker["Celery + Redis / Local TaskDispatcher"]
    Worker -->|PyMuPDF + OCR + Chunker| RAG["Embedding & Vector Pipeline"]
    RAG --> DB[("PostgreSQL + pgvector / SQLite Fallback")]
    API --> DB
    RAG --> LLM["Gemini / OpenAI / Mock Provider"]
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [docs/RAG_PIPELINE.md](docs/RAG_PIPELINE.md), [docs/DATABASE_DESIGN.md](docs/DATABASE_DESIGN.md), [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md), and [docs/SECURITY.md](docs/SECURITY.md) for deep dives.

---

## Technology Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, React Markdown, Vitest, Playwright
- **Backend**: Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PyMuPDF, Pillow, Pytesseract, PyJWT, bcrypt
- **AI & Vector Search**: Google `google-genai`, OpenAI SDK, NumPy, PostgreSQL `pgvector`
- **Background Processing**: Celery + Redis (with in-process ThreadPool fallback for local Windows dev)
- **DevOps & Quality**: Docker, Docker Compose, Nginx, Pytest, Ruff, Mypy, ESLint, Prettier, pip-audit

---

## Quick Start (Local Development)

### 1. Environment Configuration
```powershell
copy .env.example .env
```

### 2. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 3. Frontend Setup
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://127.0.0.1:5173`. API interactive docs are at `http://127.0.0.1:8000/docs`.

---

## Docker Setup (PostgreSQL + pgvector + Redis + Celery + Nginx)

```bash
cp .env.example .env
# Set strong JWT_SECRET_KEY, POSTGRES_PASSWORD, and real LLM/EMBEDDING providers in .env
docker compose up --build -d
```

---

## Testing & Verification

See [docs/TESTING.md](docs/TESTING.md) for commands covering Pytest (`unit`, `integration`, `performance`, coverage), Ruff, Mypy, `pip-audit`, Vitest, TypeScript, ESLint, and Playwright E2E tests.

---

## Learning Mode (AI Engineering Curriculum)

Explore [docs/learning/](docs/learning/) for 10 tailored engineering guides built directly from this codebase, complete with hands-on exercises, debugging challenges, and interview questions.

---

## Known Limitations

- If Tesseract OCR is not installed on the host OS, digital PDFs process normally while image-only scanned PDFs are flagged clearly as requiring OCR.
- Local Windows runs without Docker use SQLite + NumPy exact cosine vector search and an in-process worker pool; production deployments should use PostgreSQL + `pgvector` and Celery + Redis via `docker-compose.yml`.
