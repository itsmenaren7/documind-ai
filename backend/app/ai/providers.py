"""Configurable LLM and Embedding providers with retries, timeouts, and deterministic test mocks."""

import hashlib
import logging
import math
import re
import time
from abc import ABC, abstractmethod
from dataclasses import dataclass

import numpy as np

from app.core.config import Settings, get_settings
from app.core.exceptions import AIProviderError

logger = logging.getLogger(__name__)

TOKEN_RE = re.compile(r"[a-z0-9]{2,}")
RETRY_IN_RE = re.compile(r"retry\s+in\s+(\d+(?:\.\d+)?)s", re.IGNORECASE)
RETRY_DELAY_RE = re.compile(r"['\"]retryDelay['\"]\s*:\s*['\"](\d+)s['\"]", re.IGNORECASE)


def _compute_backoff_seconds(exc: Exception, attempt: int) -> float:
    """Respect provider rate-limit retry hints (429 RESOURCE_EXHAUSTED) up to 30s."""
    msg = str(exc)
    is_rate_limit = "429" in msg or "RESOURCE_EXHAUSTED" in msg
    hint = RETRY_IN_RE.search(msg) or RETRY_DELAY_RE.search(msg)
    if hint:
        return min(30.0, max(1.0, float(hint.group(1)) + 1.0))
    if is_rate_limit:
        return min(25.0, 5.0 * (attempt + 1))
    return float(0.5 * (2**attempt))
PASSAGE_BLOCK_RE = re.compile(
    r'<source_passage\s+id="(?P<pid>[^"]+)"\s+doc="(?P<doc>[^"]+)"\s+page="(?P<page>[^"]+)">\s*(?P<body>.*?)\s*</source_passage>',
    re.DOTALL,
)


@dataclass(slots=True)
class LLMResult:
    text: str
    provider: str
    model: str
    usage: dict[str, int]


