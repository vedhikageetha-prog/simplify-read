"""Quiz Generator, Flashcards, Revision Notes, and Learning Progress endpoints."""

from datetime import datetime, timezone
import re

from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.db import get_user_supabase, log_activity_and_progress
from app.schemas import (
    FlashcardUpdateRequest,
    GenerateFlashcardsRequest,
    GenerateQuizRequest,
    QuizSubmitRequest,
    RevisionNoteCreate,
)
from app.security import AuthenticatedUser, get_current_user, sanitize_text_input
from app.services.ai_service import AIService

router = APIRouter(prefix="/api", tags=["Quizzes, Flashcards & Learning"])


def _normalize_answer(val: str) -> str:
    return re.sub(r"[^a-z0-9\s]", "", (val or "").strip().lower())


def _resolve_source_text(db, user_id: str, text: str | None, document_id: str | None, max_chars: int) -> tuple[str, str | None]:
    cleaned = sanitize_text_input(text or "", max_chars)
    doc_name = None
    if not cleaned and document_id:
        res = (
            db.table("documents")
            .select("filename, extracted_text")
            .eq("id", document_id)
            .eq("user_id", user_id)
            .execute()
        )
        if not res.data:
            raise HTTPException(status_code=404, detail="Document not found.")
        doc_name = res.data[0]["filename"]
        cleaned = (res.data[0].get("extracted_text") or "")[:max_chars]
    return cleaned, doc_name


@router.post("/generate-quiz")
def generate_quiz_endpoint(
    payload: GenerateQuizRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    source_text, doc_name = _resolve_source_text(
        db, user.id, payload.text, payload.document_id, settings.max_input_chars
    )
    if len(source_text.strip()) < 30:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least 30 characters of source material or select a document.",
        )

    ai = AIService(settings)
    quiz_draft = ai.generate_quiz(
        source_text=source_text,
        difficulty=payload.difficulty,
        question_count=payload.question_count,
        question_types=payload.question_types,
        title=payload.title or (f"Quiz: {doc_name}" if doc_name else None),
        custom_focus=payload.custom_focus,
    )

    questions_dump = [q.model_dump() for q in quiz_draft.questions]
    inserted = (
        db.table("quizzes")
        .insert(
            {
                "user_id": user.id,
                "document_id": payload.document_id,
                "title": quiz_draft.title,
                "difficulty": payload.difficulty,
                "question_count": len(questions_dump),
                "question_types_json": payload.question_types,
                "questions_json": questions_dump,
                "total_questions": len(questions_dump),
            }
        )
        .execute()
    )
    quiz_row = inserted.data[0]

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="generate_quiz",
        tool_name="Quiz Generator",
        description=f"Generated {len(questions_dump)}-question {payload.difficulty} quiz",
        resource_id=quiz_row["id"],
        characters_processed=len(source_text),
        minutes_delta=2,
    )

    return quiz_row


@router.get("/quizzes")
def list_quizzes(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("quizzes")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(40)
        .execute()
        .data
    )
    return {"items": rows}


