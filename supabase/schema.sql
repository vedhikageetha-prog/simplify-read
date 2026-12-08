-- ============================================================================
-- SimplifyMe PostgreSQL / Supabase Database Schema
-- Tagline: "Understand Anything, Easily."
-- ============================================================================
-- Execute this script in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- It creates all application tables, indexes, triggers, Row Level Security
-- (RLS) policies, and the private storage bucket for uploaded PDFs.
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Helper trigger function for updated_at timestamps
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. PROFILES (User Profile & Persistent Preferences)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    preferred_language TEXT NOT NULL DEFAULT 'English',
    default_explanation_level TEXT NOT NULL DEFAULT 'Beginner'
        CHECK (default_explanation_level IN ('Explain Like I''m 10', 'Beginner', 'Intermediate', 'Advanced', 'Expert')),
    theme TEXT NOT NULL DEFAULT 'light'
        CHECK (theme IN ('light', 'dark')),
    font_size TEXT NOT NULL DEFAULT 'medium'
        CHECK (font_size IN ('small', 'medium', 'large', 'xlarge')),
    reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
    high_contrast BOOLEAN NOT NULL DEFAULT FALSE,
    tts_voice TEXT NOT NULL DEFAULT '',
    tts_rate NUMERIC(3, 2) NOT NULL DEFAULT 1.00 CHECK (tts_rate >= 0.5 AND tts_rate <= 2.0),
    daily_goal_minutes INTEGER NOT NULL DEFAULT 15 CHECK (daily_goal_minutes >= 5 AND daily_goal_minutes <= 240),
    save_history BOOLEAN NOT NULL DEFAULT TRUE,
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Automatically create a profile row when a new user registers in Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. DOCUMENTS (Uploaded PDFs & Extracted Content)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    filename TEXT NOT NULL,
    storage_path TEXT NOT NULL,
    file_size_bytes BIGINT NOT NULL DEFAULT 0,
    page_count INTEGER NOT NULL DEFAULT 0,
    mime_type TEXT NOT NULL DEFAULT 'application/pdf',
    status TEXT NOT NULL DEFAULT 'ready'
        CHECK (status IN ('processing', 'ready', 'ocr_partial', 'error')),
    is_scanned BOOLEAN NOT NULL DEFAULT FALSE,
    processing_notes TEXT NOT NULL DEFAULT '',
    toc_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    extracted_text TEXT NOT NULL DEFAULT '',
    page_texts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_documents_user_created
    ON public.documents (user_id, created_at DESC);

CREATE TRIGGER set_documents_updated_at
    BEFORE UPDATE ON public.documents
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. SIMPLIFICATIONS (History of Simplifications, Summaries, Translations, Q&A)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.simplifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    tool_type TEXT NOT NULL
        CHECK (tool_type IN ('simplify', 'summarize', 'translate', 'chapter_summary', 'ask_document', 'pdf_simplify')),
    title TEXT NOT NULL DEFAULT 'Untitled',
    source_text TEXT NOT NULL,
    result_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    explanation_level TEXT,
    options_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    source_language TEXT,
    target_language TEXT,
    difficulty_estimate_json JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_simplifications_user_created
    ON public.simplifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_simplifications_user_tool
    ON public.simplifications (user_id, tool_type, created_at DESC);

