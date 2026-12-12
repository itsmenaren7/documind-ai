# DocuMind AI — RAG Pipeline Engineering

## 1. End-to-End Ingestion & Retrieval Flow

```mermaid
flowchart LR
    PDF["Uploaded PDF"] --> Val["Magic-Byte & Size Validation"]
    Val --> Extract["PyMuPDF Page Extractor"]
    Extract -->|Text < 35 chars & Images| OCR["Tesseract OCR Pathway"]
    Extract -->|Digital Text| Clean["NFKC & Hyphen Cleaner"]
    OCR --> Clean
    Clean --> Chunk["Boundary-Aware Chunker (1000 / 200)"]
    Chunk --> Embed["Dense Embedding Provider (384-d)"]
    Embed --> Store[("pgvector / Vector Store")]

    Query["User Question"] --> QEmbed["Query Embedding"]
    QEmbed --> Search["Cosine Similarity Search (owner + doc scope)"]
    Search -->|No chunks >= threshold| Refusal["Explicit Unavailable Response"]
    Search -->|Top-K Passages| Prompt["Untrusted-Data Prompt Builder"]
    Prompt --> LLM["Configured LLM Provider"]
    LLM --> Guard["Citation Filter & Guardrails"]
    Guard --> Output["Grounded Answer + Page Citations"]
```

---

## 2. Key Engineering Decisions

1. **Boundary-Aware Chunking (`backend/app/document_processing/chunker.py`)**:
   - Processes page-by-page so every chunk carries an exact `page_number`.
   - Uses configurable `CHUNK_SIZE_CHARS` (default `1000`) and `CHUNK_OVERLAP_CHARS` (default `200`).
   - Searches backward in the second half of the window for `\n\n`, `. `, `? `, `! `, `\n`, or `" "` before cutting, preserving complete sentences wherever possible.

2. **Real Dense Embeddings & Cosine Retrieval (`backend/app/ai/providers.py`, `backend/app/rag/vector_store.py`)**:
   - **Production**: Google Gemini (`text-embedding-004`) or OpenAI (`text-embedding-3-small`) outputting L2-normalized vectors.
   - **Tests / Offline Dev**: `MockEmbeddingProvider` projects word unigrams, bigrams, and character 3-grams via signed BLAKE2b feature hashing into unit-normalized $\mathbb{R}^{384}$ vectors, enabling real vector cosine similarity without external API cost.
   - **Production Safety**: `Settings.validate_production_constraints()` explicitly forbids `mock` providers when `APP_ENV=production`.

3. **Hallucination & Similarity Disambiguation**:
   - Minimum cosine similarity threshold (`RETRIEVAL_MIN_SIMILARITY=0.15`) prevents forcing irrelevant chunks into context.
   - `filter_valid_citations()` discards any bracketed `[P#]` citation ID invented by a model that was not actually in the retrieved passages.
   - Retrieval similarity scores are explicitly documented in the API schema and UI as **vector proximity, not guaranteed factual confidence**.

4. **AI Evaluation (`backend/app/rag/evaluator.py`)**:
   - Computes `recall_at_k` (expected terms present in retrieved passages), `citation_precision` (fraction of inline citations matching retrieved passage IDs), and `grounded_term_coverage`.
