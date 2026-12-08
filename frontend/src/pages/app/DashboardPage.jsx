import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  FileUp,
  Languages,
  HelpCircle,
  BookOpen,
  Activity,
  Bookmark,
  BarChart3,
  Clock,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../contexts/AuthContext';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import OnboardingModal from '../../components/OnboardingModal';

export default function DashboardPage() {
  const { user } = useAuth();
  const { prefs, updatePreferences } = usePreferences();
  const navigate = useNavigate();

  const [quickText, setQuickText] = useState('');
  const [quickError, setQuickError] = useState('');
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showOnboarding, setShowOnboarding] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/api/dashboard/summary');
      setSummary(data);
      if (data?.profile && data.profile.onboarding_completed === false) {
        setShowOnboarding(true);
      }
    } catch (err) {
      setError(err.message || 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCloseOnboarding = async () => {
    setShowOnboarding(false);
    try {
      await updatePreferences({ onboarding_completed: true });
    } catch {
      // ignore if offline
    }
  };

  const handleQuickSimplify = (e) => {
    e.preventDefault();
    setQuickError('');
    if (quickText.trim().length < 15) {
      setQuickError('Please enter at least 15 characters to simplify.');
      return;
    }
    navigate('/app/simplify', { state: { prefillText: quickText.trim(), autoRun: true } });
  };

  const displayName = prefs.full_name || user?.email?.split('@')[0] || 'Learner';
  const stats = summary?.stats || {};
  const usage = summary?.usage || {};

  return (
    <div className="space-y-6">
      <OnboardingModal open={showOnboarding} onClose={handleCloseOnboarding} />

      {/* Welcome Banner & Quick Simplification */}
      <section className="card overflow-hidden bg-gradient-to-br from-white via-white to-brand-light/40 p-6 sm:p-8 dark:from-slate-900 dark:via-slate-900 dark:to-brand-primary/10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-primary">
              Your Learning Workspace
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-ink-main sm:text-3xl dark:text-white">
              Welcome back, {displayName}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
              Understand anything, easily. Paste a tough passage below or jump into a tool.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="btn-secondary text-xs"
          >
            Quick Tour
          </button>
        </div>

        <form onSubmit={handleQuickSimplify} className="mt-5 space-y-3">
          <label htmlFor="quick-simplify-input" className="block text-xs font-semibold text-ink-main dark:text-slate-200">
            Quick Simplification Input
          </label>
          <textarea
            id="quick-simplify-input"
            rows={3}
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Paste any confusing paragraph, medical term, textbook excerpt, or article..."
            className="input-field"
          />
          {quickError && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {quickError}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-ink-secondary dark:text-slate-400">
              Default level: <strong>{prefs.default_explanation_level}</strong>
            </span>
            <button type="submit" className="btn-primary">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Simplify Now
            </button>
          </div>
        </form>
      </section>

      {/* Tool Shortcuts */}
      <section aria-label="Quick tool shortcuts" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: 'Upload PDF',
            desc: 'Extract, summarize & simplify PDFs',
            to: '/app/pdf',
            icon: FileUp,
            accent: 'from-brand-primary to-brand-blue',
          },
          {
            title: 'Translate',
            desc: '12+ languages with audio & RTL',
            to: '/app/translate',
            icon: Languages,
            accent: 'from-indigo-500 to-cyan-500',
          },
          {
            title: 'Quiz Generator',
            desc: 'Test knowledge with AI quizzes',
            to: '/app/quiz',
            icon: HelpCircle,
            accent: 'from-purple-600 to-pink-500',
          },
          {
            title: 'Learning Mode',
            desc: 'Flashcards, goals & study notes',
            to: '/app/learn',
            icon: BookOpen,
            accent: 'from-emerald-500 to-teal-500',
          },
        ].map(({ title, desc, to, icon: Icon, accent }) => (
          <Link
            key={to}
            to={to}
            className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-brand-primary/40"
          >
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-white shadow-sm`}>
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-bold text-ink-main group-hover:text-brand-primary dark:text-white">
                {title}
              </h2>
              <p className="truncate text-xs text-ink-secondary dark:text-slate-400">{desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-secondary transition group-hover:translate-x-0.5 group-hover:text-brand-primary" aria-hidden="true" />
          </Link>
        ))}
      </section>

      {loading ? (
        <LoadingSpinner label="Loading your learning statistics and recent items..." />
      ) : error ? (
        <ErrorBanner title="Could not load dashboard data" message={error} onRetry={loadDashboard} />
      ) : (
        <>
          {/* Learning Statistics & Usage Info */}
          <section aria-label="Learning statistics and usage" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary dark:text-slate-400">
                <span>Simplifications</span>
                <Sparkles className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">{stats.total_simplifications ?? 0}</p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">Saved explanations</p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary dark:text-slate-400">
                <span>Uploaded PDFs</span>
                <FileText className="h-4 w-4 text-brand-blue" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">{stats.total_documents ?? 0}</p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">Private documents</p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary dark:text-slate-400">
                <span>Quizzes &amp; Cards</span>
                <BarChart3 className="h-4 w-4 text-status-success" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">
                {(stats.total_quizzes ?? 0) + (stats.total_flashcards ?? 0)}
              </p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                {stats.total_quizzes ?? 0} quizzes &bull; {stats.total_flashcards ?? 0} flashcards
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary dark:text-slate-400">
                <span>Monthly Usage ({usage.period_month})</span>
                <Clock className="h-4 w-4 text-amber-500" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">{usage.ai_requests_count ?? 0}</p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                AI requests &bull; {((usage.characters_processed ?? 0) / 1000).toFixed(1)}k chars
              </p>
            </div>
          </section>

          {/* Recent Documents, Saved Explanations, Activity */}
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Recent Documents */}
            <section className="card min-w-0 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
                  <FileText className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  Recent Documents
                </h2>
                <Link to="/app/pdf" className="text-xs font-semibold text-brand-primary hover:underline">
                  Manage PDFs
                </Link>
              </div>
              {summary?.recent_documents?.length ? (
                <ul className="space-y-2.5">
                  {summary.recent_documents.map((doc) => (
                    <li key={doc.id}>
                      <Link
                        to="/app/pdf"
                        state={{ selectedDocumentId: doc.id }}
                        className="flex items-center justify-between rounded-xl border border-surface-border p-3 text-sm transition hover:border-brand-primary/40 hover:bg-surface-bg dark:border-slate-800 dark:hover:bg-slate-800/60"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink-main dark:text-white">{doc.filename}</p>
                          <p className="text-xs text-ink-secondary dark:text-slate-400">
                            {doc.page_count} pages {doc.is_scanned ? '• OCR' : ''}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={FileUp}
                  title="No PDFs uploaded yet"
                  description="Upload a PDF to extract chapters, summarize, or ask questions."
                  action={
                    <Link to="/app/pdf" className="btn-primary text-xs">
                      Upload PDF
                    </Link>
                  }
                />
              )}
            </section>

            {/* Saved / Recent Explanations */}
            <section className="card min-w-0 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
                  <Bookmark className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  Saved Explanations
                </h2>
                <Link to="/app/bookmarks" className="text-xs font-semibold text-brand-primary hover:underline">
                  View Bookmarks
                </Link>
              </div>
              {summary?.recent_simplifications?.length ? (
                <ul className="space-y-2.5">
                  {summary.recent_simplifications.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/app/history?open=${item.id}`}
                        className="block rounded-xl border border-surface-border p-3 transition hover:border-brand-primary/40 hover:bg-surface-bg dark:border-slate-800 dark:hover:bg-slate-800/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink-main dark:text-white">
                            {item.title}
                          </p>
                          <span className="shrink-0 rounded-md bg-brand-light px-2 py-0.5 text-[10px] font-bold uppercase text-brand-primary dark:bg-brand-primary/20">
                            {item.tool_type}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-ink-secondary dark:text-slate-400">
                          {item.result_json?.simplified_explanation ||
                            item.result_json?.summary ||
                            item.result_json?.translated_text ||
                            item.result_json?.answer ||
                            'Open saved result'}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Sparkles}
                  title="No saved explanations yet"
                  description="Run your first simplification to see your results here."
                  action={
                    <Link to="/app/simplify" className="btn-primary text-xs">
                      Open Text Simplifier
                    </Link>
                  }
                />
              )}
            </section>

            {/* Recent Activity */}
            <section className="card min-w-0 p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
                  <Activity className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  Recent Activities
                </h2>
                <Link to="/app/history" className="text-xs font-semibold text-brand-primary hover:underline">
                  Full History
                </Link>
              </div>
              {summary?.recent_activity?.length ? (
                <ul className="space-y-3">
                  {summary.recent_activity.map((act) => (
                    <li
                      key={act.id}
                      className="flex items-start gap-3 border-b border-surface-border pb-2.5 last:border-0 last:pb-0 dark:border-slate-800"
                    >
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-primary" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink-main dark:text-white">
                          {act.tool_name}
                        </p>
                        <p className="text-xs text-ink-secondary dark:text-slate-400">
                          {act.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  icon={Activity}
                  title="No activity logged yet"
                  description="Your simplifications, quizzes, and PDF reviews will appear here."
                />
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

