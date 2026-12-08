import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LifeBuoy, CheckCircle2, AlertTriangle, Keyboard, BookOpen } from 'lucide-react';
import { getBackendHealth } from '../../lib/api';

export default function HelpSupportPage() {
  const [health, setHealth] = useState(null);
  const [healthErr, setHealthErr] = useState('');

  useEffect(() => {
    getBackendHealth()
      .then((res) => setHealth(res))
      .catch((err) => setHealthErr(err.message || 'Backend unreachable'));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Friendly guides, accessibility shortcuts, and live service readiness checks.
        </p>
      </div>

      {/* System Status */}
      <section className="card p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
          <LifeBuoy className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          System &amp; Service Readiness
        </h2>
        {healthErr ? (
          <div className="flex items-center gap-2 text-sm text-red-700 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{healthErr}</span>
          </div>
        ) : health ? (
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-surface-border p-3 dark:border-slate-800">
              <p className="font-semibold">Workspace Engine</p>
              <p className="mt-1 flex items-center gap-1 text-status-success font-bold">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Ready ({health.environment})
              </p>
            </div>
            <div className="rounded-xl border border-surface-border p-3 dark:border-slate-800">
              <p className="font-semibold">Simplification &amp; Study AI</p>
              <p className={`mt-1 font-bold ${health.ai_configured ? 'text-status-success' : 'text-amber-700'}`}>
                {health.ai_mode || (health.ai_configured ? 'Configured & Ready' : 'Missing GEMINI_API_KEY')}
              </p>
            </div>
            <div className="rounded-xl border border-surface-border p-3 dark:border-slate-800">
              <p className="font-semibold">Data Persistence</p>
              <p className={`mt-1 font-bold ${health.database_configured ? 'text-status-success' : 'text-amber-700'}`}>
                {health.storage_mode || (health.database_configured ? 'Configured & Ready' : 'Not configured')}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-ink-secondary">Checking service status...</p>
        )}
      </section>

      {/* Tool Guide */}
      <section className="card p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
          <BookOpen className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          Quick Tool Guide
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          {[
            ['Text Simplifier', '/app/simplify', 'Paste difficult text, check the reading difficulty estimate, pick an explanation level, and compare before-and-after results.'],
            ['PDF Simplifier', '/app/pdf', 'Upload PDFs (up to 25 MB). Select detected chapters or page ranges to simplify, summarize, or extract text.'],
            ['Ask Your Document', '/app/ask', 'Ask specific questions about your uploaded PDF and inspect verified page citations.'],
            ['Quizzes & Flashcards', '/app/quiz', 'Turn any simplified passage or PDF into self-grading quizzes and flip flashcards.'],
          ].map(([title, to, desc]) => (
            <Link
              key={title}
              to={to}
              className="rounded-xl border border-surface-border p-4 transition hover:border-brand-primary/50 hover:bg-surface-bg dark:border-slate-800 dark:hover:bg-slate-800/60"
            >
              <h3 className="font-bold text-brand-primary">{title} &rarr;</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary dark:text-slate-400">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Keyboard & Accessibility */}
      <section className="card p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
          <Keyboard className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          Accessibility &amp; Keyboard Tips
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-xs text-ink-secondary dark:text-slate-300">
          <li>Press <strong>Tab</strong> from the top of any page to reveal the &ldquo;Skip to main content&rdquo; link.</li>
          <li>Adjust font size (Small to Extra Large), High Contrast, Dark Mode, and Reduced Motion anytime in <Link to="/app/settings" className="font-semibold text-brand-primary underline">Settings</Link>.</li>
          <li>Every AI output includes a Text-to-Speech bar with Play/Pause/Resume/Stop, speed control, and a readable transcript view.</li>
        </ul>
        <div className="pt-2">
          <Link to="/contact" className="btn-secondary text-xs">
            Contact Support Team
          </Link>
        </div>
      </section>
    </div>
  );
}
