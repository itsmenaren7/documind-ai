# Module 10 — Deployment, Background Workers & DevOps

## 1. What We Built & Why It Matters
Running `uvicorn` in one terminal works on a laptop, but production requires isolated containers, persistent volumes, asynchronous workers, health probes, and dependency vulnerability audits.

## 2. Production Stack (`docker-compose.yml`)
- **`postgres` (`pgvector/pgvector:pg16`)**: Relational + vector database with persistent volume `postgres_data` and `pg_isready` health check.
- **`redis` (`redis:7-alpine`)**: Message broker and result backend for Celery.
- **`backend` (FastAPI)**: Runs `alembic upgrade head` before starting `uvicorn`, runs as non-root `appuser` inside `backend/Dockerfile`, exposes `/health` and `/ready`.
- **`worker` (Celery)**: Executes `documind.process_document` asynchronously so PDF uploads return `202 Accepted` immediately without blocking HTTP workers.
- **`frontend` (Nginx)**: Multi-stage Docker build compiles React TypeScript (`vite build`) into static assets and proxies `/api/` to `backend:8000`.

## 3. Local Fallback Architecture (`backend/app/workers/dispatcher.py`)
When Docker/Redis are unavailable locally (`TASK_BACKEND=local`), `enqueue_document_ingestion()` dispatches jobs to a `ThreadPoolExecutor` using the same `BackgroundJob` database table—keeping API contracts identical across local and production environments.

---

## Hands-On Exercises
1. Read `backend/Dockerfile` and explain why `pip install` runs *before* `COPY ./app ./app`. (Hint: Docker layer caching!)
2. Inspect `docker-compose.yml` and trace what happens if `backend` starts before `postgres` finishes booting—which directive prevents crash loops?
3. Run `backend/.venv/Scripts/pip-audit.exe` and inspect any reported CVEs.

## Debugging Challenge
In production Docker Compose, uploaded PDFs disappear whenever the `worker` or `backend` container restarts, OR `backend` saves a PDF that `worker` says `Uploaded PDF file is missing from storage.` Inspect `uploads_data` volume mounts in `docker-compose.yml` to explain why both `backend` and `worker` must mount the exact same shared volume at `/app/data/uploads`.

## Technical Interview Questions
1. Why should Docker containers run as a non-root user (`USER appuser`) in production?
2. What is the advantage of a multi-stage `Dockerfile` (`frontend/Dockerfile`) for React applications?
3. Why do `backend` and `worker` share `uploads_data`, and how would you replace that shared volume when scaling to multiple servers (hint: S3/GCS object storage)?
4. How does `alembic upgrade head` in container startup compare to running migrations manually, and what risks exist with multiple backend replicas?
5. What is the difference between a Docker `HEALTHCHECK` on `/health` vs `/ready`?
