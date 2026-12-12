# Module 03 — Database Architecture, SQLAlchemy & pgvector

## 1. What We Built & Why It Matters
AI applications still rely heavily on relational integrity: users own documents, documents own chunks and background jobs, and research sessions own messages. We use **SQLAlchemy 2.0** ORM (`backend/app/models/entities.py`), **Alembic** migrations (`backend/alembic/`), and **PostgreSQL + pgvector** (`backend/app/database/base.py`).

## 2. Key Concepts
- **Declarative ORM & `Mapped` Types**: Modern SQLAlchemy 2.0 typing catches column/relationship mismatches statically with `mypy`.
- **Cross-Dialect `TypeDecorator`**: `EmbeddingVectorType` in `backend/app/database/base.py` compiles to `VECTOR(384)` on PostgreSQL and JSON `Text` on SQLite so one model works everywhere.
- **Cascading Deletes & Foreign Keys**: `ondelete="CASCADE"` ensures deleting a `Document` cleans up all `DocumentChunk` rows automatically.
- **Tenant Isolation**: Every query filters by `owner_id == current_user.id`, backed by composite index `ix_chunks_owner_doc_page`.

## 3. Common Errors & Debugging
- **`SQLite database is locked`**: Happens under concurrent writes if `WAL` mode and `timeout` are missing (`session.py` sets `PRAGMA journal_mode=WAL` and `timeout=30`).
- **Missing pgvector extension**: PostgreSQL requires `CREATE EXTENSION IF NOT EXISTS vector` before creating `VECTOR` columns.

---

## Hands-On Exercises
1. Read `backend/alembic/versions/0001_initial_schema.py` and trace why `CREATE INDEX ix_document_chunks_embedding_hnsw` is wrapped in `if bind.dialect.name == "postgresql":`.
2. Add a `tags_json` column to `Document` in `entities.py` and draft the corresponding Alembic `upgrade()` and `downgrade()` functions.
3. Write a SQLAlchemy query using `select()` and `func.count()` to count how many `completed` chunks exist per document for a given `owner_id`.

## Debugging Challenge
Suppose a developer deletes a `Document` in `delete_user_document()` (`document_service.py`) without checking `Document.owner_id == user_id`. What security vulnerability does that create, and why is returning `404` instead of `403` often preferred for cross-tenant lookups?

## Technical Interview Questions
1. What is the difference between `flush()` and `commit()` in SQLAlchemy?
2. Why do we use `UUID` primary keys instead of sequential auto-incrementing integers in multi-tenant APIs?
3. How does an HNSW index in `pgvector` differ from a brute-force exact nearest-neighbor scan?
4. Why must `PRAGMA foreign_keys=ON;` be set per SQLite connection?
5. How do Alembic migrations protect production databases compared to `Base.metadata.create_all()`?
