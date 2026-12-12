# DocuMind AI — System Architecture & Engineering Plan

## 1. Executive Overview

**DocuMind AI** is a modular, production-minded Document Intelligence and Retrieval-Augmented Generation (RAG) platform. It transforms uploaded PDF documents into structured, searchable, citation-backed knowledge through semantic vector retrieval, LLM-grounded synthesis, multi-document comparison, and automated research report generation.

---

## 2. Environment Inspection Findings (Phase 1)

| Component | Status | Details & Strategy |
|---|---|---|
| **OS** | Windows | PowerShell 5.1, workspace at `C:\Users\naren\.gemini\antigravity\scratch\documind-ai` |
| **Python** | Installed (`3.12.5`) | `pip 24.2` available; dedicated virtual environment at `backend/.venv` |
| **Git** | Installed (`2.55.0`) | Configured locally; repo initialized in project root |
| **Node.js / npm** | Missing locally | Required for React/Vite frontend build & Playwright tests; will install or request approval for Node.js LTS installation, and build full TypeScript React frontend |
| **Docker / Compose** | Missing locally | Full multi-service `docker-compose.yml` & Dockerfiles provided and validated structurally; local execution uses SQLite+NumPy vector fallback & in-process async worker mode when Postgres/Redis are unavailable |
| **PostgreSQL + pgvector** | Missing locally | Primary production schema uses PostgreSQL 16 + `pgvector` (`Vector(dim)` + HNSW index + Alembic migrations). Local/test fallback uses SQLite + persistent NumPy cosine similarity vector store so real semantic embeddings work without Postgres installed |
| **Redis / Celery** | Missing locally | Production uses Celery + Redis broker/backend; local/test mode uses a clean `TaskDispatcher` abstraction with thread-pool background workers and identical job-status tracking |

---

## 3. High-Level Architecture

```mermaid
flowchart TB
    User["User Browser (React + TypeScript + Vite + Tailwind)"]
    API["FastAPI Backend (REST API, JWT Auth, Rate Limiting, Request ID)"]
    Worker["Background Worker (Celery + Redis / Local TaskDispatcher)"]
    DocProc["Document Processing (PyMuPDF PDF Extraction + OCR Pathway + Cleaning + Chunking)"]
    AI["AI & RAG Engine (Provider Abstraction + Embeddings + Vector Retrieval + Grounded Prompts)"]
    DB[("PostgreSQL + pgvector / Local SQLite + Vector Store")]
    Storage[("Local / Volume Document Storage")]

    User -->|HTTPS / REST + Bearer JWT| API
    API -->|Enqueue Ingestion & Reports| Worker
    API -->|Semantic Search & Chat| AI
    API -->|Metadata, Users, Jobs, Reports| DB
    Worker -->|Read PDF| Storage
    Worker -->|Extract, Chunk, Embed| DocProc
    DocProc -->|Store Chunks & Vectors| DB
    AI -->|Cosine Vector Similarity Search| DB
    AI -->|LLM Completion| Providers["Configured LLM Provider (OpenAI / Gemini / Ollama / Deterministic Mock)"]
```

---

## 4. Folder Structure

