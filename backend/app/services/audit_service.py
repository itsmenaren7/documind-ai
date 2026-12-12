"""Immutable audit trail service for security, authentication, and data events."""

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.entities import AuditLog


def record_audit_event(
    db: Session,
    *,
    action: str,
    resource_type: str,
    resource_id: str | None = None,
    actor_id: UUID | None = None,
    actor_email: str = "anonymous",
    actor_role: str = "anonymous",
    status: str = "success",
    ip_address: str = "-",
    details: dict | None = None,
    commit: bool = False,
) -> AuditLog:
    """Append an audit record without interrupting caller transaction unless requested."""
    entry = AuditLog(
        actor_id=actor_id,
        actor_email=actor_email,
        actor_role=actor_role,
        action=action,
        resource_type=resource_type,
        resource_id=resource_id,
        status=status,
        ip_address=ip_address,
        details_json=details or {},
    )
    db.add(entry)
    if commit:
        db.commit()
        db.refresh(entry)
    return entry


def list_audit_logs(
    db: Session,
    *,
    action_filter: str | None = None,
    status_filter: str | None = None,
    limit: int = 100,
    offset: int = 0,
) -> list[AuditLog]:
    stmt = select(AuditLog).order_by(AuditLog.created_at.desc())
    if action_filter:
        stmt = stmt.where(AuditLog.action.ilike(f"%{action_filter}%"))
    if status_filter:
        stmt = stmt.where(AuditLog.status == status_filter)
    stmt = stmt.offset(offset).limit(min(limit, 200))
    return list(db.execute(stmt).scalars().all())
