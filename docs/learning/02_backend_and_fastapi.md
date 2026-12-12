# Module 02 — Backend Engineering & FastAPI

## 1. What We Built & Why It Matters
FastAPI serves as DocuMind AI's REST API gateway (`backend/app/main.py`, `backend/app/api/`). It validates incoming payloads automatically via Pydantic v2, manages dependency injection (`Depends(get_db)`, `Depends(get_current_user)`), enforces CORS and security headers, and exposes `/docs` OpenAPI specs.

## 2. Architecture & Data Flow
`HTTP Request -> Middleware (Request ID, Rate Limiter, Timing) -> Router (Pydantic Validation) -> Auth Dependency (JWT) -> Service Layer -> SQLAlchemy DB -> Safe JSON Response`

## 3. Important Files & Functions
- `backend/app/main.py`: `create_app()`, `lifespan()`, and `request_context_and_security_middleware()`.
- `backend/app/api/health.py`: `/health` (fast liveness) and `/ready` (dependency readiness).
- `backend/app/api/documents.py`: `POST /api/v1/documents/upload` returning `202 Accepted` because PDF ingestion runs asynchronously.
- `backend/app/core/exceptions.py`: `register_exception_handlers()` catches unhandled exceptions so internal stack traces never reach clients.

## 4. Common Errors & Debugging
- **`422 Unprocessable Content`**: Usually caused by mismatched field names or `FormData` keys (e.g., FastAPI expects `files` matching `files: list[UploadFile] = File(...)`).
- **Blocking the Event Loop**: Heavy CPU/I/O work inside `async def` routes stalls all requests; notice our sync DB routes run in Starlette's threadpool while lengthy ingestion is offloaded to `enqueue_document_ingestion()`.

---

## Hands-On Exercises
1. Add a `PATCH /api/v1/documents/{document_id}` endpoint allowing a user to rename `original_filename` safely using `sanitize_filename()`.
2. Add a custom response header `X-API-Version: v1` inside `request_context_and_security_middleware` and assert it in `tests/integration/test_api_e2e_backend.py`.
3. Inspect `backend/app/schemas/research.py` and add a validation rule rejecting whitespace-only questions in `ResearchAskRequest`.

## Debugging Challenge
A frontend developer reports that `POST /api/v1/documents/upload` returns `401 Unauthorized` even though they logged in, and CORS errors appear in the browser console when running Vite on port `5173`. Trace both `CORS_ORIGINS` in `config.py` and `HTTPBearer` in `auth_service.py` to explain two possible root causes.

## Technical Interview Questions
1. Why does `POST /documents/upload` return `202 Accepted` instead of `200 OK`?
2. What is the difference between a `/health` liveness endpoint and a `/ready` readiness endpoint?
3. How does FastAPI's `Depends(get_db)` ensure database sessions are always closed even if an endpoint raises an exception?
4. Why should global exception handlers catch `Exception` and return a `request_id` instead of returning `str(exc)`?
5. What happens if you run synchronous blocking code inside an `async def` FastAPI route?
