import React, { useMemo, useState } from 'react';
import { Columns, FileText, Sparkles } from 'lucide-react';

export default function BeforeAfterCompare({ originalText, simplifiedText }) {
  const [viewMode, setViewMode] = useState('split'); // split | original | simplified

  const diffStats = useMemo(() => {
    const origWords = new Set(
      (originalText || '')
        .toLowerCase()
        .match(/[a-z]{4,}/g) || []
    );
    const simpWordsList = (simplifiedText || '').split(/\s+/).filter(Boolean);
    const origCount = (originalText || '').split(/\s+/).filter(Boolean).length;
    const simpCount = simpWordsList.length;

    const highlightedTokens = (simplifiedText || '').split(/(\s+)/).map((token, idx) => {
      const clean = token.toLowerCase().replace(/[^a-z]/g, '');
      const isNewClarityTerm = clean.length >= 5 && !origWords.has(clean);
      return { token, isNewClarityTerm, idx };
    });

    return { origCount, simpCount, highlightedTokens };
  }, [originalText, simplifiedText]);

  if (!originalText && !simplifiedText) return null;

  return (
    <section aria-label="Before and after comparison" className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-ink-main dark:text-white">
            Before &amp; After Comparison
          </h3>
          <p className="text-xs text-ink-secondary dark:text-slate-400">
            Original: {diffStats.origCount} words &rarr; Simplified: {diffStats.simpCount} words.
            Highlighted phrases introduce clearer phrasing.
          </p>
        </div>

        <div className="inline-flex max-w-full flex-wrap rounded-xl border border-surface-border bg-surface-bg p-1 dark:border-slate-700 dark:bg-slate-800" role="tablist" aria-label="Comparison view mode">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'split'}
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'split'
                ? 'bg-white text-brand-primary shadow-sm dark:bg-slate-900'
                : 'text-ink-secondary hover:text-ink-main dark:text-slate-400'
            }`}
          >
            <Columns className="h-3.5 w-3.5" aria-hidden="true" />
            Side by Side
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'original'}
            onClick={() => setViewMode('original')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'original'
                ? 'bg-white text-brand-primary shadow-sm dark:bg-slate-900'
                : 'text-ink-secondary hover:text-ink-main dark:text-slate-400'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Original
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'simplified'}
            onClick={() => setViewMode('simplified')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'simplified'
                ? 'bg-white text-brand-primary shadow-sm dark:bg-slate-900'
                : 'text-ink-secondary hover:text-ink-main dark:text-slate-400'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Simplified
          </button>
        </div>
      </div>

      <div
        className={`grid gap-4 ${
          viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {(viewMode === 'split' || viewMode === 'original') && (
          <div className="min-w-0 rounded-xl border border-surface-border bg-surface-bg/60 p-4 dark:border-slate-700 dark:bg-slate-800/50">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                Original Source
              </span>
              <span className="text-xs text-ink-secondary">{diffStats.origCount} words</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-main/90 dark:text-slate-200">
              {originalText}
            </p>
          </div>
        )}

        {(viewMode === 'split' || viewMode === 'simplified') && (
          <div className="min-w-0 rounded-xl border border-brand-primary/25 bg-brand-light/40 p-4 dark:border-brand-primary/30 dark:bg-brand-primary/10">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-md bg-brand-primary px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                Simplified Version
              </span>
              <span className="text-xs text-ink-secondary">{diffStats.simpCount} words</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-main dark:text-slate-100">
              {diffStats.highlightedTokens.map((item) =>
                item.isNewClarityTerm ? (
                  <mark
                    key={item.idx}
                    className="rounded bg-brand-primary/15 px-0.5 text-ink-main dark:bg-brand-primary/30 dark:text-white"
                  >
                    {item.token}
                  </mark>
                ) : (
                  <React.Fragment key={item.idx}>{item.token}</React.Fragment>
                )
              )}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