class EmbeddingProvider(ABC):
    """Abstract interface for dense text embedding generation."""

    provider_name: str
    model_name: str
    dimension: int

    @abstractmethod
    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Return L2-normalized embedding vectors for a list of texts."""

    def embed_query(self, text: str) -> list[float]:
        vectors = self.embed_texts([text])
        return vectors[0]


class LLMProvider(ABC):
    """Abstract interface for chat/analyst LLM completions."""

    provider_name: str
    model_name: str

    @abstractmethod
    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.1,
        max_tokens: int = 1600,
    ) -> LLMResult:
        """Generate a completion grounded in the provided prompt."""

    def health_check(self) -> dict[str, object]:
        return {
            "provider": self.provider_name,
            "model": self.model_name,
            "configured": True,
        }


class MockEmbeddingProvider(EmbeddingProvider):
    """Deterministic feature-hashed dense embedding provider for offline dev and automated tests."""

    provider_name = "mock"
    model_name = "deterministic-feature-hash-384"

    def __init__(self, dimension: int = 384) -> None:
        self.dimension = dimension

    def _embed_one(self, text: str) -> list[float]:
        vec = np.zeros(self.dimension, dtype=np.float32)
        lowered = text.lower()
        tokens = TOKEN_RE.findall(lowered)

        features: list[tuple[str, float]] = []
        for tok in tokens:
            features.append((f"w:{tok}", 1.5))
            if len(tok) >= 4:
                for i in range(len(tok) - 2):
                    features.append((f"c:{tok[i : i + 3]}", 0.5))
        for i in range(len(tokens) - 1):
            features.append((f"b:{tokens[i]}_{tokens[i + 1]}", 1.2))

        if not features:
            vec[0] = 1.0
            return vec.tolist()

        for feat, weight in features:
            digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
            raw_int = int.from_bytes(digest, "little")
            idx = raw_int % self.dimension
            sign = 1.0 if ((raw_int >> 63) & 1) == 0 else -1.0
            vec[idx] += sign * weight

        norm = float(np.linalg.norm(vec))
        if norm > 0:
            vec /= norm
        return [round(float(x), 6) for x in vec]

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        return [self._embed_one(t) for t in texts]


class MockLLMProvider(LLMProvider):
    """Deterministic grounded mock LLM for testing RAG, comparison, and report pipelines."""

    provider_name = "mock"
    model_name = "deterministic-rag-analyst-v1"

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.1,
        max_tokens: int = 1600,
    ) -> LLMResult:
        passages = [
            {
                "id": m.group("pid"),
                "doc": m.group("doc"),
                "page": m.group("page"),
                "body": m.group("body").strip(),
            }
            for m in PASSAGE_BLOCK_RE.finditer(user_prompt)
        ]

        if not passages:
            return LLMResult(
                text=(
                    "Information not found in the selected documents. "
                    "No matching document passages were retrieved to answer this request."
                ),
                provider=self.provider_name,
                model=self.model_name,
                usage={"prompt_tokens": len(user_prompt) // 4, "completion_tokens": 24},
            )

        lower_sys = system_prompt.lower()
        if "compare" in lower_sys or "comparison" in lower_sys:
            text = self._synthesize_comparison(passages)
        elif "structured report" in lower_sys or "report type:" in user_prompt.lower():
            text = self._synthesize_report(user_prompt, passages)
        else:
            text = self._synthesize_answer(user_prompt, passages)

        return LLMResult(
            text=text,
            provider=self.provider_name,
            model=self.model_name,
            usage={
                "prompt_tokens": max(1, (len(system_prompt) + len(user_prompt)) // 4),
                "completion_tokens": max(1, len(text) // 4),
            },
        )

    @staticmethod
    def _extract_query_terms(user_prompt: str) -> set[str]:
        question_match = re.search(r"User Question:\s*(.+?)(?:\n|$)", user_prompt, re.IGNORECASE)
        query_text = question_match.group(1) if question_match else user_prompt[:300]
        stop = {
            "what",
            "where",
            "when",
            "which",
            "that",
            "this",
            "with",
            "from",
            "about",
            "does",
            "have",
            "into",
        }
        return {t for t in TOKEN_RE.findall(query_text.lower()) if t not in stop and len(t) > 2}

    def _synthesize_answer(self, user_prompt: str, passages: list[dict[str, str]]) -> str:
        query_terms = self._extract_query_terms(user_prompt)
        scored_sentences: list[tuple[int, dict[str, str], str]] = []

        for p in passages:
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", p["body"]) if s.strip()]
            for sent in sentences[:6]:
                sent_tokens = set(TOKEN_RE.findall(sent.lower()))
                overlap = len(query_terms & sent_tokens)
                scored_sentences.append((overlap, p, sent))

        scored_sentences.sort(key=lambda item: item[0], reverse=True)
        selected = [item for item in scored_sentences if item[0] > 0][:4]
        if (
            not selected
            and "summary" not in user_prompt.lower()
            and "explain" not in user_prompt.lower()
        ):
            return (
                "The retrieved passages do not contain clear evidence answering that specific "
                "question. Closest inspected source: "
                f"[{passages[0]['id']}] ({passages[0]['doc']}, p. {passages[0]['page']})."
            )
        if not selected:
            selected = scored_sentences[:3]

        lines = ["Based on the retrieved document evidence:"]
        for _, p, sent in selected:
            lines.append(f"- {sent} [{p['id']}]")

        cited_ids = ", ".join(dict.fromkeys(f"[{item[1]['id']}]" for item in selected))
        lines.append(f"\nGrounded references used: {cited_ids}.")
        return "\n".join(lines)

    def _synthesize_comparison(self, passages: list[dict[str, str]]) -> str:
        by_doc: dict[str, list[dict[str, str]]] = {}
        for p in passages:
            by_doc.setdefault(p["doc"], []).append(p)

        docs = list(by_doc.keys())
        lines = [f"## Cross-Document Comparison ({len(docs)} documents)"]
        lines.append("\n### Document Coverage & Key Statements")
        for doc in docs:
            p = by_doc[doc][0]
            first_sent = p["body"].split(".")[0].strip()
            lines.append(f"- **{doc}** (p. {p['page']}): {first_sent}. [{p['id']}]")

        lines.append("\n### Observed Similarities & Differences")
        if len(docs) >= 2:
            p1 = by_doc[docs[0]][0]
            p2 = by_doc[docs[1]][0]
            t1 = set(TOKEN_RE.findall(p1["body"].lower()))
            t2 = set(TOKEN_RE.findall(p2["body"].lower()))
            shared = sorted((t1 & t2) - {"the", "and", "for", "with", "that", "this"})[:8]
            overlap_label = ", ".join(shared) if shared else "Limited lexical overlap"
            lines.append(f"- **Shared topics**: {overlap_label} [{p1['id']}, {p2['id']}].")
            lines.append(
                f'- **Distinct emphasis**: {docs[0]} highlights "{p1["body"][:110]}..." '
                f"[{p1['id']}], "
                f'whereas {docs[1]} states "{p2["body"][:110]}..." [{p2["id"]}].'
            )
        return "\n".join(lines)

    def _synthesize_report(self, user_prompt: str, passages: list[dict[str, str]]) -> str:
        title_match = re.search(r"Report Type:\s*(.+)", user_prompt)
        rtype = title_match.group(1).strip() if title_match else "Research Report"
        lines = [f"# {rtype}", "\n## Evidence Summary"]
        for p in passages[:5]:
            snippet = p["body"][:220].replace("\n", " ").strip()
            lines.append(f"- **{p['doc']} (Page {p['page']})**: {snippet} [{p['id']}]")
        lines.append("\n## Source Verification")
        lines.append("All findings above are strictly grounded in the cited document passages.")
        return "\n".join(lines)


class GeminiEmbeddingProvider(EmbeddingProvider):
    """Google Gemini Embeddings provider using google-genai SDK."""

    provider_name = "gemini"

    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_api_key or "YOUR_" in settings.gemini_api_key:
            raise AIProviderError("GEMINI_API_KEY is not configured.")
        from google import genai

        self.client = genai.Client(api_key=settings.gemini_api_key)
        self.model_name = settings.gemini_embedding_model
        self.dimension = settings.embedding_dimension
        self.max_retries = settings.ai_max_retries

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        from google.genai import types

        last_exc: Exception | None = None
        max_attempts = max(self.max_retries + 1, 4)
        for attempt in range(max_attempts):
            try:
                response = self.client.models.embed_content(
                    model=self.model_name,
                    contents=list(texts),  # type: ignore[arg-type]
                    config=types.EmbedContentConfig(output_dimensionality=self.dimension),
                )
                vectors: list[list[float]] = []
                for emb in response.embeddings or []:
                    arr = np.array(emb.values, dtype=np.float32)
                    norm = float(np.linalg.norm(arr))
                    if norm > 0:
                        arr /= norm
                    vectors.append(arr.tolist())
                return vectors
            except Exception as exc:
                last_exc = exc
                is_rate_limit = "429" in str(exc) or "RESOURCE_EXHAUSTED" in str(exc)
                if attempt < (max_attempts - 1 if is_rate_limit else self.max_retries):
                    wait_s = _compute_backoff_seconds(exc, attempt)
                    logger.warning(
                        "Gemini embedding attempt %d hit transient error (%s); retrying in %.1fs",
                        attempt + 1,
                        "rate_limit" if is_rate_limit else type(exc).__name__,
                        wait_s,
                    )
                    time.sleep(wait_s)
                    continue
                break
        raise AIProviderError("Gemini embedding generation failed.") from last_exc


class GeminiLLMProvider(LLMProvider):
    """Google Gemini LLM provider using google-genai SDK."""

    provider_name = "gemini"

    def __init__(self, settings: Settings) -> None:
        if not settings.gemini_api_key or "YOUR_" in settings.gemini_api_key:
            raise AIProviderError("GEMINI_API_KEY is not configured.")
        from google import genai

        self.client = genai.Client(api_key=settings.gemini_api_key)
        self.model_name = settings.gemini_model
        self.max_retries = settings.ai_max_retries

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.1,
        max_tokens: int = 1600,
    ) -> LLMResult:
        from google.genai import types

        last_exc: Exception | None = None
        for attempt in range(self.max_retries + 1):
            try:
                resp = self.client.models.generate_content(
                    model=self.model_name,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=temperature,
                        max_output_tokens=max_tokens,
                    ),
                )
                text = (resp.text or "").strip()
                if not text:
                    raise AIProviderError("Gemini returned an empty response.")
                return LLMResult(
                    text=text,
                    provider=self.provider_name,
                    model=self.model_name,
                    usage={"prompt_tokens": 0, "completion_tokens": 0},
                )
            except AIProviderError:
                raise
            except Exception as exc:
                last_exc = exc
                is_rate_limit = "429" in str(exc) or "RESOURCE_EXHAUSTED" in str(exc)
                if attempt < (self.max_retries if not is_rate_limit else max(self.max_retries, 3)):
                    time.sleep(_compute_backoff_seconds(exc, attempt))
                    continue
                break
        raise AIProviderError("Gemini LLM request failed or timed out.") from last_exc


class OpenAIEmbeddingProvider(EmbeddingProvider):
    """OpenAI Embeddings provider."""

    provider_name = "openai"

    def __init__(self, settings: Settings) -> None:
        if not settings.openai_api_key or "YOUR_" in settings.openai_api_key:
            raise AIProviderError("OPENAI_API_KEY is not configured.")
        from openai import OpenAI

        self.client = OpenAI(
            api_key=settings.openai_api_key,
            timeout=settings.ai_request_timeout_seconds,
            max_retries=settings.ai_max_retries,
        )
        self.model_name = settings.openai_embedding_model
        self.dimension = settings.embedding_dimension

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        try:
            resp = self.client.embeddings.create(
                model=self.model_name,
                input=texts,
                dimensions=self.dimension,
            )
            vectors: list[list[float]] = []
            for item in resp.data:
                arr = np.array(item.embedding, dtype=np.float32)
                norm = float(np.linalg.norm(arr))
                if norm > 0 and not math.isclose(norm, 1.0, rel_tol=1e-3):
                    arr /= norm
                vectors.append(arr.tolist())
            return vectors
        except Exception as exc:
            raise AIProviderError("OpenAI embedding request failed.") from exc


class OpenAILLMProvider(LLMProvider):
    """OpenAI Chat Completions LLM provider."""

    provider_name = "openai"

    def __init__(self, settings: Settings) -> None:
        if not settings.openai_api_key or "YOUR_" in settings.openai_api_key:
            raise AIProviderError("OPENAI_API_KEY is not configured.")
        from openai import OpenAI

        self.client = OpenAI(
            api_key=settings.openai_api_key,
            timeout=settings.ai_request_timeout_seconds,
            max_retries=settings.ai_max_retries,
        )
        self.model_name = settings.openai_model

    def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        *,
        temperature: float = 0.1,
        max_tokens: int = 1600,
    ) -> LLMResult:
        try:
            resp = self.client.chat.completions.create(
                model=self.model_name,
                temperature=temperature,
                max_tokens=max_tokens,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            )
            content = (resp.choices[0].message.content or "").strip()
            if not content:
                raise AIProviderError("OpenAI returned an empty completion.")
            usage = {
                "prompt_tokens": int(getattr(resp.usage, "prompt_tokens", 0) or 0),
                "completion_tokens": int(getattr(resp.usage, "completion_tokens", 0) or 0),
            }
            return LLMResult(
                text=content,
                provider=self.provider_name,
                model=self.model_name,
                usage=usage,
            )
        except AIProviderError:
            raise
        except Exception as exc:
            raise AIProviderError("OpenAI LLM request failed.") from exc


def get_embedding_provider(settings: Settings | None = None) -> EmbeddingProvider:
    cfg = settings or get_settings()
    if cfg.embedding_provider == "gemini":
        return GeminiEmbeddingProvider(cfg)
    if cfg.embedding_provider == "openai":
        return OpenAIEmbeddingProvider(cfg)
    if cfg.app_env == "production":
        raise AIProviderError("Mock embedding provider cannot be used in production.")
    return MockEmbeddingProvider(dimension=cfg.embedding_dimension)


def get_llm_provider(settings: Settings | None = None) -> LLMProvider:
    cfg = settings or get_settings()
    if cfg.llm_provider == "gemini":
        return GeminiLLMProvider(cfg)
    if cfg.llm_provider == "openai":
        return OpenAILLMProvider(cfg)
    if cfg.app_env == "production":
        raise AIProviderError("Mock LLM provider cannot be used in production.")
    return MockLLMProvider()
