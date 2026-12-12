"""RBAC-protected User Management API routes."""

from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import User
from app.schemas.auth import UserResponse
from app.schemas.enterprise import UserAccessUpdateRequest
from app.services.auth_service import list_all_users, require_roles, update_user_access

router = APIRouter(prefix="/users", tags=["User Management"])


@router.get("", response_model=list[UserResponse])
def get_users(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> list[UserResponse]:
    users = list_all_users(db)
    return [UserResponse.model_validate(u) for u in users]


@router.patch("/{user_id}", response_model=UserResponse)
def patch_user_access(
    user_id: UUID,
    payload: UserAccessUpdateRequest,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
) -> UserResponse:
    updated = update_user_access(
        db,
        actor=current_user,
        target_user_id=user_id,
        role=payload.role,
        is_active=payload.is_active,
    )
    return UserResponse.model_validate(updated)
