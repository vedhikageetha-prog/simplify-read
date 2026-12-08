"""History (with search, filter, pagination) and Bookmarks endpoints."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.config import Settings, get_settings
from app.db import get_user_supabase
from app.schemas import BookmarkCreateRequest
from app.security import AuthenticatedUser, get_current_user

router = APIRouter(prefix="/api", tags=["History & Bookmarks"])


@router.get("/history")
def list_history(
    tool_type: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    date_from: Optional[str] = Query(default=None),
    date_to: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    query = (
        db.table("simplifications")
        .select(
            "id, document_id, tool_type, title, source_text, result_json, "
            "explanation_level, source_language, target_language, "
            "difficulty_estimate_json, created_at",
            count="exact",
        )
        .eq("user_id", user.id)
    )

    if tool_type and tool_type != "all":
        query = query.eq("tool_type", tool_type)
    if date_from:
        query = query.gte("created_at", f"{date_from}T00:00:00Z")
    if date_to:
        query = query.lte("created_at", f"{date_to}T23:59:59Z")
    if search and search.strip():
        q_term = search.strip().replace("%", "")
        query = query.or_(f"title.ilike.%{q_term}%,source_text.ilike.%{q_term}%")

    start = (page - 1) * page_size
    end = start + page_size - 1

    res = query.order("created_at", desc=True).range(start, end).execute()
    total = res.count or 0
    return {
        "items": res.data,
        "page": page,
        "page_size": page_size,
        "total": total,
        "total_pages": max(1, (total + page_size - 1) // page_size),
    }


@router.get("/history/{item_id}")
def get_history_item(
    item_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    res = (
        db.table("simplifications")
        .select("*")
        .eq("id", item_id)
        .eq("user_id", user.id)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="History record not found.",
        )
    return res.data[0]


@router.delete("/history/{item_id}")
def delete_history_item(
    item_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("simplifications").delete().eq("id", item_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": item_id}


@router.post("/bookmarks")
def create_bookmark(
    payload: BookmarkCreateRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    # Upsert so repeated bookmark clicks stay idempotent
    existing = (
        db.table("bookmarks")
        .select("*")
        .eq("user_id", user.id)
        .eq("item_type", payload.item_type)
        .eq("item_id", payload.item_id)
        .execute()
    )
    if existing.data:
        return existing.data[0]

    res = (
        db.table("bookmarks")
        .insert(
            {
                "user_id": user.id,
                "item_type": payload.item_type,
                "item_id": payload.item_id,
                "title": payload.title,
                "summary": payload.summary,
                "tool_type": payload.tool_type,
                "metadata_json": payload.metadata_json,
            }
        )
        .execute()
    )
    return res.data[0]


@router.get("/bookmarks")
def list_bookmarks(
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    rows = (
        db.table("bookmarks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", desc=True)
        .limit(100)
        .execute()
        .data
    )
    return {"items": rows}


@router.delete("/bookmarks/{bookmark_id}")
def delete_bookmark(
    bookmark_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    settings: Settings = Depends(get_settings),
):
    db = get_user_supabase(settings, user.access_token)
    db.table("bookmarks").delete().eq("id", bookmark_id).eq("user_id", user.id).execute()
    return {"deleted": True, "id": bookmark_id}

