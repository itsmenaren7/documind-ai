"""Application configuration loaded safely from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings with production safety validations."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Application
    app_name: str = "DocuMind AI"
    app_env: Literal["development", "testing", "production"] = "development"
    debug: bool = False
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173"]
    )

    # Security & Authentication
    jwt_secret_key: str = "dev-only-insecure-secret-key-change-before-production-32chars"  # noqa: S105
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    rate_limit_requests_per_minute: int = 120

    # Database
    database_url: str = "sqlite:///./data/documind.db"

    # Background Tasks
    task_backend: Literal["local", "celery"] = "local"
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/0"
    celery_result_backend: str = "redis://localhost:6379/1"

    # Storage & Upload Limits
    upload_dir: str = "./data/uploads"
    max_upload_size_mb: int = 50
    max_files_per_upload: int = 10

    # RAG & Chunking
    chunk_size_chars: int = 1000
    chunk_overlap_chars: int = 200
    retrieval_top_k: int = 6
    retrieval_min_similarity: float = 0.15
    embedding_dimension: int = 384

    # AI Providers
    llm_provider: Literal["gemini", "openai", "mock"] = "mock"
    embedding_provider: Literal["gemini", "openai", "mock"] = "mock"

    gemini_api_key: str | None = None
    gemini_model: str = "gemini-3.5-flash-lite"
    gemini_embedding_model: str = "gemini-embedding-001"

    openai_api_key: str | None = None
    openai_model: str = "gpt-4o-mini"
    openai_embedding_model: str = "text-embedding-3-small"

    ai_request_timeout_seconds: float = 30.0
    ai_max_retries: int = 2

    @field_validator("chunk_overlap_chars")
    @classmethod
    def validate_overlap(cls, overlap: int, info) -> int:
        chunk_size = info.data.get("chunk_size_chars", 1000)
        if overlap < 0 or overlap >= chunk_size:
            raise ValueError("chunk_overlap_chars must be >= 0 and < chunk_size_chars")
        return overlap

    @model_validator(mode="after")
    def validate_production_constraints(self) -> "Settings":
        if self.app_env == "production":
            if self.llm_provider == "mock" or self.embedding_provider == "mock":
                raise ValueError(
                    "Mock AI providers are forbidden in production. "
                    "Configure LLM_PROVIDER and EMBEDDING_PROVIDER to gemini or openai."
                )
            if "CHANGE_ME" in self.jwt_secret_key or "dev-only" in self.jwt_secret_key:
                raise ValueError(
                    "JWT_SECRET_KEY must be set to a strong random secret in production."
                )
            if len(self.jwt_secret_key) < 32:
                raise ValueError("JWT_SECRET_KEY must be at least 32 characters in production.")
        return self

    @property
    def max_upload_size_bytes(self) -> int:
        return self.max_upload_size_mb * 1024 * 1024

    @property
    def upload_path(self) -> Path:
        path = Path(self.upload_dir).resolve()
        path.mkdir(parents=True, exist_ok=True)
        return path

    @property
    def is_postgres(self) -> bool:
        return self.database_url.startswith("postgresql")


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
