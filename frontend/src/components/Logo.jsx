import React from 'react';

export default function Logo({ size = 'md', showTagline = false, to = '/' }) {
  const sizes = {
    sm: { img: 'h-8 w-8', title: 'text-lg' },
    md: { img: 'h-9 w-9', title: 'text-xl' },
    lg: { img: 'h-11 w-11', title: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <img
        src="/logo.svg"
        alt="SimplifyMe official logo"
        className={`${s.img} rounded-xl shadow-sm shrink-0`}
      />
      <div className="leading-tight">
        <span className={`${s.title} font-extrabold tracking-tight text-ink-main dark:text-white`}>
          Simplify<span className="bg-gradient-to-r from-brand-primary to-brand-blue bg-clip-text text-transparent">Me</span>
        </span>
        {showTagline && (
          <p className="text-[11px] font-medium text-ink-secondary dark:text-slate-400">
            Understand Anything, Easily.
          </p>
        )}
      </div>
    </div>
  );
}

