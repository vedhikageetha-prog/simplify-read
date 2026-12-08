import React, { useEffect, useState } from 'react';
import { BookA, Search, BookmarkPlus, Trash2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { SUPPORTED_LANGUAGES } from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import TextToSpeechBar from '../../components/TextToSpeechBar';

export default function VocabularyPage() {
  const { prefs } = usePreferences();

  const [word, setWord] = useState('');
  const [context, setContext] = useState('');
  const [targetLang, setTargetLang] = useState(prefs.preferred_language || 'English');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lookupResult, setLookupResult] = useState(null);
  const [savedWords, setSavedWords] = useState([]);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const loadSavedWords = async () => {
    try {
      const res = await apiRequest('/api/vocabulary');
      setSavedWords(res?.items || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadSavedWords();
  }, []);

  const runLookup = async (saveWord = false) => {
    setError('');
    setSavedSuccess(false);
    if (!word.trim()) {
      setError('Please enter a word or technical phrase.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest('/api/vocabulary', {
        method: 'POST',
        body: {
          word: word.trim(),
          context: context.trim() || null,
          target_language: targetLang,
          save_word: saveWord,
        },
      });
      setLookupResult(data.result);
      if (saveWord) {
        setSavedSuccess(true);
        await loadSavedWords();
      }
    } catch (err) {
      setError(err.message || 'Unable to look up this word.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWord = async (id) => {
    try {
      await apiRequest(`/api/vocabulary/${id}`, { method: 'DELETE' });
      setSavedWords((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete saved word.');
    }
  };

  const handleToggleMastered = async (item) => {
    const next = item.mastery_status === 'mastered' ? 'learning' : 'mastered';
    try {
      const updated = await apiRequest(`/api/vocabulary/${item.id}?mastery_status=${next}`, {
        method: 'PATCH',
      });
      setSavedWords((prev) => prev.map((w) => (w.id === item.id ? updated : w)));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Vocabulary Helper</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Look up tough words in context to get plain meanings, pronunciation, examples, synonyms, and translations.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runLookup(false);
        }}
        className="card p-5 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label htmlFor="vocab-word" className="mb-1.5 block text-sm font-semibold">
              Word or Term
            </label>
            <input
              id="vocab-word"
              type="text"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g., osmosis, jurisprudence, amortization..."
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="vocab-lang" className="mb-1.5 block text-sm font-semibold">
              Translation Language
            </label>
            <select
              id="vocab-lang"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="input-field"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.name} value={l.name}>
                  {l.name} ({l.native})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold text-ink-secondary">Try Quick Sample Words:</p>
          <div className="flex flex-wrap gap-2">
            {['Superposition', 'Osmosis', 'Photosynthesis', 'Amortization', 'Jurisprudence', 'Homeostasis'].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWord(w)}
                className="rounded-lg border border-surface-border bg-surface-bg px-2.5 py-1 text-xs font-medium hover:border-brand-primary hover:text-brand-primary dark:border-slate-700 dark:bg-slate-800"
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="vocab-context" className="mb-1.5 block text-xs font-semibold">
            Optional Sentence / Context (helps explain exact contextual meaning)
          </label>
          <textarea
            id="vocab-context"
            rows={2}
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="Paste the sentence where you saw this word..."
            className="input-field"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="submit" disabled={loading} className="btn-secondary">
            <Search className="h-4 w-4" aria-hidden="true" />
            Explain Word
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => runLookup(true)}
            className="btn-primary"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            Explain &amp; Save Word
          </button>
        </div>
      </form>

      {loading && <LoadingSpinner label="Building plain-language word guide..." />}
      {error && <ErrorBanner message={error} />}

      {lookupResult && !loading && (
        <div className="card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
            <div>
              <h2 className="text-2xl font-extrabold text-brand-primary">{lookupResult.word}</h2>
              <p className="text-xs font-medium text-ink-secondary dark:text-slate-400">
                Pronunciation: <span className="font-mono">{lookupResult.pronunciation}</span>
              </p>
            </div>
            {savedSuccess ? (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-status-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Saved to Wordbook
              </span>
            ) : (
              <button type="button" onClick={() => runLookup(true)} className="btn-secondary text-xs">
                <BookmarkPlus className="h-3.5 w-3.5" />
                Save to Wordbook
              </button>
            )}
          </div>

          <TextToSpeechBar
            text={`${lookupResult.word}. ${lookupResult.simple_meaning}. Example: ${lookupResult.example_sentence}`}
            title="Pronounce & Listen"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-brand-light/50 p-4 dark:bg-brand-primary/15">
              <p className="text-xs font-bold uppercase text-brand-primary">Simple Meaning</p>
              <p className="mt-1 text-sm font-medium">{lookupResult.simple_meaning}</p>
            </div>
            <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
              <p className="text-xs font-bold uppercase text-ink-secondary">Dictionary Definition</p>
              <p className="mt-1 text-sm">{lookupResult.definition}</p>
            </div>
            <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
              <p className="text-xs font-bold uppercase text-ink-secondary">Example Sentence</p>
              <p className="mt-1 text-sm italic">&ldquo;{lookupResult.example_sentence}&rdquo;</p>
            </div>
            <div className="rounded-xl border border-surface-border p-4 dark:border-slate-700">
              <p className="text-xs font-bold uppercase text-ink-secondary">
                Translation ({lookupResult.target_language})
              </p>
              <p className="mt-1 text-sm font-semibold">{lookupResult.translation}</p>
            </div>
          </div>

          {lookupResult.contextual_meaning && (
            <div className="rounded-xl bg-surface-bg p-4 text-sm dark:bg-slate-800/60">
              <strong>Meaning in Context:</strong> {lookupResult.contextual_meaning}
            </div>
          )}

          {lookupResult.synonyms?.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-ink-secondary">Synonyms:</span>
              {lookupResult.synonyms.map((s) => (
                <span
                  key={s}
                  className="rounded-lg border border-surface-border px-2.5 py-1 text-xs font-medium dark:border-slate-700"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Personal Saved Wordbook */}
      <section className="card p-5">
        <h2 className="mb-4 text-base font-bold dark:text-white">
          Your Saved Wordbook ({savedWords.length})
        </h2>
        {savedWords.length === 0 ? (
          <EmptyState
            icon={BookA}
            title="Your wordbook is empty"
            description="Save difficult words while studying to review their meanings anytime."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {savedWords.map((item) => (
              <div key={item.id} className="rounded-xl border border-surface-border p-4 dark:border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold dark:text-white">{item.word}</h3>
                    <p className="text-[11px] font-mono text-ink-secondary">{item.pronunciation}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleMastered(item)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        item.mastery_status === 'mastered'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {item.mastery_status === 'mastered' ? 'Mastered' : 'Learning'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteWord(item.id)}
                      aria-label={`Remove ${item.word}`}
                      className="rounded-lg p-1 text-ink-secondary hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-main dark:text-slate-200">
                  {item.simple_meaning}
                </p>
                {item.translation && (
                  <p className="mt-1 text-xs text-brand-primary">
                    {item.target_language}: {item.translation}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

