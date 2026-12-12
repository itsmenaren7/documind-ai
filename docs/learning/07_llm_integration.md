# Module 07 — LLM Provider Abstraction & Resilience

## 1. What We Built & Why It Matters
Tying your entire backend to one LLM vendor SDK is brittle. DocuMind AI isolates vendor APIs behind `LLMProvider` and `EmbeddingProvider` abstract base classes in `backend/app/ai/providers.py`, supporting Google Gemini (`google-genai`), OpenAI (`openai`), and a deterministic `MockLLMProvider` for automated CI tests.

## 2. Resilience Patterns Implemented
- **Timeouts**: `ai_request_timeout_seconds` prevents hanging worker threads on stalled upstream APIs.
- **Exponential Backoff Retries**: `GeminiLLMProvider` and `GeminiEmbeddingProvider` retry transient errors (`0.5 * 2**attempt` seconds) up to `ai_max_retries`.
- **Safe Error Mapping**: Upstream SDK exceptions (which might contain URLs or headers) are caught and raised as `AIProviderError`, returning HTTP `503` without leaking secrets.
- **No Silent Mock Fallback in Production**: `Settings.validate_production_constraints()` crashes startup if `APP_ENV=production` is paired with `mock` providers.

---

## Hands-On Exercises
1. Implement an `OllamaLLMProvider` subclass of `LLMProvider` using `httpx.post("http://localhost:11434/api/chat", ...)` with timeout handling.
2. Inspect `GeminiLLMProvider.generate()` and write a unit test mocking `self.client.models.generate_content` to verify retry behavior when the first call raises an exception.
3. Add token usage tracking (`usage` dictionary) into `ResearchMessage.retrieval_metadata_json`.

## Debugging Challenge
Your API works locally with `LLM_PROVIDER=mock`, passes all Pytest tests, and then crashes immediately on production Docker startup with `ValueError: Mock AI providers are forbidden in production.` Explain why this intentional fail-fast check is a feature, not a bug, and how to configure `.env` properly.

## Technical Interview Questions
1. Why is a deterministic mock provider essential for CI/CD pipelines even when you have a real API key?
2. Why should you NEVER silently fall back to a mock LLM response in production if the real LLM API times out?
3. Explain exponential backoff with jitter when handling HTTP `429 Too Many Requests` rate limits.
4. Why must API keys always live in environment variables (`.env` excluded from Git) rather than Python source files?
5. What happens if an LLM returns an empty string or malformed output, and how does `GeminiLLMProvider` handle it?
