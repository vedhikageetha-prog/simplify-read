# SimplifyMe Production Deployment Guide

## 1. Supabase Setup (Database, Auth & Private Storage)
1. Create a production Supabase project.
2. Run `supabase/schema.sql` in the **SQL Editor**.
3. Verify under **Table Editor** that RLS is enabled on all 11 tables (`profiles`, `documents`, `simplifications`, `quizzes`, `bookmarks`, `activity_logs`, `flashcards`, `vocabulary_words`, `revision_notes`, `learning_progress`, `usage_tracking`).
4. Verify under **Storage -> Buckets** that the `documents` bucket is **Private** (`public = false`).
5. Under **Authentication -> URL Configuration**, set **Site URL** to your Vercel domain (e.g. `https://simplifyme.vercel.app`) and add `https://simplifyme.vercel.app/**` to **Redirect URLs**.

## 2. Backend Deployment (Render or Railway)

### Option A: Render
- Connect your repository and point Render to `backend/render.yaml` (or create a Web Service with Root Directory `backend`).
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Set environment variables in Render Dashboard:
  - `APP_ENV=production`
  - `GEMINI_API_KEY=<your-google-gemini-key>`
  - `GEMINI_MODEL=gemini-2.5-flash`
  - `SUPABASE_URL=<your-supabase-url>`
  - `SUPABASE_ANON_KEY=<your-supabase-anon-key>`
  - `SUPABASE_SERVICE_ROLE_KEY=<your-supabase-service-role-key>`
  - `ALLOWED_ORIGINS=https://simplifyme.vercel.app`

### Option B: Railway
- Deploy from `backend/` using the included `backend/Procfile`.
- Add the exact same environment variables listed above.

## 3. Frontend Deployment (Vercel)
1. Import the repository in Vercel and set **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. `frontend/vercel.json` automatically configures SPA route rewrites and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
4. Add environment variables in Vercel (never add `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` here):
   - `VITE_API_BASE_URL=https://<your-render-or-railway-backend-domain>`
   - `VITE_SUPABASE_URL=<your-supabase-url>`
   - `VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>`
5. Deploy and verify `https://<your-vercel-domain>/help` shows all three readiness checks green.

