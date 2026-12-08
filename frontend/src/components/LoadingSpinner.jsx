import React from 'react';
import { Loader2 } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-6 w-6';
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-6 text-center" role="status" aria-live="polite">
      <Loader2 className={`${iconSize} animate-spin text-brand-primary`} aria-hidden="true" />
      <span className="text-sm font-medium text-ink-secondary dark:text-slate-400">{label}</span>
    </div>
  );
}

