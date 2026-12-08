import React from 'react';
import { Sparkles, FileText, Brain, CheckCircle2, X } from 'lucide-react';

export default function OnboardingModal({ open, onClose }) {
  if (!open) return null;

  const steps = [
    {
      icon: Sparkles,
      title: '1. Simplify Any Text',
      desc: 'Paste dense paragraphs and choose from 5 levels — from "Explain Like I\'m 10" to "Expert".',
    },
    {
      icon: FileText,
      title: '2. Upload & Chat with PDFs',
      desc: 'Upload private PDFs to summarize chapters, simplify selected pages, and ask grounded questions.',
    },
    {
      icon: Brain,
      title: '3. Retain What You Learn',
      desc: 'Turn any explanation into flashcards, quizzes, vocabulary lists, or listen via Text-to-Speech.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
    >
      <div className="card relative max-h-[90vh] w-full max-w-xl overflow-y-auto p-6 sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close welcome guide"
          className="absolute right-4 top-4 rounded-xl p-2 text-ink-secondary hover:bg-surface-bg hover:text-ink-main dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1 text-xs font-semibold text-brand-primary dark:bg-brand-primary/20">
          Welcome to SimplifyMe
        </div>
        <h2 id="onboarding-title" className="mt-3 text-2xl font-extrabold text-ink-main dark:text-white">
          Understand Anything, Easily.
        </h2>
        <p className="mt-1.5 text-sm text-ink-secondary dark:text-slate-400">
          Here is a quick 3-step overview to get the most out of your learning workspace.
        </p>

        <div className="mt-6 space-y-4">
          {steps.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="flex items-start gap-3.5 rounded-2xl border border-surface-border bg-surface-bg/60 p-4 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary text-white">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-ink-main dark:text-white">{title}</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary dark:text-slate-400">{desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button type="button" onClick={onClose} className="btn-primary">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Start Learning
          </button>
        </div>
      </div>
    </div>
  );
}

