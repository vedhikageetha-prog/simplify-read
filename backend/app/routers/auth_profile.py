"""User profile, preferences, dashboard statistics, and account deletion endpoints."""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status

from app.config import Settings, get_settings
from app.db import get_admin_supabase, get_user_supabase
from app.schemas import ProfileUpdateRequest
from app.security import AuthenticatedUser, get_current_user
from app.services.storage_service import delete_private_pdf

router = APIRouter(prefix="/api", tags=["Profile & Dashboard"])


@router.get("/profile")
def get_profile(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = db.table("profiles").select("*").eq("id", user.id).execute()
    if res.data:
        return res.data[0]
    # Ensure profile exists if user was created prior to trigger
    created = (
        db.table("profiles")
        .insert({"id": user.id, "email": user.email, "full_name": ""})
        .execute()
    )
    return created.data[0]


@router.patch("/profile")
def update_profile(
    payload: ProfileUpdateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No profile fields provided to update.",
        )
    res = db.table("profiles").update(updates).eq("id", user.id).execute()
    if not res.data:
        updates["id"] = user.id
        updates["email"] = user.email
        res = db.table("profiles").insert(updates).execute()
    return res.data[0]


@router.get("/dashboard/summary")
def get_dashboard_summary(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    """Fetch personalized dashboard stats, recent docs, activity, saved items, and usage."""
    db = get_user_supabase(settings, user.access_token)
    period_month = datetime.now(timezone.utc).strftime("%Y-%m")

    profile_res = db.table("profiles").select("*").eq("id", user.id).execute()
    profile = profile_res.data[0] if profile_res.data else {"id": user.id, "email": user.email}

    recent_docs = (
        db.table("documents")
        .select("id, filename, page_count, file_size_bytes, status, is_scanned, created_at")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(5)
        .execute()
        .data
    )

    recent_simplifications = (
        db.table("simplifications")
        .select("id, tool_type, title, explanation_level, target_language, created_at, result_json")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(6)
        .execute()
        .data
    )

    recent_activity = (
        db.table("activity_logs")
        .select("id, action_type, tool_name, description, created_at")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(8)
        .execute()
        .data
    )

    bookmarks = (
        db.table("bookmarks")
        .select("id, item_type, item_id, title, summary, tool_type, created_at")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(6)
        .execute()
        .data
    )

    progress_rows = (
        db.table("learning_progress")
        .select("*")
        .eq("user_id", user.id)
        .order("activity_date", desc=True)
        .limit(14)
        .execute()
        .data
    )

    usage_res = (
        db.table("usage_tracking")
        .select("*")
        .eq("user_id", user.id)
        .eq("period_month", period_month)
        .execute()
        .data
    )
    usage = usage_res[0] if usage_res else {
        "period_month": period_month,
        "ai_requests_count": 0,
        "pdf_uploads_count": 0,
        "characters_processed": 0,
    }

    # Aggregate counts
    simp_count = (
        db.table("simplifications")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
        .count
        or 0
    )
    doc_count = (
        db.table("documents")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
        .count
        or 0
    )
    quiz_count = (
        db.table("quizzes")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
        .count
        or 0
    )
    flashcard_count = (
        db.table("flashcards")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
        .count
        or 0
    )
    vocab_count = (
        db.table("vocabulary_words")
        .select("id", count="exact")
        .eq("user_id", user.id)
        .execute()
        .count
        or 0
    )

    return {
        "profile": profile,
        "stats": {
            "total_simplifications": simp_count,
            "total_documents": doc_count,
            "total_quizzes": quiz_count,
            "total_flashcards": flashcard_count,
            "total_vocabulary": vocab_count,
            "days_goal_met": sum(1 for r in progress_rows if r.get("goal_met")),
        },
        "recent_documents": recent_docs,
        "recent_simplifications": recent_simplifications,
        "recent_activity": recent_activity,
        "bookmarks": bookmarks,
        "learning_progress": progress_rows,
        "usage": usage,
    }


@router.delete("/account")
def delete_account(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    """Permanently delete user's private PDFs, database records, and Supabase Auth account."""
    user_db = get_user_supabase(settings, user.access_token)
    admin_db = get_admin_supabase(settings)

    # Clean up private storage objects first
    docs = (
        user_db.table("documents")
        .select("storage_path")
        .eq("user_id", user.id)
        .execute()
        .data
    )
    for doc in docs:
        delete_private_pdf(admin_db, doc.get("storage_path", ""))

    # Delete user via Supabase Admin Auth API (cascades all database tables)
    try:
        admin_db.auth.admin.delete_user(user.id)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to delete account cleanly: {exc}",
        )

    return {"deleted": True, "message": "Your account and all associated data have been permanently removed."}

