import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Languages, ArrowLeftRight, Copy, Download, Check } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import {
  copyToClipboard,
  downloadTextFile,
  isRtlLanguage,
  SUPPORTED_LANGUAGES,
} from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function TranslatorPage() {
  const { prefs } = usePreferences();
  const location = useLocation();

  const [text, setText] = useState(location.state?.prefillText || '');
  const [sourceLang, setSourceLang] = useState('Auto-detect');
  const [targetLang, setTargetLang] = useState(prefs.preferred_language || 'Tamil');
  const [customTarget, setCustomTarget] = useState('');
  const [preserveTone, setPreserveTone] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (location.state?.prefillText) {
      setText(location.state.prefillText);
    }
  }, [location.state]);

  const effectiveTarget = targetLang === '__custom__' ? customTarget.trim() : targetLang;

  const handleSwap = () => {
    if (sourceLang === 'Auto-detect' && !result?.detected_source_language) return;
    const prevSource = sourceLang === 'Auto-detect' ? result.detected_source_language : sourceLang;
    const prevTarget = effectiveTarget;
    if (!prevTarget) return;
    setSourceLang(prevTarget);
    setTargetLang(SUPPORTED_LANGUAGES.some((l) => l.name === prevSource) ? prevSource : '__custom__');
    if (!SUPPORTED_LANGUAGES.some((l) => l.name === prevSource)) setCustomTarget(prevSource);
    if (result?.translated_text) {
      setText(result.translated_text);
      setResult(null);
    }
  };

  const handleTranslate = async (e) => {
    e.preventDefault();
    setError('');
    if (!text.trim()) {
      setError('Please enter text to translate.');
      return;
    }
    if (!effectiveTarget || effectiveTarget.length < 2) {
      setError('Please choose or enter a target language.');
      return;
    }

    setLoading(true);
    try {
      const data = await apiRequest('/api/translate', {
        method: 'POST',
        body: {
          text: text.trim(),
          source_language: sourceLang,
          target_language: effectiveTarget,
          preserve_tone: preserveTone,
        },
      });
      setResult(data?.result || null);
    } catch (err) {
      setError(err.message || 'Translation failed.');
    } finally {
      setLoading(false);
    }
  };

  const rtlSource = isRtlLanguage(sourceLang);
  const rtlTarget = result?.is_rtl || isRtlLanguage(effectiveTarget);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">AI Translator</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Translate study materials and simplified explanations across 12+ languages (and any custom language) with Unicode &amp; RTL script support.
        </p>
      </div>

      <form onSubmit={handleTranslate} className="card p-5 space-y-4">
        <div className="grid items-end gap-3 sm:grid-cols-11">
          <div className="min-w-0 sm:col-span-5">
            <label htmlFor="src-lang" className="mb-1.5 block text-xs font-semibold">
              Source Language
            </label>
            <select
              id="src-lang"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="input-field"
            >
              <option value="Auto-detect">Auto-detect Language</option>
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.name} value={l.name}>
                  {l.name} ({l.native})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center sm:col-span-1">
            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap source and target languages"
              className="rounded-xl border border-surface-border p-2.5 text-ink-main hover:border-brand-primary hover:text-brand-primary dark:border-slate-700 dark:text-slate-200"
            >
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="min-w-0 sm:col-span-5">
            <label htmlFor="tgt-lang" className="mb-1.5 block text-xs font-semibold">
              Target Language
            </label>
            <select
              id="tgt-lang"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="input-field"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.name} value={l.name}>
                  {l.name} ({l.native})
                </option>
              ))}
              <option value="__custom__">Other / Custom Language...</option>
            </select>
          </div>
        </div>

        {targetLang === '__custom__' && (
          <div>
            <label htmlFor="custom-lang" className="mb-1 block text-xs font-semibold">
              Specify Custom Target Language
            </label>
            <input
              id="custom-lang"
              type="text"
              value={customTarget}
              onChange={(e) => setCustomTarget(e.target.value)}
              placeholder="e.g., Korean, Portuguese, Marathi, Swahili..."
              className="input-field"
            />
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="translate-input" className="block text-sm font-semibold">
                Text to Translate
              </label>
              <button
                type="button"
                onClick={() =>
                  setText(
                    'Simple understanding makes learning water and energy concepts in plants much easier for students.'
                  )
                }
                className="btn-secondary px-3 py-1 text-xs"
              >
                Load Sample
              </button>
            </div>
            <textarea
              id="translate-input"
              rows={8}
              dir={rtlSource ? 'rtl' : 'ltr'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter or paste text here..."
              className="input-field leading-relaxed"
            />
          </div>

          <div className="min-w-0">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-sm font-semibold">
                Translation {result ? `(${result.target_language})` : ''}
              </span>
              {result?.detected_source_language && (
                <span className="text-xs text-ink-secondary">
                  Detected: {result.detected_source_language}
                </span>
              )}
            </div>
            <div
              dir={rtlTarget ? 'rtl' : 'ltr'}
              className="min-h-[202px] rounded-xl border border-surface-border bg-surface-bg/70 p-4 text-sm leading-relaxed whitespace-pre-wrap dark:border-slate-700 dark:bg-slate-800/60"
            >
              {loading ? (
                <LoadingSpinner label="Translating accurately..." />
              ) : result?.translated_text ? (
                result.translated_text
              ) : (
                <span className="text-ink-secondary dark:text-slate-400">
                  Your translation will appear here in native Unicode script.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={preserveTone}
              onChange={(e) => setPreserveTone(e.target.checked)}
              className="h-4 w-4 rounded text-brand-primary"
            />
            Preserve original tone &amp; educational clarity
          </label>
          <button type="submit" disabled={loading} className="btn-primary">
            <Languages className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Translating...' : 'Translate'}
          </button>
        </div>
      </form>

      {error && <ErrorBanner message={error} />}

      {result && !loading && (
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold dark:text-white">Audio &amp; Export</h2>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyToClipboard(result.translated_text);
                  if (ok) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }
                }}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-status-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Translation'}
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(`translation-${result.target_language}.txt`, result.translated_text)}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            </div>
          </div>

          <TextToSpeechBar
            text={result.translated_text}
            language={result.target_language}
            title={`Listen in ${result.target_language}`}
          />

          {result.notes && (
            <p className="text-xs text-ink-secondary dark:text-slate-400">
              <strong>Notes:</strong> {result.notes}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

