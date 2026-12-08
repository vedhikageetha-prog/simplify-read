"""Translation and Vocabulary Helper endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.db import get_user_supabase, log_activity_and_progress
from app.schemas import TranslateRequest, VocabularyRequest
from app.security import AuthenticatedUser, get_current_user, sanitize_text_input
from app.services.ai_service import AIService

router = APIRouter(prefix="/api", tags=["Translator & Vocabulary"])


@router.post("/translate")
def translate_endpoint(
    payload: TranslateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    cleaned = sanitize_text_input(payload.text, 30000)
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter text to translate.",
        )

    ai = AIService(settings)
    result = ai.translate_text(
        text=cleaned,
        source_language=payload.source_language,
        target_language=payload.target_language,
        preserve_tone=payload.preserve_tone,
    )

    db = get_user_supabase(settings, user.access_token)
    record_id = None
    if payload.save_to_history:
        inserted = (
            db.table("simplifications")
            .insert(
                {
                    "user_id": user.id,
                    "tool_type": "translate",
                    "title": f"Translation ({result.detected_source_language} → {result.target_language})",
                    "source_text": cleaned[:20000],
                    "result_json": result.model_dump(),
                    "source_language": result.detected_source_language,
                    "target_language": result.target_language,
                }
            )
            .execute()
        )
        if inserted.data:
            record_id = inserted.data[0]["id"]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="translate",
        tool_name="Translator",
        description=f"Translated text to {result.target_language}",
        resource_id=record_id,
        characters_processed=len(cleaned),
        minutes_delta=1,
    )

    return {
        "id": record_id,
        "result": result.model_dump(),
    }


@router.post("/vocabulary")
def explain_vocabulary_endpoint(
    payload: VocabularyRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    word = sanitize_text_input(payload.word, 120)
    if not word:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a word or phrase to look up.",
        )

    context = sanitize_text_input(payload.context or "", 2000) or None
    ai = AIService(settings)
    result = ai.explain_vocabulary(
        word=word,
        context=context,
        target_language=payload.target_language,
    )

    db = get_user_supabase(settings, user.access_token)
    saved_record = None
    if payload.save_word:
        inserted = (
            db.table("vocabulary_words")
            .insert(
                {
                    "user_id": user.id,
                    "word": result.word,
                    "simple_meaning": result.simple_meaning,
                    "definition": result.definition,
                    "pronunciation": result.pronunciation,
                    "example_sentence": result.example_sentence,
                    "synonyms_json": result.synonyms,
                    "contextual_meaning": result.contextual_meaning,
                    "translation": result.translation,
                    "target_language": result.target_language,
                }
            )
            .execute()
        )
        if inserted.data:
            saved_record = inserted.data[0]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="vocabulary_lookup",
        tool_name="Vocabulary Helper",
        description=f"Explored word '{result.word}'",
        resource_id=saved_record["id"] if saved_record else None,
        characters_processed=len(word),
        progress_field="words_saved" if payload.save_word else None,
        minutes_delta=1,
    )

    return {
        "result": result.model_dump(),
        "saved_word": saved_record,
    }


@router.get("/vocabulary")
def list_saved_vocabulary(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("vocabulary_words")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(100)
        .execute()
        .data
    )
    return {"items": rows}


@router.patch("/vocabulary/{word_id}")
def update_vocabulary_status(
    word_id: str,
    mastery_status: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    if mastery_status not in ("learning", "mastered"):
        raise HTTPException(status_code=400, detail="Invalid mastery_status.")
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("vocabulary_words")
        .update({"mastery_status": mastery_status})
        .eq("id", word_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Saved word not found.")
    return res.data[0]


@router.delete("/vocabulary/{word_id}")
def delete_saved_vocabulary(
    word_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("vocabulary_words").delete().eq("id", word_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": word_id}

