"""PDF validation, text extraction, chapter/TOC parsing, and scanned-PDF OCR fallback."""

from dataclasses import dataclass, field
import logging
from typing import Any, Callable, Dict, List, Optional

import pymupdf as fitz  # PyMuPDF

logger = logging.getLogger(__name__)


class PDFProcessingError(Exception):
    """Structured user-friendly error for PDF validation and extraction failures."""

    def __init__(self, message: str, code: str = "PDF_ERROR", status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code


@dataclass
class ExtractedPDF:
    page_count: int
    extracted_text: str
    page_texts: List[Dict[str, Any]]
    toc: List[Dict[str, Any]]
    metadata: Dict[str, Any]
    is_scanned: bool
    status: str  # 'ready' | 'ocr_partial'
    processing_notes: str = ""
    warnings: List[str] = field(default_factory=list)


def extract_pdf_content(
    pdf_bytes: bytes,
    max_pages: int = 200,
    ocr_callback: Optional[Callable[[bytes, int], str]] = None,
    max_ocr_pages: int = 12,
) -> ExtractedPDF:
    """
    Validate and extract text, page structure, and TOC from a PDF using PyMuPDF.
    Detects encrypted/password-protected PDFs, corrupted files, oversized page counts,
    and scanned PDFs (applying OCR callback where available).
    """
    if not pdf_bytes or len(pdf_bytes) < 5:
        raise PDFProcessingError(
            "The uploaded file is empty or too small to be a valid PDF.",
            code="EMPTY_FILE",
        )

    if not pdf_bytes[:1024].lstrip().startswith(b"%PDF"):
        raise PDFProcessingError(
            "Unsupported file format. Please upload a valid PDF (.pdf) document.",
            code="UNSUPPORTED_FORMAT",
        )

    try:
        doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as exc:
        logger.warning("Failed to open PDF: %s", exc)
        raise PDFProcessingError(
            "This PDF appears to be corrupted or unreadable. Please verify the file and try again.",
            code="CORRUPTED_PDF",
        )

    try:
        if doc.needs_pass:
            raise PDFProcessingError(
                "This PDF is password-protected. Please remove the password or export an unlocked PDF before uploading.",
                code="PASSWORD_PROTECTED",
                status_code=422,
            )

        page_count = doc.page_count
        if page_count == 0:
            raise PDFProcessingError(
                "This PDF contains zero pages.",
                code="EMPTY_PDF",
            )

        warnings: List[str] = []
        pages_to_process = min(page_count, max_pages)
        if page_count > max_pages:
            warnings.append(
                f"This document has {page_count} pages; processing was capped at the first {max_pages} pages for performance."
            )

        # Extract Table of Contents / Chapters
        raw_toc = doc.get_toc(simple=True) or []
        toc: List[Dict[str, Any]] = []
        for idx, entry in enumerate(raw_toc):
            if len(entry) >= 3:
                level, title, page_num = entry[0], str(entry[1]).strip(), int(entry[2])
                if title and 1 <= page_num <= page_count:
                    toc.append(
                        {
                            "index": idx,
                            "level": level,
                            "title": title[:160],
                            "start_page": page_num,
                        }
                    )

        # Compute end_page hints for top-level/sequential chapters
        for i, item in enumerate(toc):
            next_start = page_count
            for nxt in toc[i + 1 :]:
                if nxt["level"] <= item["level"] and nxt["start_page"] >= item["start_page"]:
                    next_start = max(item["start_page"], nxt["start_page"] - 1)
                    break
            item["end_page"] = next_start

        page_texts: List[Dict[str, Any]] = []
        empty_text_pages: List[int] = []

        for page_idx in range(pages_to_process):
            page = doc.load_page(page_idx)
            text = (page.get_text("text") or "").strip()
            page_num = page_idx + 1
            if len(text) < 25:
                empty_text_pages.append(page_num)
            page_texts.append(
                {
                    "page": page_num,
                    "text": text,
                    "ocr_used": False,
                    "char_count": len(text),
                }
            )

        is_scanned = len(empty_text_pages) > 0 and (
            len(empty_text_pages) >= max(1, int(pages_to_process * 0.6))
        )

        ocr_applied_pages = 0
        ocr_failed_pages = 0

        if empty_text_pages:
            if ocr_callback is not None:
                for page_num in empty_text_pages[:max_ocr_pages]:
                    try:
                        page = doc.load_page(page_num - 1)
                        # Render at ~150 DPI for crisp readable OCR without excessive payload
                        pix = page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), alpha=False)
                        img_bytes = pix.tobytes("png")
                        ocr_text = (ocr_callback(img_bytes, page_num) or "").strip()
                        if ocr_text:
                            page_texts[page_num - 1]["text"] = ocr_text
                            page_texts[page_num - 1]["ocr_used"] = True
                            page_texts[page_num - 1]["char_count"] = len(ocr_text)
                            ocr_applied_pages += 1
                    except Exception as exc:
                        logger.warning("OCR failed for page %s: %s", page_num, exc)
                        ocr_failed_pages += 1

                if len(empty_text_pages) > max_ocr_pages:
                    warnings.append(
                        f"Scanned pages detected ({len(empty_text_pages)} pages). OCR processed the first {max_ocr_pages} scanned pages; remaining scanned pages may have limited text."
                    )
                if ocr_applied_pages > 0:
                    warnings.append(
                        f"Applied AI OCR to {ocr_applied_pages} scanned page(s). Please verify technical terms or numbers."
                    )
                if ocr_failed_pages > 0:
                    warnings.append(
                        f"OCR could not extract text from {ocr_failed_pages} scanned page(s)."
                    )
            else:
                warnings.append(
                    f"Detected {len(empty_text_pages)} scanned/image-only page(s). Configure GEMINI_API_KEY on the backend to enable automatic OCR for scanned PDFs."
                )

        combined_parts = []
        for p in page_texts:
            if p["text"]:
                combined_parts.append(f"[Page {p['page']}]\n{p['text']}")

        full_text = "\n\n".join(combined_parts).strip()

        if not full_text:
            raise PDFProcessingError(
                "No readable text could be extracted from this PDF. It appears to be a scanned image PDF and OCR could not recover text (ensure GEMINI_API_KEY is configured).",
                code="SCANNED_NO_TEXT",
                status_code=422,
            )

        raw_meta = doc.metadata or {}
        metadata = {
            "title": (raw_meta.get("title") or "").strip(),
            "author": (raw_meta.get("author") or "").strip(),
            "subject": (raw_meta.get("subject") or "").strip(),
            "creator": (raw_meta.get("creator") or "").strip(),
            "warnings": warnings,
            "ocr_pages_count": ocr_applied_pages,
        }

        status = "ocr_partial" if (is_scanned and len(empty_text_pages) > ocr_applied_pages) else "ready"

        return ExtractedPDF(
            page_count=page_count,
            extracted_text=full_text,
            page_texts=page_texts,
            toc=toc,
            metadata=metadata,
            is_scanned=is_scanned,
            status=status,
            processing_notes=" ".join(warnings),
            warnings=warnings,
        )
    finally:
        doc.close()


def slice_pages_text(
    page_texts: List[Dict[str, Any]],
    start_page: Optional[int] = None,
    end_page: Optional[int] = None,
    max_chars: int = 55000,
) -> str:
    """Return formatted text for a specific page range with page markers."""
    if not page_texts:
        return ""
    s = start_page or 1
    e = end_page or len(page_texts)
    if s > e:
        s, e = e, s
    parts = []
    total = 0
    for p in page_texts:
        pnum = int(p.get("page", 0))
        if s <= pnum <= e:
            txt = (p.get("text") or "").strip()
            if txt:
                chunk = f"[Page {pnum}]\n{txt}"
                if total + len(chunk) > max_chars:
                    remaining = max(0, max_chars - total)
                    if remaining > 100:
                        parts.append(chunk[:remaining] + "\n...[truncated]")
                    break
                parts.append(chunk)
                total += len(chunk)
    return "\n\n".join(parts)
