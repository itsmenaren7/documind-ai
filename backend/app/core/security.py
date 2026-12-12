"""Security utilities: password hashing, JWT, path guard, multi-format checks, rate limit."""

import hashlib
import re
import time
from collections import defaultdict, deque
from datetime import UTC, datetime, timedelta
from pathlib import Path
from threading import Lock
from uuid import UUID

import bcrypt
import jwt

from app.core.config import get_settings
from app.core.exceptions import AuthenticationError, RateLimitError, ValidationError

SAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")
PDF_MAGIC_HEADER = b"%PDF-"
ZIP_MAGIC_HEADER = b"PK\x03\x04"

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".xlsx"}
FORMAT_MIME_MAP = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
}
VALID_ROLES = {"admin", "project_manager", "security_analyst", "researcher"}


def hash_password(plain_password: str) -> str:
    """Hash a plaintext password using bcrypt."""
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plaintext password against a stored bcrypt hash."""
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(subject: str | UUID, extra_claims: dict | None = None) -> str:
    """Create a signed HS256 JWT access token."""
    settings = get_settings()
    now = datetime.now(UTC)
    expire = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload: dict = {
        "sub": str(subject),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    """Validate and decode a JWT access token."""
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.ExpiredSignatureError as exc:
        raise AuthenticationError("Access token has expired.") from exc
    except jwt.InvalidTokenError as exc:
        raise AuthenticationError("Invalid authentication credentials.") from exc


def sanitize_filename(filename: str) -> str:
    """Strip directory components and unsafe characters while preserving allowed extension."""
    base = Path(filename).name.strip()
    cleaned = SAFE_FILENAME_RE.sub("_", base).strip("._")
    if not cleaned:
        cleaned = "document.pdf"
    ext = Path(cleaned).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        cleaned = f"{cleaned}.pdf"
    return cleaned[:120]


def safe_resolve_path(base_dir: Path, relative_name: str) -> Path:
    """Resolve a path inside base_dir and reject any path traversal attempts."""
    base_resolved = base_dir.resolve()
    target = (base_resolved / relative_name).resolve()
    if base_resolved != target and base_resolved not in target.parents:
        raise ValidationError("Invalid file path: path traversal detected.")
    return target


def validate_document_bytes(content: bytes, filename: str, max_bytes: int) -> tuple[str, str, str]:
    """Validate extension, size, and magic header for PDF/DOCX/XLSX; return (sha256, fmt, mime)."""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            f"Unsupported file extension for '{filename}'. Allowed formats: PDF, DOCX, XLSX."
        )
    if not content:
        raise ValidationError(f"File '{filename}' is empty.")
    if len(content) > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise ValidationError(f"File '{filename}' exceeds the {max_mb} MB size limit.")

    fmt = ext.lstrip(".")
    if fmt == "pdf":
        if not content[:1024].lstrip().startswith(PDF_MAGIC_HEADER):
            raise ValidationError(
                f"File '{filename}' is not a valid PDF binary (missing %PDF- header)."
            )
    else:
        if not content.startswith(ZIP_MAGIC_HEADER):
            raise ValidationError(
                f"File '{filename}' is not a valid {fmt.upper()} container (invalid binary header)."
            )

    return hashlib.sha256(content).hexdigest(), fmt, FORMAT_MIME_MAP[fmt]


def validate_pdf_bytes(content: bytes, filename: str, max_bytes: int) -> str:
    """Backward-compatible PDF validator returning SHA-256 hex digest."""
    if Path(filename).suffix.lower() != ".pdf":
        raise ValidationError(
            f"Unsupported file extension for '{filename}'. Only PDF files are allowed."
        )
    sha256, _, _ = validate_document_bytes(content, filename, max_bytes)
    return sha256


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter keyed by client identifier."""

    def __init__(self, max_requests: int = 120, window_seconds: int = 60) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds
        with self._lock:
            bucket = self._buckets[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= self.max_requests:
                raise RateLimitError("Too many requests. Please wait and try again.")
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()
