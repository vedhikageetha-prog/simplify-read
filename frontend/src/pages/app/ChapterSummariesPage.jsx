import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BookOpenCheck, FileText, Download, Layers, Sparkles } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { downloadTextFile, EXPLANATION_LEVELS } from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function ChapterSummariesPage() {
  const { prefs } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [chapterTitle, setChapterTitle] = useState('');
  const [startPage, setStartPage] = useState(1);
  const [endPage, setEndPage] = useState(1);
  const [level, setLevel] = useState(prefs.default_explanation_level || 'Beginner');

  const [loadingDocs, setLoadingDocs] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    apiRequest('/api/documents')
      .then(async (res) => {
        const items = res?.items || [];
        setDocuments(items);
        const initialId = location.state?.documentId || items[0]?.id;
        if (initialId) {
          await selectDocument(initialId);
        }
      })
      .catch((err) => setError(err.message || 'Could not load documents.'))
      .finally(() => setLoadingDocs(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectDocument = async (docId) => {
    try {
      const doc = await apiRequest(`/api/documents/${docId}`);
      setSelectedDoc(doc);
      setStartPage(1);
      setEndPage(Math.min(5, doc.page_count || 1));
      setChapterTitle('');
      setSummary(null);
    } catch (err) {
      setError(err.message || 'Failed to load document.');
    }
  };

  const chooseTocChapter = (ch) => {
    setChapterTitle(ch.title);
    setStartPage(ch.start_page);
    setEndPage(ch.end_page || ch.start_page);
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!selectedDoc) return;
    setError('');
    setGenerating(true);
    try {
      const res = await apiRequest('/api/chapter-summary', {
        method: 'POST',
        body: {
          document_id: selectedDoc.id,
          chapter_title: chapterTitle.trim() || null,
          start_page: Number(startPage),
          end_page: Number(endPage),
          level,
        },
      });
      setSummary(res?.result || null);
    } catch (err) {
      setError(err.message || 'Unable to generate chapter summary.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (!summary) return;
    const md = [
      `# ${summary.chapter_title} (${summary.page_range})`,
      '',
      '## Chapter Overview',
      summary.overview,
      '',
      summary.main_concepts?.length ? `## Main Concepts\n${summary.main_concepts.map((c) => `- ${c}`).join('\n')}\n` : '',
      summary.important_definitions?.length
        ? `## Important Definitions\n${summary.important_definitions.map((d) => `- **${d.term}**: ${d.simple_meaning}`).join('\n')}\n`
        : '',
      summary.key_points?.length ? `## Key Points\n${summary.key_points.map((k) => `- ${k}`).join('\n')}\n` : '',
      summary.revision_notes?.length ? `## Revision Notes\n${summary.revision_notes.map((n) => `- ${n}`).join('\n')}\n` : '',
    ].join('\n');
    downloadTextFile('chapter-summary.md', md, 'text/markdown;charset=utf-8');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Chapter Summaries</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Select a chapter or page range from any uploaded PDF to build structured concepts, definitions, examples, and revision notes.
        </p>
      </div>

      {loadingDocs ? (
        <LoadingSpinner label="Loading your PDF library..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No PDFs uploaded yet"
          description="Upload a textbook or study PDF first to generate chapter summaries."
          action={
            <Link to="/app/pdf" className="btn-primary">
              Upload a PDF
            </Link>
          }
        />
      ) : (
        <form onSubmit={handleGenerate} className="card p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="ch-doc" className="mb-1.5 block text-xs font-semibold">
                Select Document
              </label>
              <select
                id="ch-doc"
                value={selectedDoc?.id || ''}
                onChange={(e) => selectDocument(e.target.value)}
                className="input-field"
              >
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename} ({d.page_count} pages)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ch-level" className="mb-1.5 block text-xs font-semibold">
                Explanation Level
              </label>
              <select
                id="ch-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="input-field"
              >
                {EXPLANATION_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {selectedDoc?.toc_json?.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Detected Chapters (click to fill range)
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedDoc.toc_json.map((ch) => (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => chooseTocChapter(ch)}
                    className="rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 text-xs font-medium hover:border-brand-primary hover:text-brand-primary dark:border-slate-700 dark:bg-slate-800"
                  >
                    {ch.title} (p.{ch.start_page}–{ch.end_page})
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="ch-title" className="mb-1 block text-xs font-semibold">
                Chapter / Section Title (Optional)
              </label>
              <input
                id="ch-title"
                type="text"
                value={chapterTitle}
                onChange={(e) => setChapterTitle(e.target.value)}
                placeholder="e.g., Chapter 2: Market Equilibrium"
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="ch-start" className="mb-1 block text-xs font-semibold">
                Start Page
              </label>
              <input
                id="ch-start"
                type="number"
                min={1}
                max={selectedDoc?.page_count || 1}
                value={startPage}
                onChange={(e) => setStartPage(Number(e.target.value))}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="ch-end" className="mb-1 block text-xs font-semibold">
                End Page
              </label>
              <input
                id="ch-end"
                type="number"
                min={1}
                max={selectedDoc?.page_count || 1}
                value={endPage}
                onChange={(e) => setEndPage(Number(e.target.value))}
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={generating} className="btn-primary">
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              {generating ? 'Building Chapter Guide...' : 'Generate Chapter Summary'}
            </button>
          </div>
        </form>
      )}

      {error && <ErrorBanner message={error} />}
      {generating && <LoadingSpinner label="Analyzing chapter concepts, definitions, and revision notes..." />}

      {summary && !generating && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
            <div>
              <span className="rounded-full bg-brand-light px-3 py-0.5 text-xs font-bold text-brand-primary dark:bg-brand-primary/20">
                {summary.page_range}
              </span>
              <h2 className="mt-2 text-xl font-extrabold dark:text-white">{summary.chapter_title}</h2>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleDownload} className="btn-secondary px-3 py-1.5 text-xs">
                <Download className="h-3.5 w-3.5" />
                Download Notes
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate('/app/flashcards', {
                    state: { prefillText: `${summary.overview}\n${summary.revision_notes?.join('\n')}`, deckName: summary.chapter_title },
                  })
                }
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Layers className="h-3.5 w-3.5" />
                Create Flashcards
              </button>
            </div>
          </div>

          <TextToSpeechBar text={summary.overview} title="Listen to Chapter Overview" />

          <div>
            <h3 className="text-sm font-bold text-brand-primary">Chapter Overview</h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{summary.overview}</p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {summary.main_concepts?.length > 0 && (
              <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
                <h3 className="flex items-center gap-1.5 text-sm font-bold dark:text-white">
                  <Sparkles className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  Main Concepts
                </h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                  {summary.main_concepts.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {summary.important_definitions?.length > 0 && (
              <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
                <h3 className="text-sm font-bold dark:text-white">Important Definitions</h3>
                <dl className="mt-2 space-y-2 text-sm">
                  {summary.important_definitions.map((d, i) => (
                    <div key={i}>
                      <dt className="font-bold text-brand-primary">{d.term}</dt>
                      <dd className="text-ink-secondary dark:text-slate-300">{d.simple_meaning}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {summary.key_points?.length > 0 && (
              <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
                <h3 className="text-sm font-bold dark:text-white">Key Points</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                  {summary.key_points.map((k, i) => (
                    <li key={i}>{k}</li>
                  ))}
                </ul>
              </div>
            )}

            {summary.important_examples?.length > 0 && (
              <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
                <h3 className="text-sm font-bold dark:text-white">Important Examples</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                  {summary.important_examples.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {summary.revision_notes?.length > 0 && (
            <div className="rounded-2xl bg-brand-light/40 p-4 dark:bg-brand-primary/15">
              <h3 className="text-sm font-bold text-brand-primary">Quick Revision Notes</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {summary.revision_notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

