"""Projects and Risk Intelligence API routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import User
from app.schemas.enterprise import (
    ProjectAnalyticsResponse,
    ProjectCreateRequest,
    ProjectResponse,
    ProjectUpdateRequest,
    RiskItemResponse,
    RiskUpdateRequest,
)
from app.services.auth_service import get_current_user
from app.services.project_service import (
    create_project,
    get_project_analytics,
    list_projects,
    list_risks,
    update_project,
    update_risk_status,
)

router = APIRouter(tags=["Projects & Risks"])


@router.post("/projects", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def new_project(
    payload: ProjectCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return create_project(
        db,
        user=current_user,
        name=payload.name,
        code=payload.code,
        sector=payload.sector,
        location=payload.location,
        description=payload.description,
    )


@router.get("/projects", response_model=list[ProjectResponse])
def get_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    return list_projects(db, user_id=current_user.id)


@router.patch("/projects/{project_id}", response_model=ProjectResponse)
def patch_project(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    return update_project(
        db,
        user=current_user,
        project_id=project_id,
        name=payload.name,
        status=payload.status,
        location=payload.location,
        description=payload.description,
    )


@router.get("/projects/{project_id}/analytics", response_model=ProjectAnalyticsResponse)
def project_analytics(
    project_id: UUID,
    include_ai_summary: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectAnalyticsResponse:
    return get_project_analytics(
        db,
        user_id=current_user.id,
        project_id=project_id,
        include_ai_summary=include_ai_summary,
    )


@router.get("/risks", response_model=list[RiskItemResponse])
def get_risks(
    project_id: UUID | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RiskItemResponse]:
    return list_risks(
        db,
        user_id=current_user.id,
        project_id=project_id,
        status_filter=status_filter,
    )


@router.patch("/risks/{risk_id}", response_model=RiskItemResponse)
def toggle_risk(
    risk_id: UUID,
    payload: RiskUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RiskItemResponse:
    return update_risk_status(
        db,
        user=current_user,
        risk_id=risk_id,
        new_status=payload.status,
    )
