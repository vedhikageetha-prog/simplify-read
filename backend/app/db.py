"""Supabase database client helpers and activity/progress logging."""

from datetime import date, datetime, timezone
from typing import Any, Dict, Optional

from fastapi import HTTPException, status
from supabase import Client, create_client

from app.config import Settings


def get_user_supabase(settings: Settings, access_token: str) -> Client:
    """Create a Supabase client scoped to the authenticated user's JWT (enforces RLS)."""
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY.",
        )
    client = create_client(settings.supabase_url, settings.supabase_anon_key)
    client.postgrest.auth(access_token)
    return client


def get_admin_supabase(settings: Settings) -> Client:
    """Create a service-role Supabase client for privileged server operations (e.g., user deletion)."""
    if not settings.is_supabase_admin_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Server admin operations require SUPABASE_SERVICE_ROLE_KEY "
                "to be configured in backend/.env."
            ),
        )
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def log_activity_and_progress(
    db: Client,
    user_id: str,
    action_type: str,
    tool_name: str,
    description: str,
    resource_id: Optional[str] = None,
    characters_processed: int = 0,
    is_pdf_upload: bool = False,
    progress_field: Optional[str] = None,
    minutes_delta: int = 2,
) -> None:
    """Best-effort logging of user activity, daily progress, and monthly usage."""
    try:
        db.table("activity_logs").insert(
            {
                "user_id": user_id,
                "action_type": action_type,
                "tool_name": tool_name,
                "resource_id": resource_id,
                "description": description[:300],
            }
        ).execute()
    except Exception:
        pass

    # Update monthly usage tracking
    try:
        period_month = datetime.now(timezone.utc).strftime("%Y-%m")
        existing = (
            db.table("usage_tracking")
            .select("*")
            .eq("user_id", user_id)
            .eq("period_month", period_month)
            .execute()
        )
        if existing.data:
            row = existing.data[0]
            db.table("usage_tracking").update(
                {
                    "ai_requests_count": row["ai_requests_count"] + (0 if is_pdf_upload else 1),
                    "pdf_uploads_count": row["pdf_uploads_count"] + (1 if is_pdf_upload else 0),
                    "characters_processed": row["characters_processed"] + max(0, characters_processed),
                }
            ).eq("id", row["id"]).execute()
        else:
            db.table("usage_tracking").insert(
                {
                    "user_id": user_id,
                    "period_month": period_month,
                    "ai_requests_count": 0 if is_pdf_upload else 1,
                    "pdf_uploads_count": 1 if is_pdf_upload else 0,
                    "characters_processed": max(0, characters_processed),
                }
            ).execute()
    except Exception:
        pass

    # Update daily learning progress
    try:
        today_str = date.today().isoformat()
        existing_prog = (
            db.table("learning_progress")
            .select("*")
            .eq("user_id", user_id)
            .eq("activity_date", today_str)
            .execute()
        )
        profile_res = (
            db.table("profiles")
            .select("daily_goal_minutes")
            .eq("id", user_id)
            .execute()
        )
        goal_minutes = 15
        if profile_res.data:
            goal_minutes = profile_res.data[0].get("daily_goal_minutes", 15)

        if existing_prog.data:
            row = existing_prog.data[0]
            new_minutes = row.get("minutes_studied", 0) + minutes_delta
            updates: Dict[str, Any] = {
                "minutes_studied": new_minutes,
                "goal_met": new_minutes >= goal_minutes,
            }
            if progress_field and progress_field in row:
                updates[progress_field] = row[progress_field] + 1
            db.table("learning_progress").update(updates).eq("id", row["id"]).execute()
        else:
            payload: Dict[str, Any] = {
                "user_id": user_id,
                "activity_date": today_str,
                "minutes_studied": minutes_delta,
                "goal_met": minutes_delta >= goal_minutes,
            }
            if progress_field in (
                "simplifications_count",
                "quizzes_completed",
                "flashcards_reviewed",
                "words_saved",
            ):
                payload[progress_field] = 1
            db.table("learning_progress").insert(payload).execute()
    except Exception:
        pass

