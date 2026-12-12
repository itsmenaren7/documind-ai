# Module 06 — Retrieval-Augmented Generation (RAG) Architecture

## 1. What We Built & Why It Matters
An LLM alone only knows its training data and invents answers when asked about private PDFs. RAG solves this by retrieving relevant passages from your indexed documents first and conditioning the LLM strictly on those passages (`backend/app/rag/pipeline.py`).

## 2. End-to-End Data Flow in `answer_research_question()`
1. Verify at least one `completed` document exists in the user's selected scope (`document_ids`).
2. Embed the user's question via `get_embedding_provider().embed_query(question)`.
3. Retrieve top-K chunks via `search_similar_chunks()` filtered by `owner_id` and `document_ids`.
4. If zero passages pass `retrieval_min_similarity`, return `"Information not found in the selected documents."` immediately—do **not** let the LLM guess!
5. Wrap retrieved passages with `[P1]..[Pn]` IDs (`build_citations_from_chunks`), scan for prompt-injection patterns, construct prompts (`build_rag_prompts`), and invoke `get_llm_provider().generate()`.
6. Filter cited `[P#]` IDs using `filter_valid_citations()` so fabricated passage IDs are stripped.

## 3. Why Multi-Turn History Matters
In `ask_in_session()` (`backend/app/services/research_service.py`), we pass the last 6 conversation turns into `build_rag_prompts()` so follow-up questions (*"Explain that second point simply"*) retain context.

---

## Hands-On Exercises
1. Trace `answer_research_question()` in `backend/app/rag/pipeline.py` and draw a sequence diagram showing what happens when a user asks about a topic NOT in their PDFs.
2. Add a `"bullet_points"` mode to `MODE_INSTRUCTIONS` (`prompts.py`) and expose it in `ResearchAskRequest` (`schemas/research.py`).
3. Inspect `compare_documents()` (`comparison_service.py`) and explain why it collects chunks per document instead of letting one very long document dominate all top-K slots.

## Debugging Challenge
Suppose a user uploads 2 documents: `contract_A.pdf` and `contract_B.pdf`, selects ONLY `contract_A.pdf` in the Research UI, yet asks a question answered only in `contract_B.pdf`. Trace `ask_in_session()` -> `answer_research_question()` -> `search_similar_chunks()` to confirm how document scoping prevents cross-document leakage.

## Technical Interview Questions
1. Why do we reject the query early when `search_similar_chunks()` returns an empty list instead of still calling the LLM?
2. How does `filter_valid_citations()` help mitigate citation hallucinations?
3. What problem occurs when one large document has 500 chunks and another has 5 chunks during multi-document comparison?
4. Why does `ResearchSession` store `selected_document_ids` separately from `ResearchMessage`?
5. Compare naive RAG with hybrid retrieval (vector + BM25) and reranking—when would you upgrade DocuMind AI to hybrid retrieval?
