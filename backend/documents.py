"""Safe multimodal document ingestion and text extraction (PDF, TXT, MD, CSV, JSON)."""
from __future__ import annotations

import csv
import io
import json
import re
from pathlib import Path
from typing import Any

MAX_DOCUMENT_BYTES = 5 * 1024 * 1024  # 5 MB
MAX_EXTRACTED_CHARS = 12_000

ALLOWED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".csv": "text/csv",
    ".json": "application/json",
}


class DocumentValidationError(ValueError):
    """Raised when an uploaded document fails type, size, or format checks."""


def _sanitize_text(text: str) -> str:
    text = text.replace("\x00", "")
    text = re.sub(r"\r\n?", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _extract_pdf_text_fallback(raw: bytes) -> tuple[str, int, list[str]]:
    """Best-effort PDF text extraction without mandatory heavy dependencies."""
    warnings: list[str] = []
    if not raw.startswith(b"%PDF-"):
        raise DocumentValidationError("File header is not a valid PDF document.")

    # Optional pypdf support if installed in the environment
    try:
        from pypdf import PdfReader  # type: ignore

        reader = PdfReader(io.BytesIO(raw))
        pages = [(page.extract_text() or "").strip() for page in reader.pages]
        joined = "\n\n".join(p for p in pages if p)
        if not joined:
            warnings.append("PDF appears scanned or image-only; no selectable text found.")
        return joined, max(1, len(reader.pages)), warnings
    except ImportError:
        pass
    except Exception as exc:
        warnings.append(f"Primary PDF parser failed ({exc.__class__.__name__}); used fallback scan.")

    # Lightweight literal-text fallback for simple text PDFs
    decoded = raw.decode("latin-1", errors="ignore")
    page_count = max(1, len(re.findall(r"/Type\s*/Page\b", decoded)))
    chunks = re.findall(r"\(([^()\\]{3,})\)\s*Tj", decoded)
    extracted = " ".join(chunk.strip() for chunk in chunks if chunk.strip())
    if not extracted:
        warnings.append(
            "Install `pypdf` for full PDF extraction, or upload TXT/MD/CSV/JSON for exact text."
        )
    return extracted, page_count, warnings


def parse_document(filename: str, content: bytes, content_type: str | None = None) -> dict[str, Any]:
    """Validate and extract structured text from a supported document."""
    safe_name = Path(filename or "document.txt").name
    ext = Path(safe_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            f"Unsupported document type '{ext or 'unknown'}'. Allowed: PDF, TXT, MD, CSV, JSON."
        )
    if not content:
        raise DocumentValidationError("Uploaded document is empty.")
    if len(content) > MAX_DOCUMENT_BYTES:
        raise DocumentValidationError("Document exceeds the 5 MB size limit.")

    warnings: list[str] = []
    page_count = 1
    canonical_mime = ALLOWED_EXTENSIONS[ext]

    if ext == ".pdf":
        raw_text, page_count, warnings = _extract_pdf_text_fallback(content)
    elif ext == ".csv":
        decoded = content.decode("utf-8", errors="replace")
        reader = csv.reader(io.StringIO(decoded))
        rows = [" | ".join(cell.strip() for cell in row) for row in list(reader)[:250]]
        raw_text = "\n".join(rows)
        if len(decoded.splitlines()) > 250:
            warnings.append("CSV preview truncated to the first 250 rows.")
    elif ext == ".json":
        decoded = content.decode("utf-8", errors="replace")
        try:
            parsed = json.loads(decoded)
            raw_text = json.dumps(parsed, indent=2, ensure_ascii=False)
        except json.JSONDecodeError as exc:
            raise DocumentValidationError(f"Invalid JSON document: {exc.msg}") from None
    else:
        raw_text = content.decode("utf-8", errors="replace")

    cleaned = _sanitize_text(raw_text)
    if len(cleaned) > MAX_EXTRACTED_CHARS:
        cleaned = cleaned[:MAX_EXTRACTED_CHARS]
        warnings.append(f"Extracted text truncated to {MAX_EXTRACTED_CHARS:,} characters.")

    words = cleaned.split()
    preview = cleaned[:400] + ("…" if len(cleaned) > 400 else "")

    return {
        "filename": safe_name,
        "mime_type": canonical_mime or (content_type or "application/octet-stream"),
        "size_bytes": len(content),
        "char_count": len(cleaned),
        "word_count": len(words),
        "page_count": page_count,
        "preview": preview,
        "extracted_text": cleaned,
        "warnings": warnings,
    }
