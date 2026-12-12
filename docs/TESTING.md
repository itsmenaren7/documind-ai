# DocuMind AI — Testing Strategy & Execution Guide

## 1. Test Pyramid

1. **Backend Unit Tests (`backend/tests/unit/`)**:
   - PDF extraction, corrupted/empty/scanned PDF error handling, text normalization, chunk sizing & overlap.
   - Password hashing, JWT tampering, path traversal blocking, PDF magic-byte validation, production config checks, prompt-injection isolation, citation filtering, semantic mock embedding ordering, and RAG evaluation metrics.
2. **Backend Integration Tests (`backend/tests/integration/`)**:
   - Full REST workflow via FastAPI `TestClient`: `/health`, `/ready`, register/login, multi-PDF upload, background ingestion polling, semantic search, multi-turn Q&A with citations, multi-document comparison, report generation & Markdown export, document deletion, corrupted PDF failure tracking, and cross-tenant isolation (`404`).
3. **Backend Performance Benchmarks (`backend/tests/performance/`)**:
   - Measures 10-page PDF ingestion latency, `/health` average response latency, and `/api/v1/research/search` latency against explicit upper-bound baselines.
4. **Frontend Component Tests (`frontend/src/test/`)**:
   - Vitest + React Testing Library tests verifying Landing page rendering and interactive `CitationCard` passage expansion.
5. **End-to-End Browser Tests (`frontend/e2e/`)**:
   - Playwright browser tests exercising registration, dashboard navigation, and PDF upload workflow.

---

## 2. Running All Checks

### Backend
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing -v
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\mypy.exe app
.\.venv\Scripts\pip-audit.exe
```

### Frontend
```powershell
cd frontend
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:e2e
```
