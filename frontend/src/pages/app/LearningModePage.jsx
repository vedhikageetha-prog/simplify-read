import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Target,
  Layers,
  HelpCircle,
  Plus,
  Trash2,
  CheckCircle2,
  NotebookPen,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { usePreferences } from '../../contexts/PreferencesContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ErrorBanner from '../../components/ErrorBanner';
import EmptyState from '../../components/EmptyState';

export default function LearningModePage() {
  const { prefs, updatePreferences } = usePreferences();

  const [progress, setProgress] = useState([]);
  const [notes, setNotes] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [goalInput, setGoalInput] = useState(prefs.daily_goal_minutes || 15);

  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [noteConcepts, setNoteConcepts] = useState('');

  const [loading, setLoading] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [progRes, notesRes, fcRes, qzRes] = await Promise.all([
        apiRequest('/api/learning-progress'),
        apiRequest('/api/notes'),
        apiRequest('/api/flashcards'),
        apiRequest('/api/quizzes'),
      ]);
      setProgress(progRes?.items || []);
      setNotes(notesRes?.items || []);
      setFlashcards(fcRes?.items || []);
      setQuizzes(qzRes?.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load learning mode data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveGoal = async () => {
    try {
      await updatePreferences({ daily_goal_minutes: Number(goalInput) });
    } catch (err) {
      setError(err.message || 'Could not update daily goal.');
    }
  };

  const handleCreateNote = async (e) => {
    e.preventDefault();
    if (noteTitle.trim().length < 2 || noteBody.trim().length < 2) {
      setError('Please enter a note title and content.');
      return;
    }
    setSavingNote(true);
    setError('');
    try {
      const created = await apiRequest('/api/notes', {
        method: 'POST',
        body: {
          title: noteTitle.trim(),
          content_markdown: noteBody.trim(),
          key_concepts: noteConcepts
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        },
      });
      setNotes((prev) => [created, ...prev]);
      setNoteTitle('');
      setNoteBody('');
      setNoteConcepts('');
    } catch (err) {
      setError(err.message || 'Could not save revision note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (id) => {
    try {
      await apiRequest(`/api/notes/${id}`, { method: 'DELETE' });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      setError(err.message || 'Failed to delete note.');
    }
  };

  const todayProgress = progress[0];
  const masteredCards = flashcards.filter((c) => c.mastery_level === 'mastered').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold dark:text-white">Learning Mode</h1>
          <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
            Track daily goals, review saved concepts and revision notes, and launch flashcards or Q&amp;A practice.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/app/flashcards" className="btn-primary text-xs">
            <Layers className="h-4 w-4" aria-hidden="true" />
            Study Flashcards ({flashcards.length})
          </Link>
          <Link to="/app/quiz" className="btn-secondary text-xs">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Practice Quizzes ({quizzes.length})
          </Link>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <LoadingSpinner label="Loading your study workspace..." />
      ) : (
        <>
          {/* Daily Goal & Progress */}
          <section className="grid gap-4 md:grid-cols-3">
            <div className="card p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-primary">
                <Target className="h-4 w-4" aria-hidden="true" />
                Daily Learning Goal
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">
                {todayProgress?.minutes_studied || 0} / {prefs.daily_goal_minutes || 15} min
              </p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                {todayProgress?.goal_met ? 'Daily goal achieved today!' : 'Keep studying to reach your daily target.'}
              </p>
              <div className="mt-3 flex items-center gap-2">
                <label htmlFor="daily-goal" className="sr-only">Daily goal minutes</label>
                <input
                  id="daily-goal"
                  type="number"
                  min={5}
                  max={240}
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  className="input-field w-24 py-1.5 text-xs"
                />
                <button type="button" onClick={handleSaveGoal} className="btn-secondary px-3 py-1.5 text-xs">
                  Update Goal
                </button>
              </div>
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-status-success">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Flashcard Mastery
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">
                {masteredCards} / {flashcards.length}
              </p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                Cards marked as mastered across your decks
              </p>
            </div>

            <div className="card p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-brand-blue">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Revision Streak Days
              </div>
              <p className="mt-2 text-2xl font-extrabold dark:text-white">
                {progress.filter((p) => p.goal_met).length} days
              </p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                Total days meeting your study goal (last 30 days)
              </p>
            </div>
          </section>

          {/* Create Revision Note + Saved Concepts */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form onSubmit={handleCreateNote} className="card min-w-0 space-y-4 p-5 lg:col-span-5">
              <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
                <NotebookPen className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                Save Revision Note / Concept
              </h2>
              <div>
                <label htmlFor="note-title" className="mb-1 block text-xs font-semibold">
                  Topic / Concept Title
                </label>
                <input
                  id="note-title"
                  type="text"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="e.g., Newton's Second Law"
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="note-concepts" className="mb-1 block text-xs font-semibold">
                  Key Tags (comma separated)
                </label>
                <input
                  id="note-concepts"
                  type="text"
                  value={noteConcepts}
                  onChange={(e) => setNoteConcepts(e.target.value)}
                  placeholder="force, mass, acceleration"
                  className="input-field"
                />
              </div>
              <div>
                <label htmlFor="note-body" className="mb-1 block text-xs font-semibold">
                  Revision Notes
                </label>
                <textarea
                  id="note-body"
                  rows={5}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="Write your own summary, Q&A notes, or key reminders..."
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={savingNote} className="btn-primary w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {savingNote ? 'Saving...' : 'Save Revision Note'}
              </button>
            </form>

            <section className="card min-w-0 p-5 lg:col-span-7">
              <h2 className="mb-4 text-base font-bold dark:text-white">
                Saved Concepts &amp; Revision Notes ({notes.length})
              </h2>
              {notes.length === 0 ? (
                <EmptyState
                  icon={NotebookPen}
                  title="No revision notes saved yet"
                  description="Write a revision note on the left or generate chapter notes to review here."
                />
              ) : (
                <div className="space-y-3">
                  {notes.map((n) => (
                    <article key={n.id} className="rounded-xl border border-surface-border p-4 dark:border-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold dark:text-white">{n.title}</h3>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(n.id)}
                          aria-label={`Delete note ${n.title}`}
                          className="rounded-lg p-1 text-ink-secondary hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1.5 whitespace-pre-wrap text-xs leading-relaxed text-ink-secondary dark:text-slate-300">
                        {n.content_markdown}
                      </p>
                      {n.key_concepts_json?.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {n.key_concepts_json.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-brand-light px-2 py-0.5 text-[11px] font-semibold text-brand-primary dark:bg-brand-primary/20"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Revision History */}
          {progress.length > 0 && (
            <section className="card p-5">
              <h2 className="mb-3 text-base font-bold dark:text-white">Revision History</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-surface-border text-ink-secondary dark:border-slate-800">
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Minutes</th>
                      <th className="py-2 pr-4">Simplifications</th>
                      <th className="py-2 pr-4">Quizzes</th>
                      <th className="py-2 pr-4">Flashcards</th>
                      <th className="py-2">Goal</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progress.map((row) => (
                      <tr key={row.id || row.activity_date} className="border-b border-surface-border/60 last:border-0 dark:border-slate-800">
                        <td className="py-2 pr-4 font-semibold">{row.activity_date}</td>
                        <td className="py-2 pr-4">{row.minutes_studied} min</td>
                        <td className="py-2 pr-4">{row.simplifications_count}</td>
                        <td className="py-2 pr-4">{row.quizzes_completed}</td>
                        <td className="py-2 pr-4">{row.flashcards_reviewed}</td>
                        <td className="py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              row.goal_met ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {row.goal_met ? 'Met' : 'In Progress'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

