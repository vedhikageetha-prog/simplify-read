import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageSquareText, Send, FileText, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { EXPLANATION_LEVELS } from '../../lib/download';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';
import TextToSpeechBar from '../../components/TextToSpeechBar';

const EXAMPLE_QUESTIONS = [
  'Explain chapter 2 in simple words',
  'What are the most important points in this document?',
  'Give me a simple everyday example of the main concept',
  'Summarize the conclusion',
  'Create concise revision notes from this document',
];

export default function AskDocumentPage() {
  const { prefs } = usePreferences();
  const location = useLocation();

  const [documents, setDocuments] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState(location.state?.documentId || '');
  const [question, setQuestion] = useState('');
  const [level, setLevel] = useState(prefs.default_explanation_level || 'Beginner');
  const [conversation, setConversation] = useState([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/documents')
      .then((res) => {
        const items = res?.items || [];
        setDocuments(items);
        if (!selectedDocId && items.length) {
          setSelectedDocId(items[0].id);
        }
      })
      .catch((err) => setError(err.message || 'Could not load documents.'))
      .finally(() => setLoadingDocs(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAsk = async (e, overrideQ = null) => {
    if (e) e.preventDefault();
    const q = (overrideQ ?? question).trim();
    setError('');
    if (!selectedDocId) {
      setError('Please upload or select a PDF document first.');
      return;
    }
    if (q.length < 3) {
      setError('Please enter a question of at least 3 characters.');
      return;
    }

    setAsking(true);
    try {
      const res = await apiRequest('/api/ask-document', {
        method: 'POST',
        body: {
          document_id: selectedDocId,
          question: q,
          level,
        },
      });
      setConversation((prev) => [
        {
          id: res.id || Date.now(),
          question: q,
          filename: res.document_filename,
          result: res.result,
        },
        ...prev,
      ]);
      if (!overrideQ) setQuestion('');
    } catch (err) {
      setError(err.message || 'Failed to answer question.');
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Ask Your Document</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Ask questions about your private uploaded PDFs. Answers stay strictly grounded in your document with page references where available.
        </p>
      </div>

      {loadingDocs ? (
        <LoadingSpinner label="Loading your documents..." />
      ) : documents.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No PDFs uploaded yet"
          description="Upload a PDF in the PDF Simplifier first to ask questions about it."
          action={
            <Link to="/app/pdf" className="btn-primary">
              Upload a PDF
            </Link>
          }
        />
      ) : (
        <>
          <form onSubmit={handleAsk} className="card p-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ask-doc-select" className="mb-1.5 block text-xs font-semibold">
                  Select Document
                </label>
                <select
                  id="ask-doc-select"
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="input-field"
                >
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.filename} ({doc.page_count} pages)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ask-level-select" className="mb-1.5 block text-xs font-semibold">
                  Answer Complexity
                </label>
                <select
                  id="ask-level-select"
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

            <div>
              <p className="mb-2 text-xs font-semibold text-ink-secondary">Quick Prompts:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuestion(q)}
                    className="rounded-xl border border-surface-border bg-surface-bg px-3 py-1.5 text-xs font-medium hover:border-brand-primary hover:text-brand-primary dark:border-slate-700 dark:bg-slate-800"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="ask-question" className="mb-1.5 block text-sm font-semibold">
                Your Question
              </label>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  id="ask-question"
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Ask anything about this document (e.g., Define this technical term)..."
                  className="input-field flex-1"
                />
                <button type="submit" disabled={asking} className="btn-primary shrink-0">
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {asking ? 'Searching...' : 'Ask Document'}
                </button>
              </div>
            </div>
          </form>

          {error && <ErrorBanner message={error} />}
          {asking && <LoadingSpinner label="Searching document and verifying page citations..." />}

          <div className="space-y-4">
            {conversation.map((item) => (
              <article key={item.id} className="card p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-border pb-3 dark:border-slate-800">
                  <h2 className="text-base font-bold text-ink-main dark:text-white">
                    Q: {item.question}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-semibold ${
                      item.result.found_in_document
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {item.result.found_in_document ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Grounded in {item.filename}
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                        Not found in document
                      </>
                    )}
                  </span>
                </div>

                <TextToSpeechBar text={item.result.answer} title="Listen to Answer" />

                <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.result.answer}</p>

                {item.result.page_references?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-ink-secondary">Page References:</span>
                    {item.result.page_references.map((p) => (
                      <span
                        key={p}
                        className="rounded-lg bg-brand-light px-2.5 py-1 font-bold text-brand-primary dark:bg-brand-primary/20"
                      >
                        Page {p}
                      </span>
                    ))}
                  </div>
                )}

                {item.result.supporting_quotes?.length > 0 && (
                  <div className="rounded-xl bg-surface-bg p-3.5 text-xs dark:bg-slate-800/60">
                    <p className="font-bold text-ink-secondary">Supporting Excerpts:</p>
                    <ul className="mt-1.5 space-y-1 italic">
                      {item.result.supporting_quotes.map((qt, i) => (
                        <li key={i}>&ldquo;{qt}&rdquo;</li>
                      ))}
                    </ul>
                  </div>
                )}

                {item.result.additional_explanation && (
                  <div className="rounded-xl border border-brand-primary/20 bg-brand-light/30 p-3.5 text-xs dark:bg-brand-primary/10">
                    <p className="font-bold text-brand-primary">Additional Helpful Context (Outside Document):</p>
                    <p className="mt-1">{item.result.additional_explanation}</p>
                  </div>
                )}
              </article>
            ))}

            {!conversation.length && !asking && (
              <EmptyState
                icon={MessageSquareText}
                title="Ask your first question"
                description="Answers are strictly grounded in your uploaded PDF and never fabricate citations."
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

