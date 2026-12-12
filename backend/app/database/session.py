"""Database engine, session factory, and initialization helpers."""

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.database.base import Base


def _create_engine_from_url(database_url: str) -> Engine:
    connect_args: dict = {}
    if database_url.startswith("sqlite"):
        connect_args = {"check_same_thread": False, "timeout": 30}
        db_file = database_url.replace("sqlite:///", "", 1)
        if db_file and db_file != ":memory:":
            Path(db_file).resolve().parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine(
        database_url,
        connect_args=connect_args,
        pool_pre_ping=True,
        future=True,
    )

    if database_url.startswith("sqlite"):

        @event.listens_for(engine, "connect")
        def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON;")
            cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.close()

    return engine


_settings = get_settings()
engine: Engine = _create_engine_from_url(_settings.database_url)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine, class_=Session)


def init_db(target_engine: Engine | None = None) -> None:
    """Create database tables (and pgvector extension when running on PostgreSQL)."""
    active_engine = target_engine or engine
    # Ensure all ORM models are registered on Base.metadata
    import app.models.entities  # noqa: F401

    if active_engine.dialect.name == "postgresql":
        with active_engine.begin() as conn:
            conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=active_engine)

    # Idempotent column upgrade for existing local SQLite dev databases
    if active_engine.dialect.name == "sqlite":
        with active_engine.begin() as conn:
            doc_cols = {
                row[1] for row in conn.execute(text("PRAGMA table_info(documents)")).fetchall()
            }
            if "project_id" not in doc_cols:
                conn.execute(text("ALTER TABLE documents ADD COLUMN project_id CHAR(32)"))
            if "file_format" not in doc_cols:
                conn.execute(
                    text("ALTER TABLE documents ADD COLUMN file_format VARCHAR(16) DEFAULT 'pdf'")
                )
            sess_cols = {
                row[1]
                for row in conn.execute(text("PRAGMA table_info(research_sessions)")).fetchall()
            }
            if "project_id" not in sess_cols:
                conn.execute(text("ALTER TABLE research_sessions ADD COLUMN project_id CHAR(32)"))
            rep_cols = {
                row[1] for row in conn.execute(text("PRAGMA table_info(reports)")).fetchall()
            }
            if "project_id" not in rep_cols:
                conn.execute(text("ALTER TABLE reports ADD COLUMN project_id CHAR(32)"))


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a scoped SQLAlchemy session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_database_health(target_engine: Engine | None = None) -> bool:
    """Verify database connectivity with a lightweight query."""
    active_engine = target_engine or engine
    try:
        with active_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False