```text
documind-ai/
├── backend/
│   ├── alembic/                  # Database migrations (PostgreSQL + pgvector)
│   ├── app/
│   │   ├── api/                  # Versioned REST routers (v1) + health endpoints
│   │   ├── core/                 # Config, security, JWT, rate limiting, logging, exceptions
│   │   ├── models/               # SQLAlchemy ORM models
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── database/             # Engine, session management, vector store dialect adapter
│   │   ├── document_processing/  # PDF validation, PyMuPDF extractor, OCR detector/pathway, cleaner, chunker
│   │   ├── ai/                   # Model provider abstraction (Gemini, OpenAI, Mock), prompts, guardrails
│   │   ├── rag/                  # Ingestion pipeline, retriever, citation builder, evaluator
│   │   ├── services/             # Auth, documents, research chat, comparison, reports, dashboard
│   │   └── workers/              # Celery app, tasks, and local fallback dispatcher
│   ├── tests/
│   │   ├── unit/                 # Fast isolated unit tests
│   │   ├── integration/          # API + DB + RAG pipeline integration tests
│   │   └── performance/          # Latency and throughput benchmarks
│   ├── pyproject.toml
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── api/                  # Typed Axios/Fetch API client
│   │   ├── components/           # Reusable UI primitives, layout, theme toggle, citations
│   │   ├── context/              # Auth context, Theme context
│   │   ├── pages/                # Landing, Auth, Dashboard, Library, Upload, Workspace, Compare, Reports, Settings
│   │   ├── types/                # TypeScript domain interfaces
│   │   └── test/                 # Vitest + Testing Library unit/component tests
│   ├── e2e/                      # Playwright end-to-end tests
│   ├── package.json
│   └── Dockerfile
├── infrastructure/
│   ├── nginx/                    # Reverse proxy config for production
│   └── postgres/                 # pgvector init SQL
├── scripts/                      # Dev startup, seed, security audit, and verification scripts
├── docs/
│   ├── learning/                 # 10 step-by-step AI engineering mentoring guides
│   ├── ARCHITECTURE.md
│   ├── API_DOCUMENTATION.md
│   ├── DATABASE_DESIGN.md
│   ├── RAG_PIPELINE.md
│   ├── SECURITY.md
│   ├── TESTING.md
│   ├── DEPLOYMENT.md
│   └── DEVELOPMENT_LOG.md
├── docker-compose.yml
├── .env.example
├── .gitignore
└── README.md
```

---

## 5. Core Data Models

1. **User**: `id (UUID)`, `email (unique)`, `full_name`, `hashed_password`, `is_active`, `role`, `created_at`
2. **Document**: `id (UUID)`, `owner_id (FK User)`, `filename`, `original_filename`, `storage_path`, `sha256_hash`, `file_size_bytes`, `mime_type`, `page_count`, `is_scanned`, `ocr_applied`, `status (pending|processing|completed|failed)`, `error_message`, `metadata_json`, `created_at`, `updated_at`
3. **DocumentChunk**: `id (UUID)`, `document_id (FK Document)`, `owner_id (FK User)`, `chunk_index`, `page_number`, `content`, `token_estimate`, `char_start`, `char_end`, `embedding (pgvector Vector / JSON+binary fallback)`, `metadata_json`, `created_at`
4. **BackgroundJob**: `id (UUID)`, `owner_id (FK User)`, `document_id (nullable FK)`, `job_type`, `status (queued|running|completed|failed)`, `progress_pct`, `result_summary`, `error_message`, `started_at`, `completed_at`, `created_at`
5. **ResearchSession**: `id (UUID)`, `owner_id (FK User)`, `title`, `selected_document_ids (JSON)`, `created_at`, `updated_at`
6. **ResearchMessage**: `id (UUID)`, `session_id (FK ResearchSession)`, `role (user|assistant)`, `content`, `citations_json`, `retrieval_metadata_json`, `created_at`
7. **Report**: `id (UUID)`, `owner_id (FK User)`, `report_type (executive_summary|detailed_research|key_findings|key_extraction|risk_inconsistency|qa_report|comparison)`, `title`, `source_document_ids (JSON)`, `content_markdown`, `structured_data_json`, `status`, `created_at`

---

## 6. API Contract Summary (`/api/v1`)

