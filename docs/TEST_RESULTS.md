# DocuMind AI — Automated Verification & Test Results

**Verification Run**: `scripts/verify_all.ps1` (exit code `0`)  
**Environment**: Windows, Python 3.12.5, Node.js, isolated SQLite E2E/unit test run (`LLM_PROVIDER=mock`, `EMBEDDING_PROVIDER=mock`), plus live Gemini browser walkthrough on `http://127.0.0.1:5173`.

## Automated Summary Matrix (`scripts/verify_all.ps1`)

| Suite | Command | Outcome | Key Metrics |
|---|---|---|---|
| Backend Lint | `ruff check app tests` | Passed | 0 issues (`All checks passed!`) |
| Backend Type Check | `mypy app` | Passed | 0 issues in 52 source files |
| Backend Unit & Integration | `pytest --cov=app --cov-report=term-missing -v` | Passed | `19 passed, 1 warning in 5.84s`; `TOTAL 2878 Stmts, 424 Miss, 85% Cover` |
| Backend Dependency Audit | `pip-audit` | Passed | `No known vulnerabilities found` |
| Frontend Type Check | `tsc --noEmit` | Passed | 0 errors |
| Frontend Lint | `eslint .` | Passed | 0 errors |
| Frontend Component Tests | `vitest run` | Passed | `Test Files 1 passed (1)`, `Tests 2 passed (2)` (`187ms`) |
| Frontend Production Build | `vite build` | Passed | `2802 modules transformed`, built in `4.70s` (`dist/index.html 0.87 kB`, `dist/assets/index-BAz2Qfrd.css 51.58 kB`, `dist/assets/index-CyKl0evY.js 1,063.45 kB`) |
| End-to-End Browser Suite | `playwright test` (`e2e\documind.spec.ts:5:1`) | Passed | `1 passed (13.2s)` (`12.7s` test duration), 0 console errors |

## Live Gemini + Glassmorphism Browser Walkthrough
- Verified on `http://127.0.0.1:5173` against `http://127.0.0.1:8000` with live `gemini-3.5-flash-lite` & `gemini-embedding-001` (`0` HTTP `>= 400` errors):
  - Landing (`/`), Auth (`/auth`), Dashboard Hero + 6 KPIs + 6 charts (`/dashboard`), Upload + live `gemini-embedding-001` indexing (`/upload`), Document Details (`/documents/:id`), AI Assistant streaming + Source Inspection Panel (`/research`), Project Analytics Synthesize & Risk Register (`/projects`), Cross-Document Comparison (`/compare`), Security Intelligence Center (`/security`), Reports (`/reports`), and Settings (`/settings`).
