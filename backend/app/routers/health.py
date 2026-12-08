"""Health and configuration readiness endpoints."""

from fastapi import APIRouter, Depends
from app.config import Settings, get_settings

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health")
def health_check(settings: Settings = Depends(get_settings)):
    """Report service health and non-secret configuration readiness."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "ai_configured": settings.is_ai_configured,
        "database_configured": settings.is_supabase_configured,
        "admin_configured": settings.is_supabase_admin_configured,
        "limits": {
            "max_pdf_size_mb": settings.max_pdf_size_mb,
            "max_pdf_pages": settings.max_pdf_pages,
            "max_input_chars": settings.max_input_chars,
        },
    }

