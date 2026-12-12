"""AI research workspace, SSE streaming, regeneration, and semantic search API routes."""

import json
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.entities import User
from app.schemas.research import (
    ResearchAskRequest,
    ResearchMessageResponse,
    ResearchSessionCreate,
    ResearchSessionResponse,
    ResearchSessionUpdate,
    SemanticSearchRequest,
    SemanticSearchResponse,
)
from app.services.auth_service import get_current_user
from app.services.research_service import (
    ask_in_session,
    clear_session_messages,
    create_research_session,
    get_research_session,
    list_research_sessions,
    regenerate_last_answer,
    semantic_search,
)

router = APIRouter(prefix="/research", tags=["AI Research"])


@router.post("/search", response_model=SemanticSearchResponse)
def search_documents(
    payload: SemanticSearchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SemanticSearchResponse:
    results = semantic_search(
        db,
        user_id=current_user.id,
        query=payload.query,
        document_ids=payload.document_ids,
        top_k=payload.top_k,
    )
    return SemanticSearchResponse(query=payload.query, results=results, total_found=len(results))


@router.post(
    "/sessions", response_model=ResearchSessionResponse, status_code=status.HTTP_201_CREATED
)
def new_session(
    payload: ResearchSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchSessionResponse:
    session = create_research_session(
        db,
        user_id=current_user.id,
        title=payload.title,
        selected_document_ids=payload.selected_document_ids,
        project_id=payload.project_id,
    )
    return ResearchSessionResponse.model_validate(session)


@router.get("/sessions", response_model=list[ResearchSessionResponse])
def get_sessions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ResearchSessionResponse]:
    sessions = list_research_sessions(db, user_id=current_user.id)
    return [ResearchSessionResponse.model_validate(s) for s in sessions]


@router.get("/sessions/{session_id}", response_model=ResearchSessionResponse)
def get_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchSessionResponse:
    session = get_research_session(db, user_id=current_user.id, session_id=session_id)
    return ResearchSessionResponse.model_validate(session)


@router.patch("/sessions/{session_id}", response_model=ResearchSessionResponse)
def update_session(
    session_id: UUID,
    payload: ResearchSessionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchSessionResponse:
    session = get_research_session(db, user_id=current_user.id, session_id=session_id)
    if payload.title is not None:
        session.title = payload.title.strip()
    if payload.selected_document_ids is not None:
        session.selected_document_ids = [str(d) for d in payload.selected_document_ids]
    db.commit()
    db.refresh(session)
    return ResearchSessionResponse.model_validate(session)


@router.delete("/sessions/{session_id}/messages", response_model=ResearchSessionResponse)
def clear_messages(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchSessionResponse:
    session = clear_session_messages(db, user_id=current_user.id, session_id=session_id)
    return ResearchSessionResponse.model_validate(session)


@router.post("/sessions/{session_id}/ask", response_model=ResearchMessageResponse)
def ask_question(
    session_id: UUID,
    payload: ResearchAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchMessageResponse:
    _, assistant_msg = ask_in_session(
        db,
        user_id=current_user.id,
        session_id=session_id,
        question=payload.question,
        override_document_ids=payload.document_ids,
        mode=payload.mode,
        top_k=payload.top_k,
    )
    return ResearchMessageResponse.model_validate(assistant_msg)


@router.post("/sessions/{session_id}/stream")
def stream_question(
    session_id: UUID,
    payload: ResearchAskRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StreamingResponse:
    """Stream a grounded AI response in incremental Server-Sent Events chunks."""
    _, assistant_msg = ask_in_session(
        db,
        user_id=current_user.id,
        session_id=session_id,
        question=payload.question,
        override_document_ids=payload.document_ids,
        mode=payload.mode,
        top_k=payload.top_k,
    )
    serialized = ResearchMessageResponse.model_validate(assistant_msg).model_dump(mode="json")

    def _event_gen():
        words = assistant_msg.content.split(" ")
        batch_size = 5
        for i in range(0, len(words), batch_size):
            chunk_text = (" " if i > 0 else "") + " ".join(words[i : i + batch_size])
            yield f"data: {json.dumps({'type': 'delta', 'text': chunk_text})}\n\n"
        yield f"data: {json.dumps({'type': 'done', 'message': serialized})}\n\n"

    return StreamingResponse(_event_gen(), media_type="text/event-stream")


@router.post("/sessions/{session_id}/regenerate", response_model=ResearchMessageResponse)
def regenerate_answer(
    session_id: UUID,
    mode: str = Query(default="analyst"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResearchMessageResponse:
    msg = regenerate_last_answer(db, user_id=current_user.id, session_id=session_id, mode=mode)
    return ResearchMessageResponse.model_validate(msg)
