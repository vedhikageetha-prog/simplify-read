import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlignLeft, Copy, Download, Check, Bookmark, HelpCircle, Layers } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { copyToClipboard, downloadTextFile, EXPLANATION_LEVELS } from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function SummarizerPage() {
  const { prefs } = usePreferences();
  const navigate = useNavigate();

  const [sourceMode, setSourceMode] = useState('text'); // text | pdf
  const [text, setText] = useState('');
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState('');
  const [pageRange, setPageRange] = useState('');
  const [style, setStyle] = useState('concise');
  const [level, setLevel] = useState(prefs.default_explanation_level || 'Beginner');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    apiRequest('/api/documents')
      .then((res) => {
        const items = res?.items || [];
        setDocuments(items);
        if (items.length) setDocumentId(items[0].id);
      })
      .catch(() => {});
  }, []);

  const handleSummarize = async (e) => {
    e.preventDefault();
    setError('');
    setBookmarked(false);

    if (sourceMode === 'text' && text.trim().length < 20) {
      setError('Please enter at least 20 characters to summarize.');
      return;
    }
    if (sourceMode === 'pdf' && !documentId) {
      setError('Please select an uploaded PDF document.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest('/api/summarize', {
        method: 'POST',
        body: {
          text: sourceMode === 'text' ? text.trim() : null,
          document_id: sourceMode === 'pdf' ? documentId : null,
          page_range: sourceMode === 'pdf' && pageRange.trim() ? pageRange.trim() : null,
          style,
          level,
        },
      });
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to generate summary.');
    } finally {
      setLoading(false);
    }
  };

  const r = data?.result;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Smart Summarizer</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Distill long articles or uploaded PDFs into concise summaries, study notes, and plain-English explanations of dense paragraphs.
        </p>
      </div>

      <form onSubmit={handleSummarize} className="card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSourceMode('text')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              sourceMode === 'text' ? 'bg-brand-primary text-white' : 'btn-secondary'
            }`}
          >
            Paste Text
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('pdf')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              sourceMode === 'pdf' ? 'bg-brand-primary text-white' : 'btn-secondary'
            }`}
          >
            From Uploaded PDF
          </button>
        </div>

        {sourceMode === 'text' ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sum-text" className="block text-sm font-semibold">
                Text to Summarize
              </label>
              <button
                type="button"
                onClick={() =>
                  setText(
                    'Messenger RNA therapeutics deliver lipid-nanoparticle-encapsulated nucleotide sequences encoding viral surface glycoproteins, instructing host ribosomes to transiently synthesize harmless antigens that elicit adaptive humoral and cellular immunity.\n\nUnlike conventional attenuated vaccines, mRNA does not enter the cell nucleus or alter host DNA. Once cells produce the target protein and train immune memory cells, natural enzymes break down the mRNA within days.'
                  )
                }
                className="btn-secondary px-3 py-1 text-xs"
              >
                Load Sample
              </button>
            </div>
            <textarea
              id="sum-text"
              rows={7}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste an article, report, or lecture transcript..."
              className="input-field"
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sum-doc" className="mb-1.5 block text-sm font-semibold">
                Select PDF
              </label>
              <select
                id="sum-doc"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="input-field"
              >
                {documents.length === 0 && <option value="">No uploaded PDFs found</option>}
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.filename} ({d.page_count} pages)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sum-pages" className="mb-1.5 block text-xs font-semibold">
                Optional Page Range (e.g. 1-5)
              </label>
              <input
                id="sum-pages"
                type="text"
                value={pageRange}
                onChange={(e) => setPageRange(e.target.value)}
                placeholder="All pages"
                className="input-field"
              />
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sum-style" className="mb-1.5 block text-sm font-semibold">
              Summary Style
            </label>
            <select id="sum-style" value={style} onChange={(e) => setStyle(e.target.value)} className="input-field">
              <option value="concise">Concise Overview</option>
              <option value="bullet_points">Key Bullet Points</option>
              <option value="executive">Executive Briefing</option>
              <option value="study_notes">Structured Study Notes</option>
            </select>
          </div>
          <div>
            <label htmlFor="sum-level" className="mb-1.5 block text-sm font-semibold">
              Reading Level
            </label>
            <select id="sum-level" value={level} onChange={(e) => setLevel(e.target.value)} className="input-field">
              {EXPLANATION_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.value}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={loading} className="btn-primary">
            <AlignLeft className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Summarizing...' : 'Generate Summary'}
          </button>
        </div>
      </form>

      {loading && <LoadingSpinner label="Distilling key ideas and explanations..." />}
      {error && <ErrorBanner message={error} />}

      {r && !loading && (
        <div className="card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
            <h2 className="text-xl font-extrabold dark:text-white">{r.title}</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(r.summary);
                  if (ok) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile('summary.md', `# ${r.title}\n\n${r.summary}\n`, 'text/markdown')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
              {data?.id && (
                <button
                  type="button"
                  onClick={async () => {
                    await apiRequest('/api/bookmarks', {
                      method: 'POST',
                      body: {
                        item_type: 'simplification',
                        item_id: data.id,
                        title: r.title,
                        summary: r.summary.slice(0, 200),
                        tool_type: 'summarize',
                      },
                    });
                    setBookmarked(true);
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-brand-primary text-brand-primary' : ''}`} />
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/app/quiz', { state: { prefillText: r.summary, title: r.title } })}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Quiz Me
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/flashcards', { state: { prefillText: r.summary, deckName: r.title } })}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <Layers className="h-3.5 w-3.5" />
                Flashcards
              </button>
            </div>
          </div>

          <TextToSpeechBar text={r.summary} />

          <p className="whitespace-pre-wrap text-base leading-relaxed">{r.summary}</p>

          {r.key_points?.length > 0 && (
            <div className="rounded-xl bg-surface-bg p-4 dark:bg-slate-800/60">
              <h3 className="text-sm font-bold text-brand-primary">Key Points</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
                {r.key_points.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          )}

          {r.difficult_paragraphs_explained?.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold dark:text-white">Difficult Paragraphs Explained</h3>
              {r.difficult_paragraphs_explained.map((item, idx) => (
                <div key={idx} className="rounded-xl border border-surface-border p-3.5 text-sm dark:border-slate-700">
                  <p className="text-xs italic text-ink-secondary dark:text-slate-400">&ldquo;{item.excerpt}&rdquo;</p>
                  <p className="mt-1.5 font-medium">{item.plain_explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

