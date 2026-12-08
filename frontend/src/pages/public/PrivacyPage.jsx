import React from 'react';
import PublicNavbar from '../../components/PublicNavbar';
import PublicFooter from '../../components/PublicFooter';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <article className="card space-y-5 p-6 sm:p-10">
          <h1 className="text-3xl font-extrabold dark:text-white">Privacy Policy</h1>
          <p className="text-xs text-ink-secondary dark:text-slate-400">Last updated: December 2026</p>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">1. Data Ownership &amp; Isolation</h2>
            <p>
              Your uploaded PDFs, simplified explanations, quizzes, flashcards, vocabulary lists, and bookmarks belong
              solely to your account. SimplifyMe enforces database Row Level Security (RLS) and private storage paths
              so other users can never access your records.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">2. AI Processing &amp; Security</h2>
            <p>
              Submitted text and extracted document passages are sent over encrypted server-side connections to the AI
              processing provider strictly to generate your requested explanations, summaries, translations, or quizzes.
              API credentials are never exposed in your browser.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">3. Your Controls &amp; Account Deletion</h2>
            <p>
              You may toggle history saving, delete individual history items or uploaded documents at any time, or
              permanently delete your entire account and associated storage objects from Settings.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}

