"""Conversational AI research session, streaming, regeneration, and semantic search service."""

from uuid import UUID

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.ai.providers import get_embedding_provider
from app.core.config import get_settings
from app.core.exceptions import NotFoundError, ValidationError
from app.models.entities import Document, Project, ResearchMessage, ResearchSession
from app.rag.pipeline import answer_research_question, build_citations_from_chunks
from app.rag.vector_store import search_similar_chunks
from app.schemas.research import CitationItem


def _validate_owned_document_ids(db: Session, user_id: UUID, doc_ids: list[UUID]) -> list[UUID]:
    if not doc_ids:
        return []
    found = (
        db.execute(
            select(Document.id).where(Document.owner_id == user_id, Document.id.in_(doc_ids))
        )
        .scalars()
        .all()
    )
    if len(set(found)) != len(set(doc_ids)):
        raise ValidationError(
            "One or more selected documents do not exist or belong to another user."
        )
    return list(dict.fromkeys(doc_ids))


def create_research_session(
    db: Session,
    *,
    user_id: UUID,
    title: str,
    selected_document_ids: list[UUID],
    project_id: UUID | None = None,
) -> ResearchSession:
    valid_ids = _validate_owned_document_ids(db, user_id, selected_document_ids)
    if project_id is not None:
        proj = db.execute(
            select(Project).where(Project.id == project_id, Project.owner_id == user_id)
        ).scalar_one_or_none()
        if proj is None:
            raise ValidationError("Selected project was not found.")
    session = ResearchSession(
        owner_id=user_id,
        project_id=project_id,
        title=title.strip(),
        selected_document_ids=[str(d) for d in valid_ids],
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def list_research_sessions(db: Session, *, user_id: UUID) -> list[ResearchSession]:
    return list(
        db.execute(
            select(ResearchSession)
            .where(ResearchSession.owner_id == user_id)
            .order_by(ResearchSession.updated_at.desc())
        )
        .scalars()
        .all()
    )


def get_research_session(db: Session, *, user_id: UUID, session_id: UUID) -> ResearchSession:
    session = db.execute(
        select(ResearchSession).where(
            ResearchSession.id == session_id, ResearchSession.owner_id == user_id
        )
    ).scalar_one_or_none()
    if session is None:
        raise NotFoundError("Research session not found.")
    return session


def clear_session_messages(db: Session, *, user_id: UUID, session_id: UUID) -> ResearchSession:
    session = get_research_session(db, user_id=user_id, session_id=session_id)
    db.execute(delete(ResearchMessage).where(ResearchMessage.session_id == session.id))
    db.commit()
    db.refresh(session)
    return session


def ask_in_session(
    db: Session,
    *,
    user_id: UUID,
    session_id: UUID,
    question: str,
    override_document_ids: list[UUID] | None = None,
    mode: str = "analyst",
    top_k: int = 6,
) -> tuple[ResearchMessage, ResearchMessage]:
    session = get_research_session(db, user_id=user_id, session_id=session_id)

    if override_document_ids is not None:
        scoped_ids = _validate_owned_document_ids(db, user_id, override_document_ids)
        session.selected_document_ids = [str(d) for d in scoped_ids]
    else:
        scoped_ids = (
            [UUID(d) for d in session.selected_document_ids]
            if session.selected_document_ids
            else []
        )

    history = [(m.role, m.content) for m in session.messages]

    user_msg = ResearchMessage(
        session_id=session.id,
        role="user",
        content=question.strip(),
        citations_json=[],
        retrieval_metadata_json={"mode": mode},
    )
    db.add(user_msg)
    db.flush()

    answer_text, citations, meta = answer_research_question(
        db,
        owner_id=user_id,
        question=question.strip(),
        document_ids=scoped_ids or None,
        project_id=session.project_id,
        history=history,
        mode=mode,
        top_k=top_k,
    )

    assistant_msg = ResearchMessage(
        session_id=session.id,
        role="assistant",
        content=answer_text,
        citations_json=[c.model_dump(mode="json") for c in citations],
        retrieval_metadata_json=meta,
    )
    db.add(assistant_msg)

    if session.title == "New Research Session" and len(session.messages) <= 1:
        session.title = question.strip()[:80]

    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    return user_msg, assistant_msg


def regenerate_last_answer(
    db: Session, *, user_id: UUID, session_id: UUID, mode: str = "analyst", top_k: int = 6
) -> ResearchMessage:
    session = get_research_session(db, user_id=user_id, session_id=session_id)
    user_msgs = [m for m in session.messages if m.role == "user"]
    if not user_msgs:
        raise ValidationError("No user prompt exists in this session to regenerate.")
    last_question = user_msgs[-1].content
    scoped_ids = (
        [UUID(d) for d in session.selected_document_ids] if session.selected_document_ids else []
    )
    history = [(m.role, m.content) for m in session.messages[:-1]]
    answer_text, citations, meta = answer_research_question(
        db,
        owner_id=user_id,
        question=last_question,
        document_ids=scoped_ids or None,
        project_id=session.project_id,
        history=history,
        mode=mode,
        top_k=top_k,
    )
    assistant_msg = ResearchMessage(
        session_id=session.id,
        role="assistant",
        content=answer_text,
        citations_json=[c.model_dump(mode="json") for c in citations],
        retrieval_metadata_json={**meta, "regenerated": True},
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(assistant_msg)
    return assistant_msg


def semantic_search(
    db: Session,
    *,
    user_id: UUID,
    query: str,
    document_ids: list[UUID] | None = None,
    top_k: int = 6,
) -> list[CitationItem]:
    settings = get_settings()
    scoped = _validate_owned_document_ids(db, user_id, document_ids or []) if document_ids else None
    embedder = get_embedding_provider(settings)
    q_vec = embedder.embed_query(query)
    chunks = search_similar_chunks(
        db,
        owner_id=user_id,
        query_embedding=q_vec,
        document_ids=scoped,
        top_k=top_k,
        min_similarity=settings.retrieval_min_similarity,
    )
    _, citations = build_citations_from_chunks(chunks)
    return citations
