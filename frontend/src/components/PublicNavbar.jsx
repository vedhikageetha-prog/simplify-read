import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Sparkles } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../contexts/AuthContext';

export default function PublicNavbar() {
  const [open, setOpen] = useState(false);
  const { user, enterDemoMode } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleOpenWorkspace = () => {
    setOpen(false);
    if (!user) enterDemoMode();
    navigate('/app');
  };

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Features', to: '/#features' },
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'About', to: '/about' },
  ];

  const handleNavClick = (e, to) => {
    setOpen(false);
    if (to.startsWith('/#')) {
      e.preventDefault();
      const id = to.slice(2);
      if (location.pathname !== '/') {
        navigate('/');
        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 80);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-surface-border/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <nav aria-label="Primary navigation" className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" aria-label="SimplifyMe Home" className="rounded-xl focus-visible:outline-none">
          <Logo size="md" />
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {navLinks.map((item) => (
            <Link
              key={item.label}
              to={item.to}
              onClick={(e) => handleNavClick(e, item.to)}
              className="text-sm font-medium text-ink-main/80 transition hover:text-brand-primary dark:text-slate-300 dark:hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <Link to="/app" className="btn-primary">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">
                Login
              </Link>
              <Link to="/signup" className="btn-secondary">
                Sign Up
              </Link>
              <button type="button" onClick={handleOpenWorkspace} className="btn-primary">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Open Workspace
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl border border-surface-border p-2 text-ink-main md:hidden dark:border-slate-700 dark:text-slate-200"
          aria-expanded={open}
          aria-controls="mobile-public-menu"
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </nav>

      {open && (
        <div
          id="mobile-public-menu"
          className="border-t border-surface-border bg-white px-4 pb-5 pt-3 md:hidden dark:border-slate-800 dark:bg-slate-950"
        >
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                onClick={(e) => handleNavClick(e, item.to)}
                className="rounded-xl px-3 py-2.5 text-base font-medium text-ink-main hover:bg-surface-bg dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-col gap-2.5 border-t border-surface-border pt-3 dark:border-slate-800">
              {user ? (
                <Link to="/app" onClick={() => setOpen(false)} className="btn-primary w-full">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <button type="button" onClick={handleOpenWorkspace} className="btn-primary w-full">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Open Workspace
                  </button>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary w-full">
                    Login
                  </Link>
                  <Link to="/signup" onClick={() => setOpen(false)} className="btn-secondary w-full">
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

