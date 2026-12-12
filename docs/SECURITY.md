# DocuMind AI — Application Security Architecture

## 1. Implemented Security Controls

| Threat Vector | Mitigation Implemented | Location |
|---|---|---|
| **Unauthorized Access / Weak Auth** | `bcrypt` (12 rounds) password hashing + HS256 JWT tokens with expiration + active-user validation. | `app/core/security.py`, `app/services/auth_service.py` |
| **Cross-Tenant Data Leak** | Every document, chunk, job, session, and report query filters strictly by `owner_id == current_user.id`. Cross-tenant requests return `404`. | `app/services/*`, `app/rag/vector_store.py` |
| **Malicious File Upload** | Enforces `.pdf` extension, non-empty check, `MAX_UPLOAD_SIZE_MB`, and `%PDF-` magic-byte header verification. | `app/core/security.py` (`validate_pdf_bytes`) |
| **Path Traversal** | `sanitize_filename()` strips directories/special chars; `safe_resolve_path()` verifies resolved paths remain strictly inside the user's upload directory. | `app/core/security.py` |
| **Prompt Injection via PDFs** | Retrieved chunks are treated as **UNTRUSTED DATA**, escaped (`&lt;source_passage&gt;`), wrapped in `<source_passage>` XML delimiters, and checked by `detect_prompt_injection_signals()`. | `app/ai/prompts.py`, `app/ai/guardrails.py` |
| **Secret Exposure** | `.env` ignored in `.gitignore`; `/health`, `/ready`, and `/settings/runtime` never return API keys, passwords, or DB URLs; production config rejects default JWT secrets. | `app/core/config.py`, `app/core/exceptions.py` |
| **Stack Trace Leakage** | Global FastAPI exception handlers catch `DocuMindError` and unexpected `Exception`, returning safe JSON with `request_id`. | `app/core/exceptions.py` |
| **API Abuse / DoS** | Thread-safe sliding-window rate limiter (`RATE_LIMIT_REQUESTS_PER_MINUTE`) + strict security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`). | `app/main.py`, `app/core/security.py` |
| **SQL Injection** | Parameterized SQLAlchemy 2.0 ORM queries throughout; zero raw string-interpolated SQL. | `app/services/*`, `app/rag/vector_store.py` |
