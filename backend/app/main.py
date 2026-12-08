"""SimplifyMe FastAPI Application Entrypoint."""

import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.routers import auth_profile, documents, health, history, language, learning, simplify

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

settings = get_settings()

app = FastAPI(
    title="SimplifyMe API",
    description="AI-Powered Information Simplification and Learning Platform Backend",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logging.getLogger("simplifyme").exception("Unhandled server error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected error occurred on the server. Please try again shortly."
        },
    )


@app.get("/")
def root():
    return {
        "name": "SimplifyMe API",
        "tagline": "Understand Anything, Easily.",
        "docs": "/api/docs",
        "health": "/api/health",
    }


app.include_router(health.router)
app.include_router(auth_profile.router)
app.include_router(simplify.router)
app.include_router(documents.router)
app.include_router(language.router)
app.include_router(learning.router)
app.include_router(history.router)