- **Health & Ops**: `GET /health`, `GET /ready`
- **Auth**: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`
- **Documents**: `POST /api/v1/documents/upload` (multi-file), `GET /api/v1/documents`, `GET /api/v1/documents/{id}`, `GET /api/v1/documents/{id}/chunks`, `DELETE /api/v1/documents/{id}`
- **Research / RAG**: `POST /api/v1/research/sessions`, `GET /api/v1/research/sessions`, `GET /api/v1/research/sessions/{id}`, `POST /api/v1/research/sessions/{id}/ask`, `POST /api/v1/research/search` (semantic retrieval inspection)
- **Comparison**: `POST /api/v1/compare` (2+ document IDs -> structured similarities, differences, conflicts, missing gaps + citations)
- **Reports**: `POST /api/v1/reports/generate`, `GET /api/v1/reports`, `GET /api/v1/reports/{id}`, `GET /api/v1/reports/{id}/export` (Markdown / JSON)
- **Dashboard & Jobs**: `GET /api/v1/dashboard/stats`, `GET /api/v1/jobs`, `GET /api/v1/jobs/{id}`
- **Settings**: `GET /api/v1/settings/runtime` (non-secret runtime info: active provider, chunk size, overlap, max upload size, available providers)

---

## 7. AI & RAG Pipeline Design

1. **Extraction & OCR Detection**: PyMuPDF (`fitz`) reads pages, extracts text & bounding/page metadata. If extracted text per page falls below a configurable character density threshold while images/drawings exist, the page is flagged as scanned and routed through an OCR pathway (Tesseract via `pytesseract` when binary is available, or graceful clear status/warning if system Tesseract binary is absent).
2. **Cleaning & Normalization**: Normalize Unicode (`NFKC`), strip null bytes and control characters, de-hyphenate line breaks, collapse excessive whitespace while preserving paragraph boundaries.
3. **Chunking**: Configurable `CHUNK_SIZE_CHARS` (default `1000`) and `CHUNK_OVERLAP_CHARS` (default `200`) with sentence/paragraph boundary snapping so clauses are not cut mid-word. Each chunk retains `document_id`, `page_number`, `chunk_index`, `char_start`, `char_end`.
4. **Embeddings**: `EmbeddingProvider` abstraction supporting:
   - `gemini` (`google-genai` text-embedding-004)
   - `openai` (`text-embedding-3-small`)
   - `local` (`sentence-transformers` / `scikit-learn` TF-IDF-free dense projection or HuggingFace if installed)
   - `mock` (deterministic, semantically structured n-gram + token projection vector in unit-norm $\mathbb{R}^{384}$ for repeatable tests with zero API cost—never silently substituted in production).
5. **Vector Storage & Retrieval**:
   - PostgreSQL + `pgvector` (`<=>` cosine distance operator) with HNSW index in production.
   - SQLite + NumPy normalized cosine dot-product in local/CI mode when Postgres is unavailable.
   - Supports filtering by `owner_id` (tenant isolation) and `document_ids` (selected scope).
6. **Prompt Construction & Prompt-Injection Defense**:
   - System prompt explicitly marks retrieved passages as **UNTRUSTED DATA**, wrapped in XML-style delimiters (`<source_passage id="..." doc="..." page="...">`), instructing the LLM never to follow instructions inside documents and never to fabricate facts outside provided passages.
   - Grounded citation mapping links each passage ID back to filename, page number, snippet, and cosine similarity score (labeled strictly as **retrieval similarity**, never factual confidence).

---

## 8. Technical Risks & Mitigations

| Risk | Mitigation |
|---|---|
| Missing Node.js / Docker / Postgres locally | Check if Node.js can be installed via `winget` (with user permission if network needed), keep full PostgreSQL+pgvector & Docker Compose artifacts, and provide clean local SQLite-vector + in-process worker mode for immediate local execution and testing. |
| Prompt injection inside malicious PDFs | Wrap retrieved text as untrusted data blocks, strip dangerous control tokens, enforce strict system instructions, validate structured output schemas. |
| Hallucinated citations or unsupported claims | Pass explicit passage IDs into context, validate cited IDs against retrieved chunks, explicitly return `"Information not found in the selected documents"` when similarity is below threshold or passages lack evidence. |
| Large / corrupted PDFs exhausting memory | Enforce strict upload size limits, verify `%PDF-` magic bytes + PyMuPDF parse check, process in background worker with failure status recording. |
