import React from 'react';
import PublicNavbar from '../../components/PublicNavbar';
import PublicFooter from '../../components/PublicFooter';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <PublicNavbar />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <article className="card space-y-5 p-6 sm:p-10">
          <h1 className="text-3xl font-extrabold dark:text-white">Terms and Conditions</h1>
          <p className="text-xs text-ink-secondary dark:text-slate-400">Last updated: December 2026</p>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">1. Educational Use &amp; Accuracy</h2>
            <p>
              SimplifyMe is designed to assist comprehension, studying, and language learning. While prompts are
              engineered to preserve source meaning and avoid fabricated facts, always verify critical legal, medical,
              or financial decisions against authoritative primary sources.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">2. Acceptable Use</h2>
            <p>
              You agree to upload only documents you have the right to process, and not to abuse automated rate limits
              or attempt unauthorized access to other users&apos; resources.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-ink-secondary dark:text-slate-300">
            <h2 className="text-lg font-bold text-ink-main dark:text-white">3. Service Availability</h2>
            <p>
              We strive for high reliability across all learning tools, PDF extraction, and AI services, and clearly
              surface service or configuration notices whenever external dependencies are unavailable.
            </p>
          </section>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}

