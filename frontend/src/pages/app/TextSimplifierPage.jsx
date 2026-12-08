import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  ClipboardPaste,
  Trash2,
  Copy,
  Download,
  Bookmark,
  Check,
  Languages,
  HelpCircle,
  Layers,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { copyToClipboard, downloadTextFile, EXPLANATION_LEVELS } from '../../lib/download';
import { estimateReadabilityLocal } from '../../lib/readability';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import DifficultyEstimatorCard from '../../components/DifficultyEstimatorCard';
import BeforeAfterCompare from '../../components/BeforeAfterCompare';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function TextSimplifierPage() {
  const { prefs } = usePreferences();
  const location = useLocation();
  const navigate = useNavigate();

  const [text, setText] = useState(location.state?.prefillText || '');
  const [title, setTitle] = useState('');
  const [level, setLevel] = useState(prefs.default_explanation_level || 'Beginner');
  const [options, setOptions] = useState({
    step_by_step: true,
    everyday_examples: true,
    explain_terminology: true,
    key_takeaways: true,
    real_world_applications: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [response, setResponse] = useState(null);
  const [copied, setCopied] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const liveDifficulty = useMemo(() => estimateReadabilityLocal(text), [text]);

  useEffect(() => {
    if (location.state?.prefillText && location.state?.autoRun) {
      runSimplification(location.state.prefillText);
    }
    if (location.state?.historyRecord) {
      const rec = location.state.historyRecord;
      setText(rec.source_text || '');
      setTitle(rec.title || '');
      if (rec.explanation_level) setLevel(rec.explanation_level);
      setResponse({
        id: rec.id,
        result: rec.result_json,
        difficulty_before: rec.difficulty_estimate_json,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSimplification = async (overrideText = null, saveToHistory = true) => {
    const input = (overrideText ?? text).trim();
    setValidationError('');
    setError('');
    setSavedNotice('');
    setBookmarked(false);

    if (input.length < 15) {
      setValidationError('Please enter at least 15 characters of text to simplify.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/simplify', {
        method: 'POST',
        body: {
          text: input,
          level,
          options,
          title: title.trim() || null,
          save_to_history: saveToHistory && prefs.save_history !== false,
        },
      });
      setResponse(data);
      if (data?.id) {
        setSavedNotice('Automatically saved to your History.');
      }
    } catch (err) {
      setError(err.message || 'Unable to simplify this text right now.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch {
      setValidationError('Clipboard permission blocked by browser — please paste with Ctrl+V / Cmd+V.');
    }
  };

  const handleCopy = async () => {
    const r = response?.result;
    if (!r) return;
    const formatted = [
      r.title,
      '',
      r.simplified_explanation,
      r.key_points?.length ? `\nKey Points:\n- ${r.key_points.join('\n- ')}` : '',
    ].join('\n');
    const ok = await copyToClipboard(formatted);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    const r = response?.result;
    if (!r) return;
    const content = [
      `# ${r.title}`,
      `Level: ${level}`,
      '',
      '## Simplified Explanation',
      r.simplified_explanation,
      '',
      r.step_by_step_breakdown?.length ? `## Step-by-Step\n${r.step_by_step_breakdown.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n` : '',
      r.key_points?.length ? `## Key Points\n${r.key_points.map((k) => `- ${k}`).join('\n')}\n` : '',
      r.difficult_vocabulary?.length
        ? `## Difficult Vocabulary\n${r.difficult_vocabulary.map((v) => `- **${v.term}**: ${v.simple_meaning}`).join('\n')}\n`
        : '',
      r.examples?.length ? `## Examples\n${r.examples.map((e) => `- ${e}`).join('\n')}\n` : '',
      r.practical_applications?.length
        ? `## Real-World Applications\n${r.practical_applications.map((a) => `- ${a}`).join('\n')}\n`
        : '',
    ].join('\n');
    downloadTextFile(`${(r.title || 'simplified').toLowerCase().replace(/\s+/g, '-')}.md`, content, 'text/markdown;charset=utf-8');
  };

  const handleSaveExplicit = async () => {
    if (!response?.id) {
      await runSimplification(null, true);
    } else {
      setSavedNotice('Saved in your History!');
    }
  };

  const handleBookmark = async () => {
    if (!response?.id) return;
    try {
      await apiRequest('/api/bookmarks', {
        method: 'POST',
        body: {
          item_type: 'simplification',
          item_id: response.id,
          title: response.result?.title || 'Simplified Explanation',
          summary: (response.result?.simplified_explanation || '').slice(0, 220),
          tool_type: 'simplify',
        },
      });
      setBookmarked(true);
    } catch (err) {
      setError(err.message || 'Could not bookmark this item.');
    }
  };

  const result = response?.result;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink-main dark:text-white">Text Simplifier</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Turn complicated articles, technical notes, or dense concepts into crystal-clear explanations while preserving original meaning.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Editor & Controls */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <div className="card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="simplify-title" className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Optional Title
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTitle('Quantum Superposition & Entanglement');
                    setText(
                      'Quantum computation leverages quantum-mechanical phenomena such as superposition and entanglement to perform operations on qubits, enabling exponential parallelism across high-dimensional Hilbert spaces. Consequently, specialized algorithms can evaluate certain optimization problems significantly faster than classical processors.'
                    );
                    setValidationError('');
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Load Sample
                </button>
                <button type="button" onClick={handlePaste} className="btn-secondary px-3 py-1.5 text-xs">
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  Paste Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setTitle('');
                    setValidationError('');
                    setResponse(null);
                  }}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
              </div>
            </div>

            <input
              id="simplify-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Photosynthesis Overview or Lease Agreement Section 4"
              className="input-field"
            />

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="simplify-input" className="text-sm font-semibold">
                  Source Text
                </label>
                <span className="text-xs text-ink-secondary dark:text-slate-400">
                  {text.length.toLocaleString()} / 60,000 characters
                </span>
              </div>
              <textarea
                id="simplify-input"
                rows={9}
                maxLength={60000}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste or type complicated text here..."
                className="input-field font-normal leading-relaxed"
              />
              {validationError && (
                <p role="alert" className="mt-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
                  {validationError}
                </p>
              )}
            </div>

            {/* Explanation Level Selector */}
            <div>
              <p className="mb-2 text-sm font-semibold">Explanation Level</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Explanation level">
                {EXPLANATION_LEVELS.map((lvl) => (
                  <button
                    key={lvl.value}
                    type="button"
                    role="radio"
                    aria-checked={level === lvl.value}
                    onClick={() => setLevel(lvl.value)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      level === lvl.value
                        ? 'border-brand-primary bg-brand-light text-brand-primary dark:bg-brand-primary/20 dark:text-white'
                        : 'border-surface-border bg-white hover:border-brand-primary/40 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <p className="text-xs font-bold">{lvl.value}</p>
                    <p className="mt-0.5 text-[11px] opacity-80">{lvl.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Additional Options */}
            <div>
              <p className="mb-2 text-sm font-semibold">Additional Options</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ['step_by_step', 'Explain step by step'],
                  ['everyday_examples', 'Use everyday examples'],
                  ['explain_terminology', 'Explain technical terminology'],
                  ['key_takeaways', 'Provide key takeaways'],
                  ['real_world_applications', 'Provide real-world applications'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border px-3 py-2 text-xs font-medium hover:bg-surface-bg dark:border-slate-700 dark:hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={options[key]}
                      onChange={(e) =>
                        setOptions((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => runSimplification()}
                className="btn-primary w-full py-3 sm:w-auto"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {loading ? 'Simplifying...' : 'Simplify Text'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Difficulty Estimator & Quick Status */}
        <div className="min-w-0 space-y-5 lg:col-span-5">
          {liveDifficulty ? (
            <DifficultyEstimatorCard estimate={liveDifficulty} title="Source Reading Difficulty" />
          ) : (
            <div className="card p-5 text-sm text-ink-secondary dark:text-slate-400">
              Enter at least 15 characters to preview the approximate reading difficulty, complex sentences, and vocabulary tips.
            </div>
          )}

          {response?.difficulty_after && (
            <DifficultyEstimatorCard
              estimate={response.difficulty_after}
              title="Simplified Output Readability"
            />
          )}
        </div>
      </div>

      {/* Loading / Error */}
      {loading && <LoadingSpinner label="Simplifying text carefully while preserving meaning..." />}
      {error && <ErrorBanner title="Simplification failed" message={error} onRetry={() => runSimplification()} />}

      {/* Output Panel */}
      {result && !loading && (
        <div className="space-y-6">
          <div className="card p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-surface-border pb-4 dark:border-slate-800">
              <div>
                <span className="inline-block rounded-full bg-brand-light px-3 py-0.5 text-xs font-bold text-brand-primary dark:bg-brand-primary/20">
                  {level}
                </span>
                <h2 className="mt-2 text-xl font-extrabold dark:text-white">{result.title}</h2>
                {savedNotice && (
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-status-success">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {savedNotice}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleCopy} className="btn-secondary px-3 py-1.5 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                <button type="button" onClick={handleDownload} className="btn-secondary px-3 py-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
                <button type="button" onClick={handleSaveExplicit} className="btn-secondary px-3 py-1.5 text-xs">
                  <BookOpen className="h-3.5 w-3.5" />
                  Save
                </button>
                <button
                  type="button"
                  disabled={!response?.id}
                  onClick={handleBookmark}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-brand-primary text-brand-primary' : ''}`} />
                  {bookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app/translate', { state: { prefillText: result.simplified_explanation } })}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Languages className="h-3.5 w-3.5" />
                  Translate
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app/quiz', { state: { prefillText: result.simplified_explanation, title: result.title } })}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Generate Quiz
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app/flashcards', { state: { prefillText: result.simplified_explanation, deckName: result.title } })}
                  className="btn-primary px-3 py-1.5 text-xs"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Generate Flashcards
                </button>
              </div>
            </div>

            <TextToSpeechBar text={result.simplified_explanation} title="Listen to Simplified Explanation" />

            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-brand-primary">
                Simplified Explanation
              </h3>
              <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed text-ink-main dark:text-slate-100">
                {result.simplified_explanation}
              </p>
            </div>

            {result.step_by_step_breakdown?.length > 0 && (
              <div className="rounded-2xl bg-surface-bg p-4 dark:bg-slate-800/60">
                <h3 className="text-sm font-bold dark:text-white">Step-by-Step Breakdown</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed">
                  {result.step_by_step_breakdown.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}

            <div className="grid gap-4 md:grid-cols-2">
              {result.key_points?.length > 0 && (
                <div className="rounded-2xl border border-surface-border p-4 dark:border-slate-700">
                  <h3 className="text-sm font-bold dark:text-white">Key Points &amp; Takeaways</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                    {result.key_points.map((pt, i) => (
                      <li key={i}>{pt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.important_concepts?.length > 0 && (
                <div className="rounded-2xl border border-surface-border p-4 dark:border-slate-700">
                  <h3 className="text-sm font-bold dark:text-white">Important Concepts</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                    {result.important_concepts.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.difficult_vocabulary?.length > 0 && (
                <div className="rounded-2xl border border-surface-border p-4 dark:border-slate-700">
                  <h3 className="text-sm font-bold dark:text-white">Difficult Vocabulary Explained</h3>
                  <dl className="mt-2 space-y-2 text-sm">
                    {result.difficult_vocabulary.map((v, i) => (
                      <div key={i}>
                        <dt className="font-bold text-brand-primary">{v.term}</dt>
                        <dd className="text-ink-secondary dark:text-slate-300">{v.simple_meaning}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {result.examples?.length > 0 && (
                <div className="rounded-2xl border border-surface-border p-4 dark:border-slate-700">
                  <h3 className="text-sm font-bold dark:text-white">Everyday Examples</h3>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                    {result.examples.map((ex, i) => (
                      <li key={i}>{ex}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {result.practical_applications?.length > 0 && (
              <div className="rounded-2xl border border-surface-border p-4 dark:border-slate-700">
                <h3 className="text-sm font-bold dark:text-white">Real-World Applications</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
                  {result.practical_applications.map((appItem, i) => (
                    <li key={i}>{appItem}</li>
                  ))}
                </ul>
              </div>
            )}

            {(result.source_notes || result.uncertainty_notes) && (
              <div className="rounded-xl bg-amber-50/70 p-3.5 text-xs text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
                {result.source_notes && <p><strong>Source Fidelity:</strong> {result.source_notes}</p>}
                {result.uncertainty_notes && <p className="mt-1"><strong>Notes / Uncertainty:</strong> {result.uncertainty_notes}</p>}
              </div>
            )}
          </div>

          <BeforeAfterCompare originalText={text} simplifiedText={result.simplified_explanation} />
        </div>
      )}
    </div>
  );
}

