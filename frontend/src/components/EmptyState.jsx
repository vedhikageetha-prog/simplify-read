import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-surface-border bg-white/60 px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900/40">
      {Icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-light text-brand-primary dark:bg-brand-primary/20">
          <Icon className="h-6 w-6" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-base font-semibold text-ink-main dark:text-white">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-ink-secondary dark:text-slate-400">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

