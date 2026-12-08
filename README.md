# SimplifyMe — AI-Powered Information Simplification & Learning Platform

> **"Understand Anything, Easily."**

SimplifyMe is a full-stack, accessibility-first educational SaaS platform built with **React + Vite + Tailwind CSS**, **Python + FastAPI**, **Supabase (PostgreSQL + Auth + Private Storage + RLS)**, **PyMuPDF**, **Web Speech API**, and **Google Gemini API**.

---

## Key Features

- **Public Landing Experience**: Interactive 5-level simplification preview, feature showcase, how-it-works guide, sample personas, FAQ accordion, Privacy Policy, Terms, About, and Contact pages.
- **Complete Authentication**: Email/password registration, email verification, password reset & recovery, session persistence, protected routes, and permanent account deletion.
- **15-Tool Learning Workspace**:
  1. **Dashboard** — Welcome banner, quick simplifier, tool shortcuts, recent PDFs, saved explanations, recent activity, learning stats, and monthly usage.
  2. **Text Simplifier** — 5 levels (`Explain Like I'm 10` to `Expert`), 5 study options, live approximate Difficulty Estimator, Before & After side-by-side comparison, TTS, Copy/Download/Save/Bookmark, and 1-click Translate/Quiz/Flashcards.
  3. **PDF Simplifier** — Drag-and-drop private upload, signed-URL PDF preview, TOC chapter detection, page-range selection, PyMuPDF text extraction + Gemini Vision OCR fallback for scanned PDFs, error handling for encrypted/corrupted/unsupported files.
  4. **Summarizer** — Summarize text or PDFs in Concise, Bullet Point, Executive, or Study Notes styles with difficult-paragraph breakdowns.
  5. **Translator** — Auto-detect + 12 core languages (English, Tamil, Hindi, Malayalam, Telugu, Kannada, Spanish, French, German, Arabic, Chinese, Japanese) + custom languages, swap, Unicode & RTL support, audio & download.
  6. **Ask Your Document** — Grounded document Q&A with verified `[Page N]` citations, supporting quotes, and prompt-injection protection (`<UNTRUSTED_SOURCE_DATA>`).
  7. **Quiz Generator** — Multiple Choice, True/False, Short Answer, and Fill-in-the-Blank quizzes with Easy/Medium/Hard/Custom difficulty, Practice vs Test mode, automatic scoring, and answer review.
  8. **Vocabulary Helper** — Plain meaning, definition, pronunciation, examples, synonyms, contextual meaning, translation, and saved personal Wordbook.
  9. **Chapter Summaries** — Structured chapter overviews, main concepts, definitions, key points, examples, and revision notes.
  10. **Learning Mode** — Daily study goals, streak tracking, saved revision notes, and revision history.
  11. **Flashcards** — Generate decks from text or PDFs, flip study player with hints and mastery tracking.
  12. **Bookmarks** — Filterable saved items across tools.
  13. **History** — Searchable, tool-filtered, date-filtered, paginated history with reopen/bookmark/delete.
  14. **Settings** — Profile, preferred language, default level, Light/Dark mode, font size scaling, High Contrast, Reduced Motion, TTS preferences, password update, and account deletion.
  15. **Help & Support** — Live backend/AI/database readiness check, tool guide, and accessibility shortcuts.

---

## Project Structure

```
simplifyme/
├── supabase/schema.sql       # PostgreSQL tables, triggers, RLS policies, private storage bucket
├── backend/                  # FastAPI + PyMuPDF + Gemini + Supabase backend
│   ├── app/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # React + Vite + Tailwind CSS + Lucide frontend
│   ├── public/logo.svg
│   ├── src/
│   ├── package.json
│   └── .env.example
└── docs/
    ├── API.md
    ├── TESTING.md
    └── DEPLOYMENT.md
```

---

## Local Installation & Setup

### 1. Database & Auth (Supabase)
1. Create a new project in [Supabase](https://supabase.com).
2. Open **SQL Editor** and execute the entire contents of `supabase/schema.sql`.
   - This creates all 11 tables, `handle_new_user()` trigger, strict RLS ownership policies, and the private `documents` storage bucket.
3. In **Authentication -> URL Configuration**, add `http://localhost:5173` (and your production Vercel URL) to Redirect URLs.

### 2. Backend Setup (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```
Edit `backend/.env` and fill in:
- `GEMINI_API_KEY` (from Google AI Studio)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (from Supabase Project Settings -> API)

Start the backend server:
```bash
uvicorn app.main:app --reload --port 8000
```
API docs are available at `http://127.0.0.1:8000/api/docs`.

### 3. Frontend Setup (React + Vite)
```bash
cd frontend
npm install
cp .env.example .env
```
Edit `frontend/.env` and fill in:
- `VITE_API_BASE_URL=http://127.0.0.1:8000`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Start the frontend dev server:
```bash
npm run dev
```
Open `http://localhost:5173`.

---

## Running Tests

- **Backend tests**:
  ```bash
  cd backend
  .venv\Scripts\pytest.exe tests -v
  ```
- **Frontend tests & production build**:
  ```bash
  cd frontend
  npm test
  npm run build
  ```

See [docs/API.md](docs/API.md), [docs/TESTING.md](docs/TESTING.md), and [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for detailed guides.

