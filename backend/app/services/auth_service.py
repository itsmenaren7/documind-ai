"""Authentication, RBAC enforcement, and user account management service."""

from collections.abc import Callable
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ValidationError,
)
from app.core.security import (
    VALID_ROLES,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)
from app.database.session import get_db
from app.models.entities import User
from app.services.audit_service import record_audit_event

bearer_scheme = HTTPBearer(auto_error=False)


def register_user(db: Session, *, email: str, full_name: str, password: str) -> User:
    normalized_email = email.strip().lower()
    existing = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if existing:
        raise ValidationError("An account with this email already exists.")

    total_users = int(db.execute(select(func.count(User.id))).scalar_one() or 0)
    assigned_role = "admin" if total_users == 0 else "researcher"

    user = User(
        email=normalized_email,
        full_name=full_name.strip(),
        hashed_password=hash_password(password),
        role=assigned_role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    record_audit_event(
        db,
        action="auth.register",
        resource_type="user",
        resource_id=str(user.id),
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        details={"assigned_role": assigned_role},
    )
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, *, email: str, password: str) -> tuple[User, str]:
    normalized_email = email.strip().lower()
    user = db.execute(select(User).where(User.email == normalized_email)).scalar_one_or_none()
    if not user or not verify_password(password, user.hashed_password):
        record_audit_event(
            db,
            action="auth.login_failed",
            resource_type="user",
            actor_email=normalized_email,
            status="denied",
            commit=True,
        )
        raise AuthenticationError("Invalid email or password.")
    if not user.is_active:
        record_audit_event(
            db,
            action="auth.login_disabled",
            resource_type="user",
            resource_id=str(user.id),
            actor_id=user.id,
            actor_email=user.email,
            actor_role=user.role,
            status="denied",
            commit=True,
        )
        raise AuthorizationError("User account is disabled.")
    token = create_access_token(user.id, {"email": user.email, "role": user.role})
    record_audit_event(
        db,
        action="auth.login",
        resource_type="user",
        resource_id=str(user.id),
        actor_id=user.id,
        actor_email=user.email,
        actor_role=user.role,
        commit=True,
    )
    return user, token


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise AuthenticationError("Missing bearer authentication token.")

    payload = decode_access_token(credentials.credentials)
    sub = payload.get("sub")
    if not sub:
        raise AuthenticationError("Invalid authentication token payload.")

    try:
        user_id = UUID(str(sub))
    except ValueError as exc:
        raise AuthenticationError("Invalid user identifier in token.") from exc

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise AuthenticationError("User not found or inactive.")
    return user


def require_roles(*allowed_roles: str) -> Callable[[User], User]:
    """FastAPI dependency factory enforcing RBAC roles."""

    def _checker(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_roles:
            allowed = ", ".join(allowed_roles)
            raise AuthorizationError(
                f"Role '{current_user.role}' lacks permission. Required: {allowed}."
            )
        return current_user

    return _checker


def list_all_users(db: Session) -> list[User]:
    return list(db.execute(select(User).order_by(User.created_at.desc())).scalars().all())


def update_user_access(
    db: Session,
    *,
    actor: User,
    target_user_id: UUID,
    role: str | None = None,
    is_active: bool | None = None,
) -> User:
    target = db.get(User, target_user_id)
    if target is None:
        raise NotFoundError("Target user not found.")
    if role is not None:
        if role not in VALID_ROLES:
            raise ValidationError(
                f"Invalid role '{role}'. Allowed: {', '.join(sorted(VALID_ROLES))}."
            )
        target.role = role
    if is_active is not None:
        if target.id == actor.id and not is_active:
            raise ValidationError("Administrators cannot deactivate their own active session.")
        target.is_active = is_active

    record_audit_event(
        db,
        action="user.access_updated",
        resource_type="user",
        resource_id=str(target.id),
        actor_id=actor.id,
        actor_email=actor.email,
        actor_role=actor.role,
        details={"role": target.role, "is_active": target.is_active},
    )
    db.commit()
    db.refresh(target)
    return target
