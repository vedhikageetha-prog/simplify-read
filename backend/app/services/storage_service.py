"""Private Supabase Storage service for uploaded PDFs and signed URLs."""

import logging
from typing import Optional
from supabase import Client

logger = logging.getLogger(__name__)

DOCUMENTS_BUCKET = "documents"


def upload_private_pdf(
    db: Client,
    user_id: str,
    document_id: str,
    filename: str,
    pdf_bytes: bytes,
) -> str:
    """Upload PDF to private Supabase Storage inside user's scoped folder."""
    storage_path = f"{user_id}/{document_id}/{filename}"
    db.storage.from_(DOCUMENTS_BUCKET).upload(
        path=storage_path,
        file=pdf_bytes,
        file_options={"content-type": "application/pdf", "upsert": "true"},
    )
    return storage_path


def create_signed_pdf_url(
    db: Client, storage_path: str, expires_in_seconds: int = 600
) -> Optional[str]:
    """Generate a short-lived private signed URL for PDF preview."""
    if not storage_path:
        return None
    try:
        res = db.storage.from_(DOCUMENTS_BUCKET).create_signed_url(
            storage_path, expires_in_seconds
        )
        if isinstance(res, dict):
            return res.get("signedURL") or res.get("signedUrl")
        return getattr(res, "signed_url", None)
    except Exception as exc:
        logger.warning("Failed to create signed URL for %s: %s", storage_path, exc)
        return None


def delete_private_pdf(db: Client, storage_path: str) -> None:
    """Delete a private PDF from Supabase Storage."""
    if not storage_path:
        return
    try:
        db.storage.from_(DOCUMENTS_BUCKET).remove([storage_path])
    except Exception as exc:
        logger.warning("Failed to delete storage object %s: %s", storage_path, exc)

