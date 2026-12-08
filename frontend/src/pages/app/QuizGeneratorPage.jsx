import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HelpCircle, CheckCircle2, XCircle, RotateCcw, Award, Eye } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';

const QUESTION_TYPE_OPTIONS = [
  { id: 'multiple_choice', label: 'Multiple Choice' },
  { id: 'true_false', label: 'True or False' },
  { id: 'short_answer', label: 'Short Answer' },
  { id: 'fill_in_blank', label: 'Fill in the Blanks' },
];

export default function QuizGeneratorPage() {
  const location = useLocation();

  const [sourceMode, setSourceMode] = useState('text');
  const [text, setText] = useState(location.state?.prefillText || '');
  const [title, setTitle] = useState(location.state?.title ? `Quiz: ${location.state.title}` : '');
  const [documents, setDocuments] = useState([]);
  const [documentId, setDocumentId] = useState('');
  const [difficulty, setDifficulty] = useState('Medium');
  const [customFocus, setCustomFocus] = useState('');
  const [questionCount, setQuestionCount] = useState(5);
  const [selectedTypes, setSelectedTypes] = useState(['multiple_choice', 'true_false']);
  const [practiceMode, setPracticeMode] = useState(false);

  const [quizzes, setQuizzes] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [revealedPractice, setRevealedPractice] = useState({});
  const [submissionResult, setSubmissionResult] = useState(null);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [startTime, setStartTime] = useState(Date.now());

  useEffect(() => {
    apiRequest('/api/documents')
      .then((res) => {
        const items = res?.items || [];
        setDocuments(items);
        if (items.length) setDocumentId(items[0].id);
      })
      .catch(() => {});
    loadSavedQuizzes();
  }, []);

  const loadSavedQuizzes = async () => {
    try {
      const res = await apiRequest('/api/quizzes');
      setQuizzes(res?.items || []);
    } catch {
      // ignore
    }
  };

  const toggleType = (id) => {
    setSelectedTypes((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((t) => t !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    if (sourceMode === 'text' && text.trim().length < 30) {
      setError('Please enter at least 30 characters of study material.');
      return;
    }
    if (sourceMode === 'pdf' && !documentId) {
      setError('Please select a PDF document.');
      return;
    }

    setGenerating(true);
    try {
      const quiz = await apiRequest('/api/generate-quiz', {
        method: 'POST',
        body: {
          text: sourceMode === 'text' ? text.trim() : null,
          document_id: sourceMode === 'pdf' ? documentId : null,
          title: title.trim() || null,
          difficulty,
          custom_focus: difficulty === 'Custom' ? customFocus.trim() : null,
          question_count: Number(questionCount),
          question_types: selectedTypes,
        },
      });
      startQuiz(quiz);
      loadSavedQuizzes();
    } catch (err) {
      setError(err.message || 'Unable to generate quiz.');
    } finally {
      setGenerating(false);
    }
  };

  const startQuiz = (quiz) => {
    setActiveQuiz(quiz);
    setAnswers({});
    setRevealedPractice({});
    setSubmissionResult(null);
    setStartTime(Date.now());
  };

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!activeQuiz) return;
    setError('');
    setSubmitting(true);
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - startTime) / 1000));
    try {
      const res = await apiRequest(`/api/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: {
          answers,
          duration_seconds: elapsedSeconds,
        },
      });
      setSubmissionResult(res);
      loadSavedQuizzes();
    } catch (err) {
      setError(err.message || 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">AI Quiz Generator</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Generate tailored quizzes from text or PDFs. Answers stay hidden until you submit unless you enable Practice Mode.
        </p>
      </div>

      {/* Generator Form */}
      <form onSubmit={handleGenerate} className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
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

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-surface-border px-3 py-1.5 text-xs font-semibold dark:border-slate-700">
            <input
              type="checkbox"
              checked={practiceMode}
              onChange={(e) => setPracticeMode(e.target.checked)}
              className="h-4 w-4 rounded text-brand-primary"
            />
            Practice Mode (allow peeking at hints/answers)
          </label>
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional Quiz Title (e.g., Cell Biology Review)"
          aria-label="Optional quiz title"
          className="input-field"
        />

        {sourceMode === 'text' ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="quiz-source" className="block text-sm font-semibold">
                Study Material
              </label>
              <button
                type="button"
                onClick={() => {
                  setTitle('Photosynthesis & Cellular Energy Quiz');
                  setText(
                    'Photosynthesis allows green plants to convert sunlight, water, and carbon dioxide into glucose and oxygen. Inside cells, mitochondria transform glucose into ATP energy through cellular respiration. Meanwhile, osmosis regulates water movement across semipermeable membranes to maintain cellular balance.'
                  );
                }}
                className="btn-secondary px-3 py-1 text-xs"
              >
                Load Sample
              </button>
            </div>
            <textarea
              id="quiz-source"
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste notes, simplified text, or textbook paragraphs..."
              className="input-field"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="quiz-doc" className="mb-1.5 block text-sm font-semibold">
              Select Document
            </label>
            <select
              id="quiz-doc"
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
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="quiz-diff" className="mb-1.5 block text-xs font-semibold">
              Difficulty
            </label>
            <select
              id="quiz-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="input-field"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
              <option value="Custom">Custom Difficulty / Focus</option>
            </select>
          </div>
          <div>
            <label htmlFor="quiz-count" className="mb-1.5 block text-xs font-semibold">
              Number of Questions ({questionCount})
            </label>
            <input
              id="quiz-count"
              type="range"
              min={2}
              max={15}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="mt-2 w-full accent-brand-primary"
            />
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold">Question Types</p>
            <div className="flex flex-wrap gap-1.5">
              {QUESTION_TYPE_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleType(t.id)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedTypes.includes(t.id)
                      ? 'bg-brand-primary text-white'
                      : 'border border-surface-border bg-surface-bg text-ink-secondary dark:border-slate-700 dark:bg-slate-800'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {difficulty === 'Custom' && (
          <div>
            <label htmlFor="quiz-custom-focus" className="mb-1 block text-xs font-semibold">
              Custom Difficulty / Topic Focus
            </label>
            <input
              id="quiz-custom-focus"
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              placeholder="e.g., Focus on cause-and-effect definitions for high school level"
              className="input-field"
            />
          </div>
        )}

        <div className="flex justify-end">
          <button type="submit" disabled={generating} className="btn-primary">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            {generating ? 'Generating Quiz...' : 'Generate Quiz'}
          </button>
        </div>
      </form>

      {error && <ErrorBanner message={error} />}
      {generating && <LoadingSpinner label="Crafting grounded quiz questions..." />}

      {/* Active Quiz Runner OR Results View */}
      {activeQuiz && !generating && (
        <div className="card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-surface-border pb-4 dark:border-slate-800">
            <div>
              <span className="rounded-full bg-brand-light px-3 py-0.5 text-xs font-bold text-brand-primary dark:bg-brand-primary/20">
                {activeQuiz.difficulty} &bull; {activeQuiz.questions_json?.length || 0} Questions
              </span>
              <h2 className="mt-2 text-xl font-extrabold dark:text-white">{activeQuiz.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => startQuiz(activeQuiz)}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retake Quiz
            </button>
          </div>

          {submissionResult ? (
            <div className="space-y-6">
              <div className="rounded-2xl bg-gradient-to-r from-brand-primary to-brand-blue p-6 text-white">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Award className="h-10 w-10" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-white/80">
                        Quiz Results Saved
                      </p>
                      <h3 className="text-2xl font-extrabold">
                        You scored {submissionResult.score} / {submissionResult.total} ({submissionResult.percentage}%)
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => startQuiz(activeQuiz)}
                    className="rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-primary"
                  >
                    Retake Quiz
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-base font-bold dark:text-white">
                  Answer Review ({submissionResult.breakdown.filter((b) => !b.is_correct).length} to review)
                </h3>
                {submissionResult.breakdown.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 ${
                      item.is_correct
                        ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                        : 'border-red-200 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {item.is_correct ? (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-status-success" aria-hidden="true" />
                      ) : (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                      )}
                      <div className="space-y-1 text-sm">
                        <p className="font-bold">
                          {idx + 1}. {item.question}
                        </p>
                        <p>
                          <strong>Your Answer:</strong> {item.user_answer || '(No answer)'}
                        </p>
                        {!item.is_correct && (
                          <p className="text-emerald-800 dark:text-emerald-300">
                            <strong>Correct Answer:</strong> {item.correct_answer}
                          </p>
                        )}
                        <p className="text-xs text-ink-secondary dark:text-slate-300">
                          <strong>Explanation:</strong> {item.explanation}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitQuiz} className="space-y-5">
              {(activeQuiz.questions_json || []).map((q, idx) => {
                const qKey = String(q.id);
                const val = answers[qKey] || '';
                const isRevealed = Boolean(revealedPractice[qKey]);
                return (
                  <div
                    key={q.id}
                    role="group"
                    aria-labelledby={`quiz-q-${q.id}`}
                    className="min-w-0 rounded-2xl border border-surface-border p-4 dark:border-slate-700"
                  >
                    <p id={`quiz-q-${q.id}`} className="break-words text-sm font-bold text-ink-main dark:text-white">
                      {idx + 1}. {q.question}
                    </p>

                    {q.options?.length > 0 ? (
                      <div className="mt-3 space-y-2">
                        {q.options.map((opt) => (
                          <label
                            key={opt}
                            className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                              val === opt
                                ? 'border-brand-primary bg-brand-light/40 dark:bg-brand-primary/20'
                                : 'border-surface-border hover:bg-surface-bg dark:border-slate-700 dark:hover:bg-slate-800'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q-${q.id}`}
                              value={opt}
                              checked={val === opt}
                              onChange={(e) => setAnswers((prev) => ({ ...prev, [qKey]: e.target.value }))}
                              className="h-4 w-4 text-brand-primary"
                            />
                            <span>{opt}</span>
                          </label>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-3">
                        <input
                          type="text"
                          aria-label={`Answer for question ${idx + 1}`}
                          value={val}
                          onChange={(e) => setAnswers((prev) => ({ ...prev, [qKey]: e.target.value }))}
                          placeholder={
                            q.type === 'fill_in_blank'
                              ? 'Type the missing word or phrase...'
                              : 'Write a concise answer...'
                          }
                          className="input-field"
                        />
                      </div>
                    )}

                    {practiceMode && (
                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedPractice((p) => ({ ...p, [qKey]: !p[qKey] }))
                          }
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          {isRevealed ? 'Hide Answer' : 'Reveal Answer (Practice Mode)'}
                        </button>
                        {isRevealed && (
                          <div className="mt-2 rounded-xl bg-surface-bg p-3 text-xs dark:bg-slate-800">
                            <p><strong>Answer:</strong> {q.correct_answer}</p>
                            <p className="mt-1 text-ink-secondary dark:text-slate-400">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="flex justify-end">
                <button type="submit" disabled={submitting} className="btn-primary px-6 py-3">
                  {submitting ? 'Scoring Quiz...' : 'Submit Quiz & See Score'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Past Quizzes */}
      {quizzes.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 text-base font-bold dark:text-white">Your Saved Quizzes</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {quizzes.map((qz) => (
              <button
                key={qz.id}
                type="button"
                onClick={() => startQuiz(qz)}
                className="rounded-xl border border-surface-border p-4 text-left transition hover:border-brand-primary hover:bg-surface-bg dark:border-slate-800 dark:hover:bg-slate-800/60"
              >
                <p className="truncate text-sm font-bold dark:text-white">{qz.title}</p>
                <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                  {qz.difficulty} &bull; {qz.question_count} questions
                  {qz.last_score !== null && qz.last_score !== undefined
                    ? ` • Last score: ${qz.last_score}/${qz.total_questions}`
                    : ''}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

