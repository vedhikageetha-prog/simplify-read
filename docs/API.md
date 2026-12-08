# SimplifyMe Backend API Documentation

Base URL (local): `http://127.0.0.1:8000`
Interactive OpenAPI / Swagger UI: `/api/docs`

All `/api/*` endpoints except `/api/health` require a valid Supabase JWT in the `Authorization: Bearer <token>` header.

## Health & Readiness
- `GET /api/health` — Returns service health, `ai_configured`, `database_configured`, `admin_configured`, and upload/input limits.

## Profile & Dashboard
- `GET /api/profile` — Fetch authenticated user's profile and preferences.
- `PATCH /api/profile` — Persist profile fields, theme, font size, accessibility toggles, TTS defaults, and daily study goal.
- `GET /api/dashboard/summary` — Returns aggregated stats, recent PDFs, recent simplifications, activity logs, bookmarks, learning progress, and monthly usage.
- `DELETE /api/account` — Deletes all private storage objects and removes the user via Supabase Admin API (cascading all database rows).

## Simplification, Summarization & Readability
- `POST /api/difficulty` — Computes approximate Flesch-Kincaid reading grade, complex sentences, difficult vocabulary, and readability suggestions.
- `POST /api/simplify` — Simplifies text at one of 5 levels (`Explain Like I'm 10`, `Beginner`, `Intermediate`, `Advanced`, `Expert`) with structured JSON output and optional history saving.
- `POST /api/summarize` — Summarizes pasted text or an uploaded PDF/page range in `concise`, `bullet_points`, `executive`, or `study_notes` style.

## Private PDF Processing & Document Intelligence
- `POST /api/upload-pdf` — Validates PDF header, encryption, size (`<=25MB`), and page count (`<=200`); extracts text & TOC via PyMuPDF; applies Gemini Vision OCR fallback on scanned pages; uploads PDF to private Supabase Storage (`documents/<user_id>/<doc_id>/<filename>`).
- `GET /api/documents` — Lists user's private documents.
- `GET /api/documents/{document_id}` — Returns document metadata, extracted text, TOC, and a short-lived (600s) signed preview URL.
- `POST /api/documents/{document_id}/simplify` — Simplifies full document or selected page range.
- `POST /api/ask-document` — Grounded Q&A over a private document with page references and prompt-injection isolation.
- `POST /api/chapter-summary` — Generates chapter overview, main concepts, definitions, key points, examples, and revision notes.
- `DELETE /api/documents/{document_id}` — Deletes private storage object and document record.

## Translation & Vocabulary
- `POST /api/translate` — Translates text with language auto-detection, Unicode output, and RTL script flag.
- `POST /api/vocabulary` — Explains a word/term in optional context, returns pronunciation, synonyms, example, and translation; optionally saves to `vocabulary_words`.
- `GET /api/vocabulary`, `PATCH /api/vocabulary/{word_id}`, `DELETE /api/vocabulary/{word_id}` — Manage saved wordbook.

## Quizzes, Flashcards & Learning Mode
- `POST /api/generate-quiz` — Generates structured questions (`multiple_choice`, `true_false`, `short_answer`, `fill_in_blank`).
- `GET /api/quizzes`, `POST /api/quizzes/{quiz_id}/submit`, `DELETE /api/quizzes/{quiz_id}` — List, grade, score, and delete quizzes.
- `POST /api/generate-flashcards`, `GET /api/flashcards`, `PATCH /api/flashcards/{card_id}`, `DELETE /api/flashcards/{card_id}` — Generate and study flashcards.
- `GET /api/notes`, `POST /api/notes`, `DELETE /api/notes/{note_id}` — Revision notes CRUD.
- `GET /api/learning-progress` — Daily study minutes and goal completion logs.

## History & Bookmarks
- `GET /api/history` — Paginated history with `tool_type`, `search`, `date_from`, and `date_to` filters.
- `GET /api/history/{id}`, `DELETE /api/history/{id}` — Inspect or remove a history entry.
- `POST /api/bookmarks`, `GET /api/bookmarks`, `DELETE /api/bookmarks/{bookmark_id}` — Bookmark management.

