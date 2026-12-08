import React from 'react';
import { Gauge, Lightbulb, AlertTriangle } from 'lucide-react';

export default function DifficultyEstimatorCard({ estimate, title = 'Reading Difficulty Estimate' }) {
  if (!estimate) return null;

  return (
    <section aria-label={title} className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          <h3 className="text-sm font-bold text-ink-main dark:text-white">{title}</h3>
        </div>
        <span className="rounded-full bg-brand-light px-2.5 py-0.5 text-xs font-semibold text-brand-primary dark:bg-brand-primary/20">
          {estimate.approximate_level} (~Grade {estimate.reading_grade_estimate})
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 text-center sm:grid-cols-3">
        <div className="min-w-0 rounded-xl bg-surface-bg p-2 dark:bg-slate-800">
          <p className="text-[11px] text-ink-secondary dark:text-slate-400">Words</p>
          <p className="text-sm font-bold text-ink-main dark:text-white">{estimate.word_count}</p>
        </div>
        <div className="min-w-0 rounded-xl bg-surface-bg p-2 dark:bg-slate-800">
          <p className="text-[11px] text-ink-secondary dark:text-slate-400">Avg Sentence</p>
          <p className="text-sm font-bold text-ink-main dark:text-white">
            {estimate.average_sentence_length} w
          </p>
        </div>
        <div className="min-w-0 rounded-xl bg-surface-bg p-2 dark:bg-slate-800">
          <p className="text-[11px] text-ink-secondary dark:text-slate-400">Dense Sentences</p>
          <p className="text-sm font-bold text-ink-main dark:text-white">
            {estimate.complex_sentence_count}
          </p>
        </div>
      </div>

      {estimate.difficult_vocabulary?.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-ink-main dark:text-slate-200">
            Complex Vocabulary Detected:
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {estimate.difficult_vocabulary.map((word) => (
              <span
                key={word}
                className="rounded-lg border border-surface-border bg-surface-bg px-2 py-0.5 text-xs text-ink-main dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                {word}
              </span>
            ))}
          </div>
        </div>
      )}

      {estimate.suggestions?.length > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50/70 p-2.5 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
          <div className="flex items-center gap-1.5 font-semibold">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Readability Suggestions
          </div>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {estimate.suggestions.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-ink-secondary dark:text-slate-400">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        {estimate.disclaimer}
      </p>
    </section>
  );
}

