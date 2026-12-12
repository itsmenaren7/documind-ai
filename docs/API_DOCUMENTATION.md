# DocuMind AI — REST API Documentation

Base URL: `http://127.0.0.1:8000` (local) | Prefix: `/api/v1`

All protected endpoints require an `Authorization: Bearer <access_token>` header. Every response includes `X-Request-ID` for distributed tracing.

---

## 1. Operations & Health

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness probe returning application health and timestamp (no secrets). |
| `GET` | `/ready` | Public | Readiness probe verifying Database, Redis, Worker, AI provider, OCR availability, and failed-job count. Returns `503` if critical dependencies are down. |

---

## 2. Authentication (`/api/v1/auth`)

| Method | Endpoint | Request Body | Response |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | `{ email, full_name, password }` | `201 Created` -> `{ access_token, token_type, expires_in_minutes, user }` |
| `POST` | `/api/v1/auth/login` | `{ email, password }` | `200 OK` -> `{ access_token, token_type, expires_in_minutes, user }` |
| `GET` | `/api/v1/auth/me` | Bearer JWT | `200 OK` -> `UserResponse` |

---

## 3. Documents (`/api/v1/documents`)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/documents/upload` | `multipart/form-data` (`files`: up to 10 PDFs, max 25 MB each). Validates extension & `%PDF-` magic header, saves safely, enqueues ingestion job. Returns `202 Accepted` with `job_id`. |
| `GET` | `/api/v1/documents` | Lists all documents owned by the authenticated user with chunk counts and status. |
| `GET` | `/api/v1/documents/{id}` | Returns single document metadata and processing state (`404` if owned by another user). |
| `GET` | `/api/v1/documents/{id}/chunks` | Lists extracted, cleaned, page-numbered chunks for inspection. |
| `DELETE` | `/api/v1/documents/{id}` | Deletes stored PDF file, document record, and cascading chunks (`204 No Content`). |

---

## 4. AI Research & Semantic Search (`/api/v1/research`)

| Method | Endpoint | Request Body / Params | Description |
|---|---|---|---|
| `POST` | `/api/v1/research/search` | `{ query, document_ids?, top_k? }` | Returns top-K vector-retrieved passages with `page_number`, `excerpt`, and `retrieval_similarity`. |
| `POST` | `/api/v1/research/sessions` | `{ title, selected_document_ids }` | Creates a scoped research session. |
| `GET` | `/api/v1/research/sessions` | — | Lists user's research sessions. |
| `GET` | `/api/v1/research/sessions/{id}` | — | Returns session details and full message/citation history. |
| `PATCH` | `/api/v1/research/sessions/{id}` | `{ title?, selected_document_ids? }` | Updates session title or selected document scope. |
| `POST` | `/api/v1/research/sessions/{id}/ask` | `{ question, document_ids?, mode, top_k? }` | Runs RAG retrieval + grounded LLM generation (`analyst`, `simplified`, `summary`, `fact_extract`) and persists turn with citations. |

---

## 5. Comparison, Reports, Dashboard & Settings

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/compare` | Compares 2–6 completed documents (`{ document_ids, focus_topic?, save_as_report? }`), returning `similarities`, `differences`, `conflicts`, `missing_information`, and `markdown_report`. |
| `POST` | `/api/v1/reports/generate` | Generates structured report (`executive_summary`, `detailed_research`, `key_findings`, `key_extraction`, `risk_inconsistency`, `qa_report`). |
| `GET` | `/api/v1/reports` | Lists user's generated reports. |
| `GET` | `/api/v1/reports/{id}` | Retrieves a specific report. |
| `GET` | `/api/v1/reports/{id}/export?format=markdown\|json` | Downloads report as `.md` or `.json`. |
| `GET` | `/api/v1/dashboard/stats` | Aggregated document, chunk, storage, job, and session counts. |
| `GET` | `/api/v1/jobs` / `/api/v1/jobs/{id}` | Inspect asynchronous ingestion job progress. |
| `GET` | `/api/v1/settings/runtime` | Non-secret runtime config (active providers, models, chunking, DB dialect, OCR status). |
