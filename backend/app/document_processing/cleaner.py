"""Text cleaning and normalization for extracted PDF content."""

import re
import unicodedata

ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\ufeff]")
CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
HYPHEN_LINEBREAK_RE = re.compile(r"([A-Za-z0-9])-\s*\n\s*([A-Za-z0-9])")
MULTI_SPACE_RE = re.compile(r"[ \t]{2,}")
MULTI_NEWLINE_RE = re.compile(r"\n{3,}")


def clean_text(raw_text: str) -> str:
    """Normalize extracted PDF text while preserving paragraph breaks."""
    if not raw_text:
        return ""

    text = unicodedata.normalize("NFKC", raw_text)
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = ZERO_WIDTH_RE.sub("", text)
    text = CONTROL_CHARS_RE.sub("", text)
    text = HYPHEN_LINEBREAK_RE.sub(r"\1\2", text)

    lines = [MULTI_SPACE_RE.sub(" ", line).strip() for line in text.split("\n")]
    cleaned = "\n".join(lines)
    cleaned = MULTI_NEWLINE_RE.sub("\n\n", cleaned)
    return cleaned.strip()
