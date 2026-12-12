"""Security Intelligence Center and Audit History API routes."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import User
from app.schemas.enterprise import (
    AuditLogResponse,
    SecurityOverviewResponse,
    SecurityRunResponse,
)
from app.services.audit_service import list_audit_logs
from app.services.auth_service import get_current_user, require_roles
from app.services.security_center_service import (
    get_security_overview,
    run_security_verification_suite,
)

router = APIRouter(tags=["Security & Audit"])


@router.get("/security/overview", response_model=SecurityOverviewResponse)
def security_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SecurityOverviewResponse:
    return get_security_overview(db)


@router.post("/security/run-checks", response_model=SecurityRunResponse)
def execute_security_checks(
    current_user: User = Depends(require_roles("admin", "security_analyst")),
    db: Session = Depends(get_db),
) -> SecurityRunResponse:
    run = run_security_verification_suite(db, actor=current_user)
    return SecurityRunResponse.model_validate(run)


@router.get("/audit-logs", response_model=list[AuditLogResponse])
def get_audit_logs(
    action: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(require_roles("admin", "security_analyst", "project_manager")),
    db: Session = Depends(get_db),
) -> list[AuditLogResponse]:
    logs = list_audit_logs(
        db,
        action_filter=action,
        status_filter=status_filter,
        limit=limit,
        offset=offset,
    )
    return [AuditLogResponse.model_validate(entry) for entry in logs]
