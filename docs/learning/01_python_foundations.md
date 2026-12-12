# Module 01 — Python Foundations in Production AI Systems

## 1. What We Built & Why It Matters
In a real AI platform, Python is not just for Jupyter notebooks—it powers configuration, security, concurrency, and typed data pipelines. In DocuMind AI, we used modern Python 3.12 features across `backend/app/core/` and `backend/app/document_processing/`.

## 2. Core Python Concepts Used in This Codebase

- **Type Hints & Unions (`|`)**: Every function uses PEP 604 unions (`str | None`, `list[UUID] | None`) so `mypy` catches bugs before runtime.
- **Dataclasses with `slots=True`**: See `ExtractedPage` and `ExtractionResult` in `backend/app/document_processing/extractor.py` and `TextChunk` in `chunker.py`. `slots=True` reduces memory overhead per chunk object.
- **Abstract Base Classes (`ABC` & `@abstractmethod`)**: See `EmbeddingProvider` and `LLMProvider` in `backend/app/ai/providers.py`. This lets us swap Gemini, OpenAI, and Mock providers without changing RAG business logic.
- **`ContextVar` for Async/Thread Safety**: See `request_id_ctx` in `backend/app/core/logging_config.py`. Unlike global variables, `ContextVar` isolates each HTTP request's `request_id` across concurrent async coroutines.
- **`@lru_cache` Singleton Settings**: `get_settings()` in `backend/app/core/config.py` avoids re-reading `.env` on every request while remaining testable via `get_settings.cache_clear()`.
- **Locks & Thread Safety**: `SlidingWindowRateLimiter` in `backend/app/core/security.py` uses `threading.Lock` and `collections.deque` to guard shared rate-limit state.

## 3. Common Errors & Debugging
- **`Mutable default argument` bugs**: Notice how ORM models and dataclasses use `field(default_factory=...)` instead of `= []` or `= {}`.
- **Circular imports**: Keeping `core/`, `models/`, `schemas/`, and `services/` layered cleanly prevents circular import errors.

---

## Hands-On Exercises
1. Add a `max_tokens_per_chunk` validator in `Settings` (`backend/app/core/config.py`) ensuring `chunk_size_chars` is between `200` and `4000`.
2. Write a small Python script using `dataclasses` and `abc.ABC` to add a new `WordCountEvaluator` class implementing a custom `evaluate()` method.
3. Inspect `request_id_ctx` in `logging_config.py` and write a unit test proving two simulated tasks setting different `request_id` values do not overwrite each other.

## Debugging Challenge
Suppose `SlidingWindowRateLimiter.check()` raises a `RuntimeError` or allows 121 requests instead of 120 when two threads call `check()` simultaneously without `with self._lock:`. Explain the race condition and verify how `self._lock` prevents it.

## Technical Interview Questions
1. Why do we use `@dataclass(slots=True)` instead of plain dictionaries for passing `ExtractedPage` and `TextChunk` between pipeline stages?
2. How does `ContextVar` differ from `threading.local()` in an async FastAPI application?
3. What is the purpose of `typing.Protocol` or `abc.ABC` in AI provider abstractions?
4. Why is `from functools import lru_cache` useful on `get_settings()`, and what trap does it create during unit testing?
5. How does `hashlib.blake2b` in `MockEmbeddingProvider` guarantee deterministic behavior across runs compared to Python's built-in `hash()`?
