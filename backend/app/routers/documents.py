"""PDF upload, extraction, page/chapter simplification, document Q&A, and chapter summaries."""

from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from app.config import Settings, get_settings
from app.db import get_user_supabase, log_activity_and_progress
from app.schemas import (
    AskDocumentRequest,
    ChapterSummaryRequest,
    ExplanationLevel,
    SimplifyOptions,
)
from app.security import (
    AuthenticatedUser,
    get_current_user,
    sanitize_filename,
    sanitize_text_input,
)
from app.services.ai_service import AIService
from app.services.pdf_service import PDFProcessingError, extract_pdf_content, slice_pages_text
from app.services.readability import estimate_difficulty
from app.services.storage_service import (
    create_signed_pdf_url,
    delete_private_pdf,
    upload_private_pdf,
)

router = APIRouter(prefix="/api", tags=["Documents & PDFs"])


@router.post("/upload-pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    """Upload a private PDF, extract text/chapters (with OCR fallback if scanned), and store privately."""
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No file selected. Please choose a PDF file to upload.",
        )

    filename = sanitize_filename(file.filename)
    if not filename.lower().endswith(".pdf") and file.content_type not in (
        "application/pdf",
        "application/x-pdf",
        "application/octet-stream",
    ):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Only PDF (.pdf) documents are supported.",
        )

    pdf_bytes = await file.read()
    if len(pdf_bytes) > settings.max_pdf_size_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=(
                f"File exceeds the {settings.max_pdf_size_mb} MB size limit. "
                "Please upload a smaller PDF or split it into chapters."
            ),
        )

    ai = AIService(settings)
    ocr_cb = ai.ocr_image_bytes if settings.is_ai_configured else None

    try:
        extracted = extract_pdf_content(
            pdf_bytes=pdf_bytes,
            max_pages=settings.max_pdf_pages,
            ocr_callback=ocr_cb,
        )
    except PDFProcessingError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    doc_id = str(uuid.uuid4())
    db = get_user_supabase(settings, user.access_token)

    try:
        storage_path = upload_private_pdf(db, user.id, doc_id, filename, pdf_bytes)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to store PDF securely: {exc}",
        )

    record = {
        "id": doc_id,
        "user_id": user.id,
        "filename": filename,
        "storage_path": storage_path,
        "file_size_bytes": len(pdf_bytes),
        "page_count": extracted.page_count,
        "mime_type": "application/pdf",
        "status": extracted.status,
        "is_scanned": extracted.is_scanned,
        "processing_notes": extracted.processing_notes,
        "toc_json": extracted.toc,
        "extracted_text": extracted.extracted_text[:250000],
        "page_texts_json": extracted.page_texts,
        "metadata_json": extracted.metadata,
    }
    inserted = db.table("documents").insert(record).execute()
    if not inserted.data:
        delete_private_pdf(db, storage_path)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save document metadata.",
        )

    signed_url = create_signed_pdf_url(db, storage_path)

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="upload_pdf",
        tool_name="PDF Simplifier",
        description=f"Uploaded PDF '{filename}' ({extracted.page_count} pages)",
        resource_id=doc_id,
        characters_processed=len(extracted.extracted_text),
        is_pdf_upload=True,
        minutes_delta=2,
    )

    doc_data = inserted.data[0]
    doc_data["signed_url"] = signed_url
    return doc_data


@router.get("/documents")
def list_documents(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("documents")
        .select(
            "id, filename, file_size_bytes, page_count, status, is_scanned, "
            "processing_notes, toc_json, metadata_json, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(50)
        .execute()
        .data
    )
    return {"items": rows}


@router.get("/documents/{document_id}")
def get_document(
    document_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("documents")
        .select("*")
        .eq("id", document_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )
    doc = res.data[0]
    doc["signed_url"] = create_signed_pdf_url(db, doc.get("storage_path", ""))
    return doc


@router.post("/documents/{document_id}/simplify")
def simplify_document_pages(
    document_id: str,
    level: ExplanationLevel = Form("Beginner"),
    start_page: Optional[int] = Form(None),
    end_page: Optional[int] = Form(None),
    step_by_step: bool = Form(True),
    everyday_examples: bool = Form(True),
    explain_terminology: bool = Form(True),
    key_takeaways: bool = Form(True),
    real_world_applications: bool = Form(False),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("documents")
        .select("*")
        .eq("id", document_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    doc = res.data[0]
    page_texts = doc.get("page_texts_json") or []
    target_text = slice_pages_text(
        page_texts, start_page=start_page, end_page=end_page, max_chars=settings.max_input_chars
    )
    if not target_text:
        target_text = (doc.get("extracted_text") or "")[: settings.max_input_chars]

    if len(target_text.strip()) < 15:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No readable text was found in the selected pages.",
        )

    range_label = (
        f"Pages {start_page or 1}-{end_page or doc['page_count']}"
        if (start_page or end_page)
        else f"Full Document ({doc['page_count']} pages)"
    )
    title = f"{doc['filename']} ({range_label})"

    options = SimplifyOptions(
        step_by_step=step_by_step,
        everyday_examples=everyday_examples,
        explain_terminology=explain_terminology,
        key_takeaways=key_takeaways,
        real_world_applications=real_world_applications,
    )

    ai = AIService(settings)
    result = ai.simplify_text(text=target_text, level=level, options=options, title=title)
    diff_before = estimate_difficulty(target_text)

    inserted = (
        db.table("simplifications")
        .insert(
            {
                "user_id": user.id,
                "document_id": document_id,
                "tool_type": "pdf_simplify",
                "title": result.title,
                "source_text": target_text[:20000],
                "result_json": result.model_dump(),
                "explanation_level": level,
                "options_json": {
                    **options.model_dump(),
                    "start_page": start_page,
                    "end_page": end_page,
                },
                "difficulty_estimate_json": diff_before.model_dump(),
            }
        )
        .execute()
    )
    record_id = inserted.data[0]["id"] if inserted.data else None

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="simplify_pdf",
        tool_name="PDF Simplifier",
        description=f"Simplified {title} at {level} level",
        resource_id=record_id,
        characters_processed=len(target_text),
        progress_field="simplifications_count",
        minutes_delta=4,
    )

    return {
        "id": record_id,
        "source_excerpt": target_text[:20000],
        "result": result.model_dump(),
        "difficulty_before": diff_before.model_dump(),
    }


@router.post("/ask-document")
def ask_document(
    payload: AskDocumentRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("documents")
        .select("id, filename, page_count, page_texts_json, extracted_text")
        .eq("id", payload.document_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    doc = res.data[0]
    page_texts = doc.get("page_texts_json") or []
    doc_context = slice_pages_text(page_texts, max_chars=settings.max_input_chars)
    if not doc_context:
        doc_context = (doc.get("extracted_text") or "")[: settings.max_input_chars]

    question = sanitize_text_input(payload.question, 1500)
    ai = AIService(settings)
    result = ai.ask_document(document_text=doc_context, question=question, level=payload.level)

    record_id = None
    if payload.save_to_history:
        inserted = (
            db.table("simplifications")
            .insert(
                {
                    "user_id": user.id,
                    "document_id": doc["id"],
                    "tool_type": "ask_document",
                    "title": f"Q&A: {question[:90]}",
                    "source_text": question,
                    "result_json": result.model_dump(),
                    "explanation_level": payload.level,
                    "options_json": {"filename": doc["filename"]},
                }
            )
            .execute()
        )
        if inserted.data:
            record_id = inserted.data[0]["id"]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="ask_document",
        tool_name="Ask Your Document",
        description=f"Asked '{doc['filename']}': {question[:80]}",
        resource_id=record_id,
        characters_processed=len(question),
        minutes_delta=2,
    )

    return {
        "id": record_id,
        "document_filename": doc["filename"],
        "result": result.model_dump(),
    }


@router.post("/chapter-summary")
def chapter_summary(
    payload: ChapterSummaryRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("documents")
        .select("id, filename, page_count, page_texts_json, extracted_text")
        .eq("id", payload.document_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    doc = res.data[0]
    start_p = payload.start_page or 1
    end_p = payload.end_page or doc["page_count"]
    section_text = slice_pages_text(
        doc.get("page_texts_json") or [],
        start_page=start_p,
        end_page=end_p,
        max_chars=settings.max_input_chars,
    )
    if not section_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The selected page range does not contain extractable text.",
        )

    chapter_label = payload.chapter_title or f"{doc['filename']} (Pages {start_p}-{end_p})"
    page_range_str = f"Pages {start_p}–{end_p}"

    ai = AIService(settings)
    result = ai.summarize_chapter(
        text=section_text,
        chapter_title=chapter_label,
        page_range=page_range_str,
        level=payload.level,
    )

    record_id = None
    if payload.save_to_history:
        inserted = (
            db.table("simplifications")
            .insert(
                {
                    "user_id": user.id,
                    "document_id": doc["id"],
                    "tool_type": "chapter_summary",
                    "title": result.chapter_title,
                    "source_text": section_text[:20000],
                    "result_json": result.model_dump(),
                    "explanation_level": payload.level,
                    "options_json": {"start_page": start_p, "end_page": end_p},
                }
            )
            .execute()
        )
        if inserted.data:
            record_id = inserted.data[0]["id"]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="chapter_summary",
        tool_name="Chapter Summaries",
        description=f"Generated chapter summary for '{chapter_label}'",
        resource_id=record_id,
        characters_processed=len(section_text),
        progress_field="simplifications_count",
        minutes_delta=3,
    )

    return {
        "id": record_id,
        "result": result.model_dump(),
    }


@router.delete("/documents/{document_id}")
def delete_document(
    document_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("documents")
        .select("id, storage_path")
        .eq("id", document_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")

    storage_path = res.data[0].get("storage_path", "")
    delete_private_pdf(db, storage_path)
    db.table("documents").delete().eq("id", document_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": document_id}

