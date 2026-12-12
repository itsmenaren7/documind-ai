# DocuMind AI — API Integration Report

## 1. Preserved Existing Endpoints (`/api/v1`)
- `GET /health`, `GET /ready`
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `POST /documents/upload`, `GET /documents`, `GET /documents/{id}`, `GET /documents/{id}/chunks`, `DELETE /documents/{id}`
- `POST /research/search`, `POST /research/sessions`, `GET /research/sessions`, `GET /research/sessions/{id}`, `PATCH /research/sessions/{id}`, `POST /research/sessions/{id}/ask`
- `POST /compare`, `POST /reports/generate`, `GET /reports`, `GET /reports/{id}`, `GET /reports/{id}/export`
- `GET /dashboard/stats`, `GET /jobs`, `GET /jobs/{id}`, `GET /settings/runtime`

## 2. New & Extended Enterprise Endpoints
| Endpoint | Purpose | Auth / RBAC |
|---|---|---|
| `GET /api/v1/analytics/overview?days=14&project_id=` | Real SQL time-series processing, AI activity, format distribution, project & risk aggregations | Authenticated user |
| `POST/GET/PATCH /api/v1/projects`, `GET /projects/{id}/analytics` | Project workspace management, construction observations, AI brief | Authenticated user (tenant-scoped) |
| `GET /api/v1/risks`, `PATCH /api/v1/risks/{id}` | List extracted document risks & toggle `open` / `resolved` | Authenticated user (tenant-scoped) |
| `POST /api/v1/research/sessions/{id}/stream` | Server-Sent Events (SSE) incremental streaming of grounded RAG answers | Authenticated user |
| `POST /api/v1/research/sessions/{id}/regenerate`, `DELETE .../messages` | Regenerate last grounded answer or clear session messages | Authenticated user |
| `GET /api/v1/security/overview`, `POST /api/v1/security/run-checks` | Live 8-domain security probes & transparent score calculation | `POST` requires `admin` or `security_analyst` |
| `GET /api/v1/audit-logs` | Immutable audit trail of auth, upload, RBAC, security, export events | `admin`, `security_analyst`, `project_manager` |
| `GET /api/v1/users`, `PATCH /api/v1/users/{id}` | RBAC role assignment (`admin`, `project_manager`, `security_analyst`, `researcher`) & account activation | `admin` only |
| `GET /api/v1/reports/{id}/export?format=pdf\|csv\|markdown\|json` | Multi-format branded report downloads | Authenticated user (tenant-scoped) |

## 3. Data Integrity & Demo Policy Compliance
- All KPI cards, charts, security scores, and project analytics read directly from SQLAlchemy database queries.
- Historical comparison sparklines render **only** when `has_historical_data` is true across distinct dates.
- Security score excludes `needs_review` and `not_tested` checks from awarding pass points.
- Internal `storage_path` is never serialized in `DocumentResponse` or any API payload.
