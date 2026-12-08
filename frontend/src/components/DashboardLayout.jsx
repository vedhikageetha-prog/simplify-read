import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Sparkles,
  FileText,
  AlignLeft,
  Languages,
  MessageSquareText,
  HelpCircle,
  BookA,
  BookOpenCheck,
  GraduationCap,
  Layers,
  Bookmark,
  History,
  Settings,
  LifeBuoy,
  Menu,
  X,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../contexts/AuthContext';
import { usePreferences } from '../contexts/PreferencesContext';

export const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/app', icon: LayoutDashboard, end: true },
  { label: 'Text Simplifier', to: '/app/simplify', icon: Sparkles },
  { label: 'PDF Simplifier', to: '/app/pdf', icon: FileText },
  { label: 'Summarizer', to: '/app/summarize', icon: AlignLeft },
  { label: 'Translator', to: '/app/translate', icon: Languages },
  { label: 'Ask Your Document', to: '/app/ask', icon: MessageSquareText },
  { label: 'Quiz Generator', to: '/app/quiz', icon: HelpCircle },
  { label: 'Vocabulary Helper', to: '/app/vocabulary', icon: BookA },
  { label: 'Chapter Summaries', to: '/app/chapters', icon: BookOpenCheck },
  { label: 'Learning Mode', to: '/app/learn', icon: GraduationCap },
  { label: 'Flashcards', to: '/app/flashcards', icon: Layers },
  { label: 'Bookmarks', to: '/app/bookmarks', icon: Bookmark },
  { label: 'History', to: '/app/history', icon: History },
  { label: 'Settings', to: '/app/settings', icon: Settings },
  { label: 'Help and Support', to: '/app/help', icon: LifeBuoy },
];

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { prefs, updatePreferences } = usePreferences();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const toggleTheme = () => {
    updatePreferences({ theme: prefs.theme === 'dark' ? 'light' : 'dark' });
  };

  const displayName = prefs.full_name || user?.email?.split('@')[0] || 'Learner';

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-surface-border px-5 py-4 dark:border-slate-800">
        <Link to="/app" onClick={onNavigate} aria-label="SimplifyMe Dashboard">
          <Logo size="sm" showTagline />
        </Link>
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-surface-bg lg:hidden dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      <nav aria-label="Workspace navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {SIDEBAR_ITEMS.map(({ label, to, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'text-ink-main/80 hover:bg-surface-bg hover:text-ink-main dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-surface-border p-4 dark:border-slate-800">
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-surface-bg px-3 py-2 dark:bg-slate-800/70">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink-main dark:text-white">{displayName}</p>
            <p className="truncate text-[11px] text-ink-secondary dark:text-slate-400">
              {user?.email}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={prefs.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-white hover:text-brand-primary dark:hover:bg-slate-700"
          >
            {prefs.theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-surface-border px-3 py-2 text-xs font-semibold text-ink-main transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-red-950/40 dark:hover:text-red-300"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-bg text-ink-main dark:bg-slate-950 dark:text-slate-100">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-surface-border bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 border-r border-surface-border bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <SidebarContent onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-2 border-b border-surface-border bg-white/90 px-4 py-3 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/90">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open workspace navigation"
            className="rounded-xl border border-surface-border p-2 text-ink-main dark:border-slate-700 dark:text-slate-200"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <Link to="/app" aria-label="SimplifyMe Home">
            <Logo size="sm" />
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="rounded-xl border border-surface-border p-2 text-ink-main dark:border-slate-700 dark:text-slate-200"
          >
            {prefs.theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </header>

        <main id="main-content" className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

