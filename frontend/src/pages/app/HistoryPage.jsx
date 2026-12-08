import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  History,
  Search,
  Trash2,
  Bookmark,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function HistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [toolType, setToolType] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const fetchHistory = async (targetPage = page) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        page_size: '10',
      });
      if (toolType !== 'all') params.set('tool_type', toolType);
      if (search.trim()) params.set('search', search.trim());
      if (dateFrom) params.set('date_from', dateFrom);
      if (dateTo) params.set('date_to', dateTo);

      const res = await apiRequest(`/api/history?${params.toString()}`);
      setItems(res?.items || []);
      setPage(res?.page || 1);
      setTotalPages(res?.total_pages || 1);
      setTotal(res?.total || 0);
    } catch (err) {
      setError(err.message || 'Unable to load history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolType, dateFrom, dateTo]);

  useEffect(() => {
    const openId = searchParams.get('open');
    if (openId) {
      apiRequest(`/api/history/${openId}`)
        .then((rec) => setSelectedItem(rec))
        .catch(() => {});
    }
  }, [searchParams]);

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/api/history/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (err) {
      setError(err.message || 'Failed to delete history entry.');
    }
  };

  const handleBookmark = async (item) => {
    try {
      await apiRequest('/api/bookmarks', {
        method: 'POST',
        body: {
          item_type: 'simplification',
          item_id: item.id,
          title: item.title,
          summary: (
            item.result_json?.simplified_explanation ||
            item.result_json?.summary ||
            item.result_json?.overview ||
            item.result_json?.translated_text ||
            ''
          ).slice(0, 220),
          tool_type: item.tool_type,
        },
      });
      setNotice(`Bookmarked "${item.title}"!`);
      setTimeout(() => setNotice(''), 2500);
    } catch (err) {
      setError(err.message || 'Could not bookmark item.');
    }
  };

  const renderResultBody = (item) => {
    const r = item.result_json || {};
    return (
      r.simplified_explanation ||
      r.summary ||
      r.overview ||
      r.translated_text ||
      r.answer ||
      JSON.stringify(r, null, 2)
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">History</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Search, filter, reopen, bookmark, or delete your past simplifications, summaries, translations, and document Q&amp;As.
        </p>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchHistory(1);
        }}
        className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <div className="lg:col-span-2">
          <label htmlFor="hist-search" className="mb-1 block text-xs font-semibold">
            Search History
          </label>
          <div className="relative">
            <input
              id="hist-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or text..."
              className="input-field pr-10"
            />
            <button
              type="submit"
              aria-label="Search history"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-ink-secondary hover:text-brand-primary"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="hist-tool" className="mb-1 block text-xs font-semibold">
            Filter by Tool
          </label>
          <select
            id="hist-tool"
            value={toolType}
            onChange={(e) => setToolType(e.target.value)}
            className="input-field"
          >
            <option value="all">All Tools</option>
            <option value="simplify">Text Simplifier</option>
            <option value="pdf_simplify">PDF Simplifier</option>
            <option value="summarize">Summarizer</option>
            <option value="translate">Translator</option>
            <option value="ask_document">Ask Your Document</option>
            <option value="chapter_summary">Chapter Summaries</option>
          </select>
        </div>

        <div>
          <label htmlFor="hist-from" className="mb-1 block text-xs font-semibold">
            From Date
          </label>
          <input
            id="hist-from"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="hist-to" className="mb-1 block text-xs font-semibold">
            To Date
          </label>
          <input
            id="hist-to"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="input-field"
          />
        </div>
      </form>

      {notice && (
        <div role="status" className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}
      {error && <ErrorBanner message={error} onRetry={() => fetchHistory(page)} />}

      {/* Selected Detail Panel */}
      {selectedItem && (
        <section aria-label="Selected history record" className="card border-brand-primary/30 p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-surface-border pb-3 dark:border-slate-800">
            <div>
              <span className="rounded-md bg-brand-light px-2.5 py-0.5 text-[11px] font-bold uppercase text-brand-primary dark:bg-brand-primary/20">
                {selectedItem.tool_type}
              </span>
              <h2 className="mt-1.5 text-xl font-extrabold dark:text-white">{selectedItem.title}</h2>
              <p className="text-xs text-ink-secondary">
                {new Date(selectedItem.created_at).toLocaleString()}
                {selectedItem.explanation_level ? ` • ${selectedItem.explanation_level}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {selectedItem.tool_type === 'simplify' && (
                <button
                  type="button"
                  onClick={() =>
                    navigate('/app/simplify', { state: { historyRecord: selectedItem } })
                  }
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Reopen in Simplifier
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  setSearchParams({});
                }}
                aria-label="Close detail view"
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <TextToSpeechBar text={renderResultBody(selectedItem)} />

          <div className="rounded-xl bg-surface-bg p-4 text-sm leading-relaxed whitespace-pre-wrap dark:bg-slate-800/60">
            {renderResultBody(selectedItem)}
          </div>
        </section>
      )}

      {/* Results List */}
      {loading ? (
        <LoadingSpinner label="Loading your history..." />
      ) : items.length === 0 ? (
        <EmptyState
          icon={History}
          title="No history records match your filter"
          description="Your saved simplifications, summaries, translations, and document Q&As appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-brand-light px-2 py-0.5 text-[10px] font-bold uppercase text-brand-primary dark:bg-brand-primary/20">
                    {item.tool_type}
                  </span>
                  {item.explanation_level && (
                    <span className="text-[11px] font-medium text-ink-secondary">
                      {item.explanation_level}
                    </span>
                  )}
                  <span className="text-[11px] text-ink-secondary">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="mt-1 truncate text-base font-bold dark:text-white">{item.title}</h2>
                <p className="mt-0.5 line-clamp-2 text-xs text-ink-secondary dark:text-slate-400">
                  {renderResultBody(item)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedItem(item)}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Open
                </button>
                <button
                  type="button"
                  onClick={() => handleBookmark(item)}
                  aria-label={`Bookmark ${item.title}`}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.title}`}
                  className="rounded-xl border border-surface-border p-2 text-ink-secondary hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-ink-secondary">
            <span>
              Showing page {page} of {totalPages} ({total} total records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => fetchHistory(page - 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => fetchHistory(page + 1)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

