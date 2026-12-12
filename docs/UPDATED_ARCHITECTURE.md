# DocuMind AI — Updated Enterprise Architecture

## 1. System Overview

```mermaid
flowchart TB
    UI["Enterprise React + TypeScript UI (Recharts, Tailwind, ErrorBoundary)"]
    API["FastAPI API Gateway (JWT + RBAC + Rate Limiting + Request ID)"]
    Services["Domain Services (Projects, Risks, Security Center, Audit, Reports, Research, Docs)"]
    DocProc["Multi-Format Extractors (PyMuPDF + OCR, python-docx, openpyxl) + Chunker"]
    AI["RAG & Guardrails (Gemini/OpenAI/Mock, Vector Retrieval, Citation Filter)"]
    Worker["Background Task Dispatcher (Celery + Redis / Local ThreadPool)"]
    DB[("PostgreSQL + pgvector / SQLite Fallback (12 Tables)")]

    UI -->|REST + SSE Streaming| API
    API --> Services
    Services --> Worker
    Worker --> DocProc
    DocProc --> AI
    Services --> AI
    Services --> DB
    AI --> DB
```

## 2. Database Entities Added (`0002_enterprise_platform`)
- `projects`: Tenant-scoped project workspaces (`code`, `sector`, `location`, `status`).
- `risk_items`: Grounded schedule, quality, safety, cost, and compliance risks linked to `document_id`, `project_id`, and `source_page`.
- `audit_logs`: Immutable event log for authentication, uploads, deletions, role updates, security runs, and exports.
- `security_test_runs` & `security_test_results`: Persisted outcomes across 8 security categories (`Authentication`, `Authorization and RBAC`, `API Security`, `Database Security`, `File Upload Security`, `AI Prompt Injection`, `Sensitive Data Protection`, `Infrastructure Security`).
- Extended `documents` (`project_id`, `file_format`), `research_sessions` (`project_id`), and `reports` (`project_id`).

## 3. RBAC Model
- First registered user initializes as `admin`; subsequent registrations default to `researcher`.
- Roles: `admin`, `project_manager`, `security_analyst`, `researcher`, enforced via `require_roles(...)` on sensitive routes and reflected in sidebar navigation visibility.
