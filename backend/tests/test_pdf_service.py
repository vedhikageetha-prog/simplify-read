"""Tests for PDF validation, PyMuPDF extraction, TOC parsing, OCR fallback, and error states."""

import pymupdf as fitz
import pytest

from app.services.pdf_service import (
    PDFProcessingError,
    extract_pdf_content,
    slice_pages_text,
)


def _make_sample_pdf(pages: list[str], with_toc: bool = True, password: str | None = None) -> bytes:
    doc = fitz.open()
    for idx, content in enumerate(pages):
        page = doc.new_page()
        if content:
            page.insert_text((72, 72), content, fontsize=12)
    if with_toc and len(pages) >= 2:
        doc.set_toc([[1, "Chapter 1: Introduction", 1], [1, "Chapter 2: Core Concepts", 2]])
    if password:
        perm = fitz.PDF_PERM_ACCESSIBILITY
        return doc.tobytes(encryption=fitz.PDF_ENCRYPT_AES_256, owner_pw=password, user_pw=password, permissions=perm)
    return doc.tobytes()


def test_extract_valid_pdf_with_toc():
    pdf_bytes = _make_sample_pdf(
        [
            "Chapter one introduces photosynthesis and how plants capture sunlight energy.",
            "Chapter two explains cellular respiration and ATP energy conversion in detail.",
        ],
        with_toc=True,
    )
    res = extract_pdf_content(pdf_bytes)
    assert res.page_count == 2
    assert res.is_scanned is False
    assert len(res.toc) == 2
    assert res.toc[0]["title"] == "Chapter 1: Introduction"
    assert res.toc[0]["start_page"] == 1
    assert res.toc[0]["end_page"] == 1
    assert "photosynthesis" in res.extracted_text

    sliced = slice_pages_text(res.page_texts, start_page=2, end_page=2)
    assert "cellular respiration" in sliced
    assert "photosynthesis" not in sliced


def test_reject_unsupported_file_format():
    with pytest.raises(PDFProcessingError) as exc:
        extract_pdf_content(b"<html><body>Not a PDF</body></html>")
    assert exc.value.code == "UNSUPPORTED_FORMAT"


def test_reject_corrupted_pdf():
    with pytest.raises(PDFProcessingError) as exc:
        extract_pdf_content(b"%PDF-1.7\ncorrupted-garbage-bytes")
    assert exc.value.code == "CORRUPTED_PDF"


def test_reject_password_protected_pdf():
    encrypted_bytes = _make_sample_pdf(["Secret academic notes"], with_toc=False, password="secret123")
    with pytest.raises(PDFProcessingError) as exc:
        extract_pdf_content(encrypted_bytes)
    assert exc.value.code == "PASSWORD_PROTECTED"


def test_scanned_pdf_triggers_ocr_callback():
    scanned_pdf = _make_sample_pdf(["", ""], with_toc=False)
    called_pages = []

    def fake_ocr(img_bytes: bytes, page_num: int) -> str:
        called_pages.append(page_num)
        assert len(img_bytes) > 100
        return f"Recovered OCR text from page {page_num}."

    res = extract_pdf_content(scanned_pdf, ocr_callback=fake_ocr)
    assert res.is_scanned is True
    assert called_pages == [1, 2]
    assert "Recovered OCR text from page 1" in res.extracted_text
    assert res.page_texts[0]["ocr_used"] is True
