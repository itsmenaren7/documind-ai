# DocuMind AI — Deployment & Operations Guide

## 1. Pre-Deployment Checklist

1. Copy `.env.example` to `.env` and set production values:
   - `APP_ENV=production`
   - `JWT_SECRET_KEY` (32+ random characters, e.g. `python -c "import secrets; print(secrets.token_urlsafe(48))"`)
   - `POSTGRES_PASSWORD` (strong database password)
   - `LLM_PROVIDER` & `EMBEDDING_PROVIDER` set to `gemini` or `openai` (never `mock`) with valid API key
   - `CORS_ORIGINS` restricted to your production domain
2. Run all automated tests (`pytest`, `vitest`, `playwright`) and security audits (`pip-audit`, `ruff`, `mypy`, `eslint`, `tsc`).
3. Verify Alembic migrations (`alembic upgrade head`).
4. Verify `/health` and `/ready` endpoints.

---

## 2. Docker Compose Production Stack

`docker-compose.yml` orchestrates 5 services with health checks and persistent volumes:
- `postgres` (`pgvector/pgvector:pg16`, persistent volume `postgres_data`, `pg_isready` health check)
- `redis` (`redis:7-alpine`, persistent volume `redis_data`, `redis-cli ping` health check)
- `backend` (FastAPI + Alembic migrations on startup, `/ready` health check)
- `worker` (Celery worker processing PDFs and embeddings asynchronously)
- `frontend` (Nginx serving built React bundle and proxying `/api/`, `/health`, `/ready`)

Launch locally with Docker:
```bash
docker compose up --build -d
docker compose ps
```

---

## 3. Backup & Recovery

- **PostgreSQL + pgvector Backup**:
  ```bash
  docker exec documind-postgres pg_dump -U documind -Fc documind > backup_$(date +%F).dump
  ```
- **PostgreSQL Restore**:
  ```bash
  docker exec -i documind-postgres pg_restore -U documind -d documind --clean < backup_YYYY-MM-DD.dump
  ```
- **Uploaded PDFs Volume**: Back up the `uploads_data` Docker volume alongside database dumps so `Document.storage_path` stays consistent with database records.

---

## 4. Cloud Hosting Recommendations

- **Single-VM / Coolify / Render / Railway / Fly.io**: Deploy `docker-compose.yml` directly or map `backend` + `worker` to Managed PostgreSQL (with `pgvector` enabled, e.g., Supabase/RDS/Neon) and Managed Redis (Upstash/Redis Cloud), serving `frontend/dist` via CDN or Nginx.
- Enable TLS termination (HTTPS via Caddy, Nginx + Certbot, or platform load balancer) before exposing public traffic.
