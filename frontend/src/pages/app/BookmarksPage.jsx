import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Trash2, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';

export default function BookmarksPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filterTool, setFilterTool] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookmarks = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/bookmarks');
      setItems(res?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load bookmarks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookmarks();
  }, []);

  const handleRemove = async (id) => {
    try {
      await apiRequest(`/api/bookmarks/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to remove bookmark.');
    }
  };

  const filtered = filterTool === 'all' ? items : items.filter((b) => b.tool_type === filterTool);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold dark:text-white">Bookmarks</h1>
          <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
            Quickly reopen your favorite simplified explanations, summaries, and study resources.
          </p>
        </div>

        <select
          aria-label="Filter bookmarks by tool"
          value={filterTool}
          onChange={(e) => setFilterTool(e.target.value)}
          className="input-field w-auto"
        >
          <option value="all">All Tools</option>
          <option value="simplify">Text Simplifier</option>
          <option value="summarize">Summarizer</option>
          <option value="pdf_simplify">PDF Simplifier</option>
        </select>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadBookmarks} />}
      {loading ? (
        <LoadingSpinner label="Loading your bookmarks..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No bookmarks found"
          description="Click the Bookmark button on any simplified explanation or summary to save it here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((item) => (
            <article key={item.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-brand-light px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand-primary dark:bg-brand-primary/20">
                    {item.tool_type}
                  </span>
                  <span className="text-xs text-ink-secondary">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="mt-2.5 text-base font-bold dark:text-white">{item.title}</h2>
                {item.summary && (
                  <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-ink-secondary dark:text-slate-400">
                    {item.summary}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-surface-border pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => navigate(`/app/history?open=${item.item_id}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  Reopen Result
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(item.id)}
                  aria-label={`Remove bookmark ${item.title}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

