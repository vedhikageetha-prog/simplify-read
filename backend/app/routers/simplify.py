"""Text simplification, summarization, and difficulty estimation endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.db import get_user_supabase, log_activity_and_progress
from app.schemas import (
    DifficultyEstimateRequest,
    DifficultyEstimateResponse,
    SimplifyRequest,
    SummarizeRequest,
)
from app.security import AuthenticatedUser, get_current_user, sanitize_text_input
from app.services.ai_service import AIService
from app.services.pdf_service import slice_pages_text
from app.services.readability import estimate_difficulty

router = APIRouter(prefix="/api", tags=["Simplify & Summarize"])


@router.post("/difficulty", response_model=DifficultyEstimateResponse)
def analyze_difficulty(
    payload: DifficultyEstimateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
):
    """Estimate approximate reading difficulty locally without calling external AI."""
    cleaned = sanitize_text_input(payload.text)
    if len(cleaned) < 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter at least 10 characters to estimate reading difficulty.",
        )
    return estimate_difficulty(cleaned)


@router.post("/simplify")
def simplify_text_endpoint(
    payload: SimplifyRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    cleaned = sanitize_text_input(payload.text, settings.max_input_chars)
    difficulty = estimate_difficulty(cleaned)

    ai = AIService(settings)
    result = ai.simplify_text(
        text=cleaned,
        level=payload.level,
        options=payload.options,
        title=payload.title,
    )

    db = get_user_supabase(settings, user.access_token)
    record_id = None
    if payload.save_to_history:
        inserted = (
            db.table("simplifications")
            .insert(
                {
                    "user_id": user.id,
                    "document_id": payload.document_id,
                    "tool_type": "simplify",
                    "title": result.title,
                    "source_text": cleaned[:20000],
                    "result_json": result.model_dump(),
                    "explanation_level": payload.level,
                    "options_json": payload.options.model_dump(),
                    "difficulty_estimate_json": difficulty.model_dump(),
                }
            )
            .execute()
        )
        if inserted.data:
            record_id = inserted.data[0]["id"]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="simplify_text",
        tool_name="Text Simplifier",
        description=f"Simplified '{result.title}' at {payload.level} level",
        resource_id=record_id,
        characters_processed=len(cleaned),
        progress_field="simplifications_count",
        minutes_delta=3,
    )

    return {
        "id": record_id,
        "result": result.model_dump(),
        "difficulty_before": difficulty.model_dump(),
        "difficulty_after": estimate_difficulty(result.simplified_explanation).model_dump(),
    }


@router.post("/summarize")
def summarize_endpoint(
    payload: SummarizeRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    source_text = sanitize_text_input(payload.text or "", settings.max_input_chars)
    doc_title = payload.title

    if payload.document_id and not source_text:
        doc_res = (
            db.table("documents")
            .select("id, filename, extracted_text, page_texts_json")
            .eq("id", payload.document_id)
            .eq("user_id", user.id)
            .execute()
        )
        if not doc_res.data:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found or access denied.",
            )
        doc = doc_res.data[0]
        doc_title = doc_title or doc["filename"]
        if payload.page_range and "-" in payload.page_range:
            parts = payload.page_range.split("-", 1)
            try:
                sp, ep = int(parts[0].strip()), int(parts[1].strip())
                source_text = slice_pages_text(doc.get("page_texts_json", []), sp, ep)
            except ValueError:
                source_text = doc.get("extracted_text", "")[:settings.max_input_chars]
        else:
            source_text = (doc.get("extracted_text") or "")[:settings.max_input_chars]

    if len(source_text.strip()) < 20:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter at least 20 characters of text or select a document to summarize.",
        )

    ai = AIService(settings)
    result = ai.summarize_text(
        text=source_text,
        style=payload.style,
        level=payload.level,
        title=doc_title,
    )

    record_id = None
    if payload.save_to_history:
        inserted = (
            db.table("simplifications")
            .insert(
                {
                    "user_id": user.id,
                    "document_id": payload.document_id,
                    "tool_type": "summarize",
                    "title": result.title,
                    "source_text": source_text[:20000],
                    "result_json": result.model_dump(),
                    "explanation_level": payload.level,
                    "options_json": {"style": payload.style, "page_range": payload.page_range},
                }
            )
            .execute()
        )
        if inserted.data:
            record_id = inserted.data[0]["id"]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="summarize",
        tool_name="Summarizer",
        description=f"Summarized '{result.title}' ({payload.style})",
        resource_id=record_id,
        characters_processed=len(source_text),
        progress_field="simplifications_count",
        minutes_delta=2,
    )

    return {
        "id": record_id,
        "result": result.model_dump(),
    }

