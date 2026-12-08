import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Save,
  Sun,
  Moon,
  Accessibility,
  Volume2,
  KeyRound,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { EXPLANATION_LEVELS, SUPPORTED_LANGUAGES } from '../../lib/download';
import { getAvailableVoices, isSpeechSupported } from '../../lib/speech';
import { getUserGeminiKey, setUserGeminiKey, resetLocalWorkspaceData } from '../../lib/localEngine';
import { useAuth } from '../../contexts/AuthContext';
import { usePreferences } from '../../contexts/PreferencesContext';
import ErrorBanner from '../../components/ErrorBanner';

export default function SettingsPage() {
  const { user, updatePassword, signOut, isLocalMode } = useAuth();
  const { prefs, updatePreferences } = usePreferences();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: prefs.full_name || '',
    bio: prefs.bio || '',
    preferred_language: prefs.preferred_language || 'English',
    default_explanation_level: prefs.default_explanation_level || 'Beginner',
    theme: prefs.theme || 'light',
    font_size: prefs.font_size || 'medium',
    reduced_motion: Boolean(prefs.reduced_motion),
    high_contrast: Boolean(prefs.high_contrast),
    tts_voice: prefs.tts_voice || '',
    tts_rate: Number(prefs.tts_rate || 1.0),
    daily_goal_minutes: Number(prefs.daily_goal_minutes || 15),
    save_history: prefs.save_history !== false,
  });

  const [voices, setVoices] = useState([]);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [geminiKey, setGeminiKey] = useState(() => getUserGeminiKey());
  const [aiKeyMsg, setAiKeyMsg] = useState('');

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setForm({
      full_name: prefs.full_name || '',
      bio: prefs.bio || '',
      preferred_language: prefs.preferred_language || 'English',
      default_explanation_level: prefs.default_explanation_level || 'Beginner',
      theme: prefs.theme || 'light',
      font_size: prefs.font_size || 'medium',
      reduced_motion: Boolean(prefs.reduced_motion),
      high_contrast: Boolean(prefs.high_contrast),
      tts_voice: prefs.tts_voice || '',
      tts_rate: Number(prefs.tts_rate || 1.0),
      daily_goal_minutes: Number(prefs.daily_goal_minutes || 15),
      save_history: prefs.save_history !== false,
    });
  }, [prefs]);

  useEffect(() => {
    if (isSpeechSupported()) {
      setVoices(getAvailableVoices());
    }
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setError('');
    setSavedMsg('');
    setSaving(true);
    try {
      await updatePreferences(form);
      setSavedMsg('All profile, reading, and accessibility settings have been saved.');
    } catch (err) {
      setError(err.message || 'Unable to persist settings to server.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setPwMsg('');
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setPwMsg('Password updated successfully.');
    } catch (err) {
      setError(err.message || 'Could not update password.');
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteText !== 'DELETE') return;
    setDeleting(true);
    setError('');
    try {
      await apiRequest('/api/account', { method: 'DELETE' });
      await signOut();
      navigate('/');
    } catch (err) {
      setError(err.message || 'Account deletion failed. Ensure backend SUPABASE_SERVICE_ROLE_KEY is configured.');
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold dark:text-white">Profile &amp; Settings</h1>
        <p className="mt-1 text-sm text-ink-secondary dark:text-slate-400">
          Customize your profile, reading preferences, WCAG accessibility options, Text-to-Speech, privacy, and account security.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {savedMsg && (
        <div role="status" className="flex items-center gap-2 rounded-2xl border border-status-success/30 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900">
          <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
          {savedMsg}
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Profile */}
        <section className="card p-6 space-y-4">
          <h2 className="text-base font-bold dark:text-white">Profile Information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="mb-1 block text-xs font-semibold">
                Full Name
              </label>
              <input
                id="set-name"
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="set-email" className="mb-1 block text-xs font-semibold">
                Account Email
              </label>
              <input
                id="set-email"
                type="email"
                disabled
                value={user?.email || ''}
                className="input-field opacity-70"
              />
            </div>
          </div>
          <div>
            <label htmlFor="set-bio" className="mb-1 block text-xs font-semibold">
              Learning Focus / Bio
            </label>
            <textarea
              id="set-bio"
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="e.g., Biology student preparing for exams"
              className="input-field"
            />
          </div>
        </section>

        {/* Reading Preferences */}
        <section className="card p-6 space-y-4">
          <h2 className="text-base font-bold dark:text-white">Reading &amp; Language Preferences</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="set-lang" className="mb-1 block text-xs font-semibold">
                Preferred Language
              </label>
              <select
                id="set-lang"
                value={form.preferred_language}
                onChange={(e) => setForm({ ...form, preferred_language: e.target.value })}
                className="input-field"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name} ({l.native})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-level" className="mb-1 block text-xs font-semibold">
                Default Explanation Level
              </label>
              <select
                id="set-level"
                value={form.default_explanation_level}
                onChange={(e) => setForm({ ...form, default_explanation_level: e.target.value })}
                className="input-field"
              >
                {EXPLANATION_LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-goal" className="mb-1 block text-xs font-semibold">
                Daily Learning Goal (minutes)
              </label>
              <input
                id="set-goal"
                type="number"
                min={5}
                max={240}
                value={form.daily_goal_minutes}
                onChange={(e) => setForm({ ...form, daily_goal_minutes: Number(e.target.value) })}
                className="input-field"
              />
            </div>
          </div>
        </section>

        {/* Accessibility & Appearance */}
        <section className="card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
            <Accessibility className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            Accessibility &amp; Appearance
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold">Color Theme</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, theme: 'light' })}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                    form.theme === 'light'
                      ? 'border-brand-primary bg-brand-light text-brand-primary'
                      : 'border-surface-border dark:border-slate-700'
                  }`}
                >
                  <Sun className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, theme: 'dark' })}
                  className={`flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
                    form.theme === 'dark'
                      ? 'border-brand-primary bg-brand-primary text-white'
                      : 'border-surface-border dark:border-slate-700'
                  }`}
                >
                  <Moon className="mr-1.5 inline h-4 w-4" aria-hidden="true" />
                  Dark Mode
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="set-fontsize" className="mb-1.5 block text-xs font-semibold">
                Text Size
              </label>
              <select
                id="set-fontsize"
                value={form.font_size}
                onChange={(e) => setForm({ ...form, font_size: e.target.value })}
                className="input-field"
              >
                <option value="small">Small (14px)</option>
                <option value="medium">Medium — Default (16px)</option>
                <option value="large">Large (18px)</option>
                <option value="xlarge">Extra Large (20px)</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-surface-border p-3 text-sm dark:border-slate-700">
              <input
                type="checkbox"
                checked={form.reduced_motion}
                onChange={(e) => setForm({ ...form, reduced_motion: e.target.checked })}
                className="h-4 w-4 rounded text-brand-primary"
              />
              <span>Reduce animations and motion</span>
            </label>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-surface-border p-3 text-sm dark:border-slate-700">
              <input
                type="checkbox"
                checked={form.high_contrast}
                onChange={(e) => setForm({ ...form, high_contrast: e.target.checked })}
                className="h-4 w-4 rounded text-brand-primary"
              />
              <span>High contrast text &amp; focus borders</span>
            </label>
          </div>
        </section>

        {/* TTS & Privacy */}
        <section className="card p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
            <Volume2 className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            Text-to-Speech &amp; Privacy
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-voice" className="mb-1 block text-xs font-semibold">
                Default Speech Voice
              </label>
              <select
                id="set-voice"
                value={form.tts_voice}
                onChange={(e) => setForm({ ...form, tts_voice: e.target.value })}
                className="input-field"
              >
                <option value="">System Automatic</option>
                {voices.slice(0, 30).map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} ({v.lang})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-rate" className="mb-1 block text-xs font-semibold">
                Default Playback Speed ({form.tts_rate}x)
              </label>
              <input
                id="set-rate"
                type="range"
                min={0.75}
                max={1.5}
                step={0.05}
                value={form.tts_rate}
                onChange={(e) => setForm({ ...form, tts_rate: Number(e.target.value) })}
                className="mt-2.5 w-full accent-brand-primary"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-surface-border p-3 text-sm dark:border-slate-700">
            <input
              type="checkbox"
              checked={form.save_history}
              onChange={(e) => setForm({ ...form, save_history: e.target.checked })}
              className="h-4 w-4 rounded text-brand-primary"
            />
            <span>Save my simplifications and study outputs to private History</span>
          </label>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
            <Save className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Saving Preferences...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Optional Browser Gemini AI Key & Demo Data */}
      {isLocalMode && (
        <section className="card p-6 space-y-4">
          <h2 className="text-base font-bold dark:text-white">
            Browser AI Engine &amp; Sample Data
          </h2>
          <p className="text-xs text-ink-secondary dark:text-slate-400">
            SimplifyMe works offline with its built-in reading engine. Optionally paste your own Google Gemini API key below (saved only in this browser) to enable neural AI generation directly in your browser.
          </p>
          {aiKeyMsg && <p className="text-xs font-semibold text-status-success">{aiKeyMsg}</p>}
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              aria-label="Optional Gemini API Key"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Optional: AIza... Gemini API key"
              className="input-field flex-1"
            />
            <button
              type="button"
              onClick={() => {
                setUserGeminiKey(geminiKey);
                setAiKeyMsg(geminiKey.trim() ? 'Browser Gemini key saved!' : 'Browser Gemini key cleared — using Built-in Local Engine.');
              }}
              className="btn-secondary shrink-0"
            >
              Save AI Key
            </button>
            <button
              type="button"
              onClick={() => {
                resetLocalWorkspaceData();
                setAiKeyMsg('Sample workspace data restored!');
              }}
              className="btn-secondary shrink-0"
            >
              Restore Sample Data
            </button>
          </div>
        </section>
      )}

      {/* Password Management */}
      <form onSubmit={handlePasswordChange} className="card p-6 space-y-4">
        <h2 className="flex items-center gap-2 text-base font-bold dark:text-white">
          <KeyRound className="h-4 w-4 text-brand-primary" aria-hidden="true" />
          Password Management
        </h2>
        {pwMsg && <p className="text-xs font-semibold text-status-success">{pwMsg}</p>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="password"
            aria-label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password (8+ characters)"
            className="input-field flex-1"
          />
          <button type="submit" className="btn-secondary shrink-0">
            Update Password
          </button>
        </div>
      </form>

      {/* Account Deletion */}
      <section className="card border-red-200 p-6 space-y-3 dark:border-red-900/50">
        <h2 className="flex items-center gap-2 text-base font-bold text-red-700 dark:text-red-400">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          Danger Zone — Account Deletion
        </h2>
        <p className="text-xs text-ink-secondary dark:text-slate-400">
          Permanently delete your account, uploaded private PDFs, history, bookmarks, flashcards, and saved vocabulary. This action cannot be undone.
        </p>
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="rounded-xl border border-red-300 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/40"
          >
            Delete My Account
          </button>
        ) : (
          <div className="space-y-3 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
            <label htmlFor="confirm-del" className="block text-xs font-bold text-red-900 dark:text-red-200">
              Type DELETE to confirm permanent account removal:
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="confirm-del"
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                className="input-field w-full sm:w-48"
                placeholder="DELETE"
              />
              <button
                type="button"
                disabled={deleteText !== 'DELETE' || deleting}
                onClick={handleDeleteAccount}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Confirm Permanent Delete'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  setDeleteText('');
                }}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

