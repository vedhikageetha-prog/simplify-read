import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

export default function PublicFooter() {
  return (
    <footer className="border-t border-surface-border bg-white py-12 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo size="md" showTagline />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-secondary dark:text-slate-400">
              SimplifyMe transforms dense documents, textbooks, technical articles, and unfamiliar concepts
              into clear, trustworthy explanations tailored to your pace.
            </p>
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-light px-3 py-1 text-xs font-medium text-brand-primary dark:bg-brand-primary/20">
              Designed for WCAG 2.2 AA Accessibility
            </p>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-ink-main dark:text-white">
              Platform
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary dark:text-slate-400">
              <li><Link to="/" className="hover:text-brand-primary">Home</Link></li>
              <li><Link to="/about" className="hover:text-brand-primary">About SimplifyMe</Link></li>
              <li><Link to="/signup" className="hover:text-brand-primary">Create Free Account</Link></li>
              <li><Link to="/login" className="hover:text-brand-primary">Sign In</Link></li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-ink-main dark:text-white">
              Legal & Support
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-secondary dark:text-slate-400">
              <li><Link to="/privacy" className="hover:text-brand-primary">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-brand-primary">Terms and Conditions</Link></li>
              <li><Link to="/contact" className="hover:text-brand-primary">Contact Us</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-surface-border pt-6 text-xs text-ink-secondary sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>&copy; {new Date().getFullYear()} SimplifyMe. Understand Anything, Easily.</p>
          <p>Private by design. Your documents are never shared publicly.</p>
        </div>
      </div>
    </footer>
  );
}

