import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Layers,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Sparkles,
  Lightbulb,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';

export default function FlashcardsPage() {
  const location = useLocation();

  const [sourceMode, setSourceMode] = useState('text');
  const [text, setText] = useState(location.state?.prefillText || '');
  const [deckName, setDeckName] = useState(location.state?.deckName || 'Study Deck');
  const [cardCount, setCardCount] = useState(8);
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState('');

  const [cards, setCards] = useState([]);
  const [selectedDeck, setSelectedDeck] = useState('ALL');
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadCards = async () => {
    setLoading(true);
    try {
      const [fcRes, docRes] = await Promise.all([
        apiRequest('/api/flashcards'),
        apiRequest('/api/documents'),
      ]);
      setCards(fcRes?.items || []);
      const docs = docRes?.items || [];
      setDocuments(docs);
      if (docs.length && !documentId) setDocumentId(docs[0].id);
    } catch (err) {
      setError(err.message || 'Unable to load flashcards.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCards();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decks = useMemo(() => {
    const names = Array.from(new Set(cards.map((c) => c.deck_name)));
    return ['ALL', ...names];
  }, [cards]);

  const filteredCards = useMemo(() => {
    if (selectedDeck === 'ALL') return cards;
    return cards.filter((c) => c.deck_name === selectedDeck);
  }, [cards, selectedDeck]);

  const currentCard = filteredCards[cardIndex] || null;

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    if (sourceMode === 'text' && text.trim().length < 25) {
      setError('Please enter at least 25 characters to generate flashcards.');
      return;
    }
    if (sourceMode === 'pdf' && !documentId) {
      setError('Please select an uploaded PDF.');
      return;
    }

    setGenerating(true);
    try {
      const res = await apiRequest('/api/generate-flashcards', {
        method: 'POST',
        body: {
          text: sourceMode === 'text' ? text.trim() : null,
          document_id: sourceMode === 'pdf' ? documentId : null,
          deck_name: deckName.trim() || 'Study Deck',
          card_count: Number(cardCount),
        },
      });
      const created = res?.items || [];
      setCards((prev) => [...created, ...prev]);
      setSelectedDeck(res?.deck_name || 'ALL');
      setCardIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(err.message || 'Could not generate flashcards.');
    } finally {
      setGenerating(false);
    }
  };

  const handleMasteryUpdate = async (level) => {
    if (!currentCard) return;
    try {
      const updated = await apiRequest(`/api/flashcards/${currentCard.id}`, {
        method: 'PATCH',
        body: { mastery_level: level },
      });
      setCards((prev) => prev.map((c) => (c.id === currentCard.id ? updated : c)));
      setFlipped(false);
      setShowHint(false);
      if (cardIndex < filteredCards.length - 1) setCardIndex((i) => i + 1);
    } catch (err) {
      setError(err.message || 'Could not update card mastery.');
    }
  };

  const handleDeleteCard = async (id) => {
    try {
      await apiRequest(`/api/flashcards/${id}`, { method: 'DELETE' });
      setCards((prev) => prev.filter((c) => c.id !== id));
      setCardIndex(0);
    } catch (err) {
      setError(err.message || 'Could not delete card.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Flashcards</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Generate interactive study flashcards from simplified text or uploaded PDFs and track your mastery.
        </p>
      </div>

      {/* Generator */}
      <form onSubmit={handleGenerate} className="card p-5 space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSourceMode('text')}
            className={`rounded-xl px-4 py-2 text-xs font-semibold ${
              sourceMode === 'text' ? 'bg-brand-primary text-white' : 'btn-secondary'
            }`}
          >
            From Text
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="fc-deck" className="mb-1 block text-xs font-semibold">
              Deck Name
            </label>
            <input
              id="fc-deck"
              type="text"
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="fc-count" className="mb-1 block text-xs font-semibold">
              Number of Cards ({cardCount})
            </label>
            <input
              id="fc-count"
              type="range"
              min={3}
              max={20}
              value={cardCount}
              onChange={(e) => setCardCount(Number(e.target.value))}
              className="mt-2.5 w-full accent-brand-primary"
            />
          </div>
        </div>

        {sourceMode === 'text' ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="fc-source" className="block text-sm font-semibold">
                Source Content
              </label>
              <button
                type="button"
                onClick={() => {
                  setDeckName('Cell Biology Essentials');
                  setText(
                    'Mitochondria convert nutrients into usable ATP energy inside living cells. Ribosomes build proteins from mRNA instructions. Homeostasis keeps temperature and fluid levels steady, while osmosis regulates water transport across cell membranes.'
                  );
                }}
                className="btn-secondary px-3 py-1 text-xs"
              >
                Load Sample
              </button>
            </div>
            <textarea
              id="fc-source"
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste simplified text, definitions, or lecture notes..."
              className="input-field"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="fc-doc" className="mb-1.5 block text-sm font-semibold">
              Select Document
            </label>
            <select
              id="fc-doc"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="input-field"
            >
              {documents.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.filename}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={generating} className="btn-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {generating ? 'Generating Flashcards...' : 'Generate Flashcards'}
          </button>
        </div>
      </form>

      {error && <ErrorBanner message={error} />}
      {(loading || generating) && <LoadingSpinner label={generating ? 'Creating flashcards...' : 'Loading decks...'} />}

      {/* Interactive Study Player */}
      {!loading && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {decks.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDeck(d);
                    setCardIndex(0);
                    setFlipped(false);
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold ${
                    selectedDeck === d
                      ? 'bg-brand-primary text-white'
                      : 'border border-surface-border bg-white text-ink-main dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  {d === 'ALL' ? `All Cards (${cards.length})` : d}
                </button>
              ))}
            </div>
          </div>

          {currentCard ? (
            <div className="card mx-auto max-w-2xl p-6 space-y-5">
              <div className="flex items-center justify-between text-xs text-ink-secondary">
                <span>
                  Card {cardIndex + 1} of {filteredCards.length} &bull; {currentCard.deck_name}
                </span>
                <span className="rounded-full bg-brand-light px-2.5 py-0.5 font-bold uppercase text-brand-primary dark:bg-brand-primary/20">
                  {currentCard.mastery_level}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-label={flipped ? 'Show question side' : 'Flip card to reveal answer'}
                className="flex min-h-[200px] w-full flex-col items-center justify-center rounded-2xl border-2 border-brand-primary/25 bg-gradient-to-br from-white to-brand-light/40 p-6 text-center transition hover:border-brand-primary dark:from-slate-800 dark:to-brand-primary/15"
              >
                <span className="mb-2 text-[11px] font-bold uppercase tracking-wider text-brand-primary">
                  {flipped ? 'Answer' : 'Question / Prompt'} (Click to flip)
                </span>
                <p className="text-lg font-bold leading-relaxed text-ink-main dark:text-white">
                  {flipped ? currentCard.back_text : currentCard.front_text}
                </p>
              </button>

              {currentCard.hint && !flipped && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
                  >
                    <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                    {showHint ? 'Hide Hint' : 'Show Hint'}
                  </button>
                  {showHint && (
                    <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">{currentCard.hint}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={cardIndex === 0}
                    onClick={() => {
                      setCardIndex((i) => Math.max(0, i - 1));
                      setFlipped(false);
                      setShowHint(false);
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Prev
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlipped((f) => !f)}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Flip
                  </button>
                  <button
                    type="button"
                    disabled={cardIndex >= filteredCards.length - 1}
                    onClick={() => {
                      setCardIndex((i) => Math.min(filteredCards.length - 1, i + 1));
                      setFlipped(false);
                      setShowHint(false);
                    }}
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleMasteryUpdate('learning')}
                    className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900"
                  >
                    Still Learning
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMasteryUpdate('mastered')}
                    className="rounded-xl bg-status-success px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Got It! (Mastered)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(currentCard.id)}
                    aria-label="Delete this flashcard"
                    className="rounded-xl border border-surface-border p-1.5 text-ink-secondary hover:text-red-600 dark:border-slate-700"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Layers}
              title="No flashcards yet"
              description="Paste any simplified explanation or select an uploaded PDF above to generate your first deck."
            />
          )}
        </section>
      )}
    </div>
  );
}

