"""Authentication, authorization, rate limiting, and input sanitization."""

from collections import defaultdict, deque
from dataclasses import dataclass
import re
import time
from typing import Deque, Dict, Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import httpx
import jwt

from app.config import Settings, get_settings

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass
class AuthenticatedUser:
    """Verified Supabase user identity extracted from JWT."""

    id: str
    email: str
    access_token: str


class InMemoryRateLimiter:
    """Sliding-window per-user/IP rate limiter."""

    def __init__(self) -> None:
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        bucket = self._hits[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=(
                    "You are sending requests too quickly. Please wait a moment "
                    "and try again."
                ),
            )
        bucket.append(now)


rate_limiter = InMemoryRateLimiter()


def sanitize_text_input(raw: str, max_chars: int = 60000) -> str:
    """Normalize whitespace, strip dangerous control characters, enforce max length."""
    if not raw:
        return ""
    # Remove null bytes and non-printable control chars except newline/tab
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", "", raw)
    cleaned = cleaned.strip()
    if len(cleaned) > max_chars:
        cleaned = cleaned[:max_chars]
    return cleaned


def sanitize_filename(filename: str) -> str:
    """Strip path traversal and unsafe characters from uploaded filenames."""
    base = filename.replace("\\", "/").split("/")[-1]
    safe = re.sub(r"[^a-zA-Z0-9._\-\s]", "_", base).strip()
    return safe[:180] or "document.pdf"


async def verify_supabase_token(
    token: str, settings: Settings
) -> Optional[AuthenticatedUser]:
    """Verify JWT using Supabase Auth API (authoritative) or JWT secret fallback."""
    if not settings.is_supabase_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Authentication service is not configured. Please set SUPABASE_URL "
                "and SUPABASE_ANON_KEY in backend/.env."
            ),
        )

    # First try authoritative Supabase Auth endpoint so deleted/revoked sessions fail immediately
    auth_url = f"{settings.supabase_url.rstrip('/')}/auth/v1/user"
    headers = {
        "apikey": settings.supabase_anon_key,
        "Authorization": f"Bearer {token}",
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(auth_url, headers=headers)
        if resp.status_code == 200:
            data = resp.json()
            user_id = data.get("id")
            if user_id:
                return AuthenticatedUser(
                    id=user_id,
                    email=data.get("email", ""),
                    access_token=token,
                )
        if resp.status_code in (401, 403):
            return None
    except httpx.HTTPError:
        # Fallback to local HS256 verification only if JWT secret is configured and network hiccups
        if settings.supabase_jwt_secret:
            try:
                payload = jwt.decode(
                    token,
                    settings.supabase_jwt_secret,
                    algorithms=["HS256"],
                    audience="authenticated",
                )
                sub = payload.get("sub")
                if sub:
                    return AuthenticatedUser(
                        id=sub,
                        email=payload.get("email", ""),
                        access_token=token,
                    )
            except jwt.PyJWTError:
                return None
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to reach authentication service. Please try again shortly.",
        )

    return None


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
) -> AuthenticatedUser:
    """FastAPI dependency enforcing valid Bearer authentication and rate limiting."""
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to continue.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = await verify_supabase_token(credentials.credentials, settings)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has expired or is invalid. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    rate_limiter.check(f"user:{user.id}", settings.rate_limit_per_minute)
    return user