@router.post("/quizzes/{quiz_id}/submit")
def submit_quiz(
    quiz_id: str,
    payload: QuizSubmitRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("quizzes")
        .select("*")
        .eq("id", quiz_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Quiz not found.")

    quiz = res.data[0]
    questions = quiz.get("questions_json") or []
    score = 0
    breakdown = []

    for q in questions:
        qid = str(q["id"])
        user_ans = (payload.answers.get(qid) or "").strip()
        correct_ans = (q.get("correct_answer") or "").strip()
        q_type = q.get("type", "multiple_choice")

        if q_type in ("multiple_choice", "true_false", "fill_in_blank"):
            is_correct = _normalize_answer(user_ans) == _normalize_answer(correct_ans)
        else:
            # Short answer: check meaningful keyword overlap >= 45% of significant words
            corr_tokens = {w for w in _normalize_answer(correct_ans).split() if len(w) > 3}
            user_tokens = set(_normalize_answer(user_ans).split())
            if not corr_tokens:
                is_correct = _normalize_answer(user_ans) == _normalize_answer(correct_ans)
            else:
                overlap = len(corr_tokens & user_tokens) / len(corr_tokens)
                is_correct = overlap >= 0.45

        if is_correct:
            score += 1

        breakdown.append(
            {
                "id": q["id"],
                "question": q["question"],
                "type": q_type,
                "user_answer": user_ans,
                "correct_answer": correct_ans,
                "is_correct": is_correct,
                "explanation": q.get("explanation", ""),
                "source_reference": q.get("source_reference", ""),
            }
        )

    total = len(questions)
    updated = (
        db.table("quizzes")
        .update(
            {
                "last_score": score,
                "total_questions": total,
                "attempts_count": (quiz.get("attempts_count") or 0) + 1,
                "last_answers_json": payload.answers,
                "last_attempted_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        .eq("id", quiz_id)
        .eq("user_id", user.id)
        .execute()
    )

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="complete_quiz",
        tool_name="Quiz Generator",
        description=f"Scored {score}/{total} on '{quiz['title']}'",
        resource_id=quiz_id,
        progress_field="quizzes_completed",
        minutes_delta=max(1, payload.duration_seconds // 60 or 2),
    )

    return {
        "quiz": updated.data[0] if updated.data else quiz,
        "score": score,
        "total": total,
        "percentage": round((score / total) * 100, 1) if total else 0.0,
        "breakdown": breakdown,
    }


@router.delete("/quizzes/{quiz_id}")
def delete_quiz(
    quiz_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("quizzes").delete().eq("id", quiz_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": quiz_id}


@router.post("/generate-flashcards")
def generate_flashcards_endpoint(
    payload: GenerateFlashcardsRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    source_text, doc_name = _resolve_source_text(
        db, user.id, payload.text, payload.document_id, settings.max_input_chars
    )
    if not source_text and payload.simplification_id:
        simp = (
            db.table("simplifications")
            .select("title, result_json, source_text")
            .eq("id", payload.simplification_id)
            .eq("user_id", user.id)
            .execute()
        )
        if simp.data:
            rj = simp.data[0].get("result_json") or {}
            source_text = rj.get("simplified_explanation") or simp.data[0].get("source_text", "")

    if len(source_text.strip()) < 25:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide at least 25 characters of content to generate flashcards.",
        )

    ai = AIService(settings)
    drafts = ai.generate_flashcards(source_text=source_text, card_count=payload.card_count)

    deck_name = payload.deck_name.strip() or (doc_name or "Study Deck")
    rows_to_insert = [
        {
            "user_id": user.id,
            "deck_name": deck_name,
            "document_id": payload.document_id,
            "simplification_id": payload.simplification_id,
            "front_text": card.front_text,
            "back_text": card.back_text,
            "hint": card.hint,
            "mastery_level": "new",
        }
        for card in drafts
    ]

    inserted = db.table("flashcards").insert(rows_to_insert).execute()

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="generate_flashcards",
        tool_name="Flashcards",
        description=f"Created {len(rows_to_insert)} flashcards in '{deck_name}'",
        characters_processed=len(source_text),
        minutes_delta=2,
    )

    return {"deck_name": deck_name, "items": inserted.data}


@router.get("/flashcards")
def list_flashcards(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("flashcards")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(200)
        .execute()
        .data
    )
    return {"items": rows}


@router.patch("/flashcards/{card_id}")
def update_flashcard(
    card_id: str,
    payload: FlashcardUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    existing = (
        db.table("flashcards")
        .select("review_count")
        .eq("id", card_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not existing.data:
        raise HTTPException(status_code=404, detail="Flashcard not found.")

    res = (
        db.table("flashcards")
        .update(
            {
                "mastery_level": payload.mastery_level,
                "review_count": (existing.data[0].get("review_count") or 0) + 1,
                "last_reviewed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        .eq("id", card_id)
        .eq("user_id", user.id)
        .execute()
    )

    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="review_flashcard",
        tool_name="Flashcards",
        description=f"Reviewed flashcard ({payload.mastery_level})",
        resource_id=card_id,
        progress_field="flashcards_reviewed",
        minutes_delta=1,
    )

    return res.data[0]


@router.delete("/flashcards/{card_id}")
def delete_flashcard(
    card_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("flashcards").delete().eq("id", card_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": card_id}


@router.get("/notes")
def list_revision_notes(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("revision_notes")
        .select("*")
        .eq("user_id", user.id)
        .order("updated_at", desc=True)
        .limit(50)
        .execute()
        .data
    )
    return {"items": rows}


@router.post("/notes")
def create_revision_note(
    payload: RevisionNoteCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("revision_notes")
        .insert(
            {
                "user_id": user.id,
                "document_id": payload.document_id,
                "title": payload.title.strip(),
                "content_markdown": payload.content_markdown.strip(),
                "key_concepts_json": payload.key_concepts,
            }
        )
        .execute()
    )
    log_activity_and_progress(
        db=db,
        user_id=user.id,
        action_type="create_note",
        tool_name="Learning Mode",
        description=f"Saved revision note '{payload.title.strip()}'",
        resource_id=res.data[0]["id"] if res.data else None,
        minutes_delta=2,
    )
    return res.data[0]


@router.delete("/notes/{note_id}")
def delete_revision_note(
    note_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("revision_notes").delete().eq("id", note_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": note_id}


@router.get("/learning-progress")
def get_learning_progress(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("learning_progress")
        .select("*")
        .eq("user_id", user.id)
        .order("activity_date", desc=True)
        .limit(30)
        .execute()
        .data
    )
    return {"items": rows}

