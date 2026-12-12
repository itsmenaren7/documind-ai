# Module 09 — AI Evaluation, Testing & Benchmarking

## 1. What We Built & Why It Matters
In AI engineering, "it looked good when I tried one question" is not verification. We built multi-layered verification across `backend/app/rag/evaluator.py` and `backend/tests/`:
- **Unit tests** (`tests/unit/`): Deterministic checks for extraction, chunking, security, embeddings, and citation filtering.
- **Integration tests** (`tests/integration/`): Full API -> Worker -> Vector Store -> RAG -> Comparison -> Report -> Tenant Isolation flow.
- **Performance benchmarks** (`tests/performance/`): Measured real baselines (ingestion, `/health`, `/research/search`).
- **Frontend & E2E tests** (`frontend/src/test/`, `frontend/e2e/`): Component behavior and real browser workflows.

## 2. RAG Metrics in `evaluator.py`
- **`recall_at_k`**: Fraction of expected domain keywords present in the top-K retrieved passages. If `recall_at_k` is low, the retriever failed—no LLM prompt tweak can fix missing context!
- **`citation_precision`**: Fraction of `[P#]` citations emitted by the LLM that actually exist in retrieved context (catches invented citations).
- **`grounded_term_coverage`**: Fraction of expected factual keywords reflected in the final answer.

---

## Hands-On Exercises
1. Create a 5-question golden evaluation JSON dataset for a sample PDF and write a pytest parameterized test running `evaluate_rag_response()` on all 5 questions.
2. Run `pytest --cov=app --cov-report=term-missing` and write one new unit test that increases coverage of `backend/app/rag/evaluator.py` from 88% to 100%.
3. Add a benchmark in `tests/performance/test_benchmarks.py` measuring `/api/v1/compare` latency on two 5-page PDFs.

## Debugging Challenge
Suppose your RAG evaluation shows `recall_at_k = 1.0`, `citation_precision = 1.0`, but `grounded_term_coverage = 0.25`. Where is the bottleneck—in the PDF extractor, the vector retriever, or the LLM prompt/synthesis stage? Explain how to diagnose it.

## Technical Interview Questions
1. Why must you separate **retrieval evaluation** (`recall_at_k`) from **generation evaluation** (`citation_precision`, faithfulness)?
2. Why is testing against `MockLLMProvider` + `MockEmbeddingProvider` still valuable for catching regressions in chunking, SQL filtering, and citation mapping?
3. What is the danger of chasing 100% test coverage by writing shallow assertions or mocking away the code under test?
4. How do you establish honest performance baselines rather than guessing latency numbers?
5. What is "LLM-as-a-Judge" evaluation, and what biases does it introduce compared to deterministic metrics?
