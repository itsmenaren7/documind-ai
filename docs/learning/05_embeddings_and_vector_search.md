# Module 05 — Embeddings & Vector Similarity Search

## 1. What We Built & Why It Matters
Keyword search fails when a user asks *"how fast is the database?"* while the PDF says *"query latency averaged 28 milliseconds"*. Embeddings map text into dense vectors in $\mathbb{R}^{d}$ so semantically close concepts sit near each other geometrically.

## 2. How It Works in DocuMind AI
- **Provider Interface (`backend/app/ai/providers.py`)**:
  - `GeminiEmbeddingProvider` (`text-embedding-004`)
  - `OpenAIEmbeddingProvider` (`text-embedding-3-small`)
  - `MockEmbeddingProvider` (word unigrams + bigrams + char 3-grams projected via signed BLAKE2b feature hashing into L2-normalized $\mathbb{R}^{384}$).
- **L2 Normalization**: When vectors $\mathbf{u}, \mathbf{v}$ have unit norm ($\|\mathbf{u}\|_2 = \|\mathbf{v}\|_2 = 1$), cosine similarity simplifies to the dot product: $\cos(\theta) = \mathbf{u} \cdot \mathbf{v}$.
- **Vector Retrieval (`backend/app/rag/vector_store.py`)**:
  - In PostgreSQL: uses `pgvector`'s cosine distance operator (`DocumentChunk.embedding.cosine_distance(query_embedding)`).
  - In SQLite local mode: runs exact NumPy dot products over tenant-filtered vectors.

## 3. Critical Insight: Similarity != Truth
A `0.88` cosine similarity means two texts share semantic/topical proximity—it does **not** guarantee factual truth or that the passage actually answers the user's question (e.g., `"Revenue did NOT grow 20%"` has high similarity to `"Did revenue grow 20%?"`).

---

## Hands-On Exercises
1. Use `MockEmbeddingProvider` in a Python shell to embed 3 sentences (2 related, 1 unrelated) and compute `cosine_similarity` using `app/rag/evaluator.py`.
2. Inspect `search_similar_chunks()` in `vector_store.py` and explain why `min_similarity` filtering matters.
3. Experiment with changing `RETRIEVAL_TOP_K` and `RETRIEVAL_MIN_SIMILARITY` in `.env` and observe how retrieval results change.

## Debugging Challenge
Suppose someone stores OpenAI `1536`-dimension embeddings in `DocumentChunk` when `EMBEDDING_DIMENSION=384` was used to create the database column, or mixes Gemini embeddings for indexing with Mock embeddings for querying. What two errors or silent retrieval failures occur?

## Technical Interview Questions
1. Explain cosine similarity vs Euclidean ($L_2$) distance for text embeddings. When are they equivalent?
2. Why must you use the **exact same embedding model** for both document indexing and query embedding?
3. What is the difference between exact nearest-neighbor search and approximate nearest-neighbor (ANN) indexes like HNSW or IVFFlat?
4. Why is presenting retrieval similarity as "factual confidence" misleading?
5. How does signed feature hashing (`MockEmbeddingProvider`) approximate semantic overlap without storing a vocabulary dictionary?
