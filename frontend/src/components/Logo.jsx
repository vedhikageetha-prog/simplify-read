import React, { useId } from 'react';

export default function Logo({ size = 'md', showTagline = false }) {
  const uid = useId().replace(/:/g, '');
  const gradId = `simplifymeGrad_${uid}`;
  const sparkId = `sparkGrad_${uid}`;

  const sizes = {
    sm: { img: 'h-8 w-8', title: 'text-lg' },
    md: { img: 'h-9 w-9', title: 'text-xl' },
    lg: { img: 'h-11 w-11', title: 'text-2xl' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="SimplifyMe official logo"
        className={`${s.img} rounded-xl shadow-sm shrink-0`}
      >
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7057E8" />
            <stop offset="55%" stopColor="#5B43D1" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
          <linearGradient id={sparkId} x1="14" y1="14" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#E0E7FF" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${gradId})`} />
        <path
          d="M15 17.5C15 15.8431 16.3431 14.5 18 14.5H25.5C27.1569 14.5 28.5 15.8431 28.5 17.5V20.5H20.5C18.8431 20.5 17.5 21.8431 17.5 23.5V26.5H18C16.3431 26.5 15 25.1569 15 23.5V17.5Z"
          fill={`url(#${sparkId})`}
          fillOpacity="0.95"
        />
        <path
          d="M20 25C20 23.3431 21.3431 22 23 22H30C31.6569 22 33 23.3431 33 25V30.5C33 32.1569 31.6569 33.5 30 33.5H23C21.3431 33.5 20 32.1569 20 30.5V25Z"
          fill="#FFFFFF"
        />
        <path
          d="M26.5 24.7L27.4 26.9L29.6 27.8L27.4 28.7L26.5 30.9L25.6 28.7L23.4 27.8L25.6 26.9L26.5 24.7Z"
          fill="#7057E8"
        />
      </svg>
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
