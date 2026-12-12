# DocuMind AI — Database Design

## 1. Overview

DocuMind AI uses **PostgreSQL 16 + `pgvector`** as its primary relational + vector database in production/Docker, and a clean SQLAlchemy `TypeDecorator` (`EmbeddingVectorType`) so local Windows development and isolated unit/integration tests can run on **SQLite** with persistent dense embeddings and exact NumPy cosine similarity without altering ORM models.

---

## 2. Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ documents : owns
    users ||--o{ document_chunks : owns
    users ||--o{ background_jobs : triggers
    users ||--o{ research_sessions : creates
    users ||--o{ reports : generates
    documents ||--o{ document_chunks : splits_into
    documents ||--o{ background_jobs : tracked_by
    research_sessions ||--o{ research_messages : contains

    users {
        uuid id PK
        string email UK
        string full_name
        string hashed_password
        string role
        boolean is_active
        datetime created_at
    }
    documents {
        uuid id PK
        uuid owner_id FK
        string filename
        string original_filename
        string storage_path
        string sha256_hash
        int file_size_bytes
        int page_count
        boolean is_scanned
        boolean ocr_applied
        string status
        text error_message
        jsonb metadata_json
    }
    document_chunks {
        uuid id PK
        uuid document_id FK
        uuid owner_id FK
        int chunk_index
        int page_number
        text content
        int token_estimate
        int char_start
        int char_end
        vector_384 embedding
    }
    background_jobs {
        uuid id PK
        uuid owner_id FK
        uuid document_id FK
        string job_type
        string status
        int progress_pct
        text result_summary
        text error_message
    }
    research_sessions {
        uuid id PK
        uuid owner_id FK
        string title
        jsonb selected_document_ids
    }
    research_messages {
        uuid id PK
        uuid session_id FK
        string role
        text content
        jsonb citations_json
        jsonb retrieval_metadata_json
    }
    reports {
        uuid id PK
        uuid owner_id FK
        string report_type
        string title
        jsonb source_document_ids
        text content_markdown
        jsonb structured_data_json
    }
```

---

## 3. Indexing & Migration Strategy

- **Migrations**: Managed via **Alembic** (`backend/alembic/versions/0001_initial_schema.py`).
- **pgvector Extension**: Enabled automatically (`CREATE EXTENSION IF NOT EXISTS vector`).
- **HNSW Vector Index**: `CREATE INDEX ix_document_chunks_embedding_hnsw ON document_chunks USING hnsw (embedding vector_cosine_ops)` accelerates approximate nearest-neighbor cosine distance (`<=>`) queries in PostgreSQL.
- **Tenant Isolation Composite Index**: `ix_chunks_owner_doc_page (owner_id, document_id, page_number)` ensures retrieval queries filter directly by `owner_id` before scoring.