-- ----------------------------------------------------------------------------
-- 4. QUIZZES (Generated Quizzes & Score History)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    title TEXT NOT NULL DEFAULT 'Practice Quiz',
    difficulty TEXT NOT NULL DEFAULT 'Medium',
    question_count INTEGER NOT NULL DEFAULT 5,
    question_types_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    questions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    last_score INTEGER,
    total_questions INTEGER,
    attempts_count INTEGER NOT NULL DEFAULT 0,
    last_answers_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    last_attempted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_created
    ON public.quizzes (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 5. BOOKMARKS (Saved Items Across Tools)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL
        CHECK (item_type IN ('simplification', 'document', 'quiz', 'flashcard_deck', 'vocabulary', 'note')),
    item_id UUID NOT NULL,
    title TEXT NOT NULL DEFAULT 'Bookmarked Item',
    summary TEXT NOT NULL DEFAULT '',
    tool_type TEXT NOT NULL DEFAULT 'simplify',
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, item_type, item_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user_created
    ON public.bookmarks (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. ACTIVITY LOGS (Recent Learning Activities & Audit Trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    action_type TEXT NOT NULL,
    tool_name TEXT NOT NULL,
    resource_id UUID,
    description TEXT NOT NULL DEFAULT '',
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created
    ON public.activity_logs (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 7. FLASHCARDS (Decks & Spaced Practice Cards)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.flashcards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    deck_name TEXT NOT NULL DEFAULT 'General Deck',
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    simplification_id UUID REFERENCES public.simplifications(id) ON DELETE SET NULL,
    front_text TEXT NOT NULL,
    back_text TEXT NOT NULL,
    hint TEXT NOT NULL DEFAULT '',
    mastery_level TEXT NOT NULL DEFAULT 'new'
        CHECK (mastery_level IN ('new', 'learning', 'mastered')),
    review_count INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flashcards_user_deck
    ON public.flashcards (user_id, deck_name, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. VOCABULARY WORDS (Saved Personal Wordbook)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vocabulary_words (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    word TEXT NOT NULL,
    simple_meaning TEXT NOT NULL DEFAULT '',
    definition TEXT NOT NULL DEFAULT '',
    pronunciation TEXT NOT NULL DEFAULT '',
    example_sentence TEXT NOT NULL DEFAULT '',
    synonyms_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    contextual_meaning TEXT NOT NULL DEFAULT '',
    translation TEXT NOT NULL DEFAULT '',
    target_language TEXT NOT NULL DEFAULT 'English',
    mastery_status TEXT NOT NULL DEFAULT 'learning'
        CHECK (mastery_status IN ('learning', 'mastered')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_user_created
    ON public.vocabulary_words (user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. REVISION NOTES (Saved Concepts & Study Notes for Learning Mode)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.revision_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    document_id UUID REFERENCES public.documents(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    content_markdown TEXT NOT NULL DEFAULT '',
    key_concepts_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_revision_notes_updated_at
    BEFORE UPDATE ON public.revision_notes
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 10. LEARNING PROGRESS (Daily Learning Goals & Streaks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    activity_date DATE NOT NULL DEFAULT CURRENT_DATE,
    simplifications_count INTEGER NOT NULL DEFAULT 0,
    quizzes_completed INTEGER NOT NULL DEFAULT 0,
    flashcards_reviewed INTEGER NOT NULL DEFAULT 0,
    words_saved INTEGER NOT NULL DEFAULT 0,
    minutes_studied INTEGER NOT NULL DEFAULT 0,
    goal_met BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, activity_date)
);

-- ----------------------------------------------------------------------------
-- 11. USAGE TRACKING (Monthly AI & Storage Usage Info)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.usage_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    period_month TEXT NOT NULL,
    ai_requests_count INTEGER NOT NULL DEFAULT 0,
    pdf_uploads_count INTEGER NOT NULL DEFAULT 0,
    characters_processed BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, period_month)
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Users must NEVER access another user's private records.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simplifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_words ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.revision_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_tracking ENABLE ROW LEVEL SECURITY;

-- Profiles policies (id = auth.uid())
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
    ON public.profiles FOR INSERT
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can delete own profile"
    ON public.profiles FOR DELETE
    USING (auth.uid() = id);

-- Ownership policies for user_id-scoped tables
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'documents',
        'simplifications',
        'quizzes',
        'bookmarks',
        'activity_logs',
        'flashcards',
        'vocabulary_words',
        'revision_notes',
        'learning_progress',
        'usage_tracking'
    ]
    LOOP
        EXECUTE format('CREATE POLICY "Select own %I" ON public.%I FOR SELECT USING (auth.uid() = user_id);', tbl, tbl);
        EXECUTE format('CREATE POLICY "Insert own %I" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id);', tbl, tbl);
        EXECUTE format('CREATE POLICY "Update own %I" ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);', tbl, tbl);
        EXECUTE format('CREATE POLICY "Delete own %I" ON public.%I FOR DELETE USING (auth.uid() = user_id);', tbl, tbl);
    END LOOP;
END $$;

-- ============================================================================
-- SUPABASE PRIVATE STORAGE BUCKET FOR PDFs
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents',
    'documents',
    FALSE,
    26214400, -- 25 MB limit
    ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
    public = FALSE,
    file_size_limit = 26214400,
    allowed_mime_types = ARRAY['application/pdf'];

-- Storage RLS: users can only read/write/delete inside their own "<user_id>/..." folder
CREATE POLICY "Users upload own PDFs"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users read own PDFs"
    ON storage.objects FOR SELECT
    USING (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

CREATE POLICY "Users delete own PDFs"
    ON storage.objects FOR DELETE
    USING (
        bucket_id = 'documents'
        AND auth.uid()::text = (storage.foldername(name))[1]
    );

