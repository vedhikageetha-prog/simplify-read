import React, { useEffect, useRef, useState } from 'react';
import { Volume2, Play, Pause, Square, RotateCcw, Info } from 'lucide-react';
import { getAvailableVoices, isSpeechSupported, pickVoiceForLanguage } from '../lib/speech';
import { usePreferences } from '../contexts/PreferencesContext';

export default function TextToSpeechBar({ text, language = 'English', title = 'Listen to Explanation' }) {
  const { prefs } = usePreferences();
  const [supported] = useState(() => isSpeechSupported());
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(prefs.tts_voice || '');
  const [rate, setRate] = useState(Number(prefs.tts_rate || 1.0));
  const [status, setStatus] = useState('idle'); // idle | speaking | paused
  const [showTextFallback, setShowTextFallback] = useState(false);
  const utteranceRef = useRef(null);

  useEffect(() => {
    if (!supported) return;
    const load = () => {
      const list = getAvailableVoices();
      setVoices(list);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.cancel();
    };
  }, [supported]);

  useEffect(() => {
    setRate(Number(prefs.tts_rate || 1.0));
    if (prefs.tts_voice) setSelectedVoice(prefs.tts_voice);
  }, [prefs.tts_rate, prefs.tts_voice]);

  const cleanText = (text || '').trim();
  if (!cleanText) return null;

  const handlePlay = () => {
    if (!supported) {
      setShowTextFallback(true);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(cleanText);
    const chosen = pickVoiceForLanguage(voices, language, selectedVoice);
    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    }
    utterance.rate = rate;
    utterance.onend = () => setStatus('idle');
    utterance.onerror = () => setStatus('idle');
    utteranceRef.current = utterance;
    setStatus('speaking');
    window.speechSynthesis.speak(utterance);
  };

  const handlePause = () => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setStatus('paused');
  };

  const handleResume = () => {
    if (!supported) return;
    window.speechSynthesis.resume();
    setStatus('speaking');
  };

  const handleStop = () => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    setStatus('idle');
  };

  return (
    <section
      aria-label="Text-to-speech audio controls"
      className="rounded-2xl border border-surface-border bg-surface-bg/70 p-3.5 dark:border-slate-700 dark:bg-slate-800/60"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-ink-main dark:text-white">{title}</p>
            <p className="text-[11px] text-ink-secondary dark:text-slate-400">
              {supported ? 'Browser Speech Synthesis ready' : 'Speech unavailable — readable transcript enabled'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supported ? (
            <>
              {status === 'idle' && (
                <button type="button" onClick={handlePlay} className="btn-primary px-3.5 py-1.5 text-xs">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Play
                </button>
              )}
              {status === 'speaking' && (
                <button type="button" onClick={handlePause} className="btn-secondary px-3.5 py-1.5 text-xs">
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause
                </button>
              )}
              {status === 'paused' && (
                <button type="button" onClick={handleResume} className="btn-primary px-3.5 py-1.5 text-xs">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume
                </button>
              )}
              {status !== 'idle' && (
                <button type="button" onClick={handleStop} className="btn-secondary px-3 py-1.5 text-xs">
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Stop
                </button>
              )}

              <label className="flex items-center gap-1.5 text-xs text-ink-secondary dark:text-slate-300">
                <span>Speed</span>
                <select
                  aria-label="Playback speed"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="rounded-lg border border-surface-border bg-white px-2 py-1 text-xs text-ink-main dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value={0.75}>0.75x</option>
                  <option value={0.9}>0.9x</option>
                  <option value={1.0}>1.0x</option>
                  <option value={1.25}>1.25x</option>
                  <option value={1.5}>1.5x</option>
                </select>
              </label>

              {voices.length > 0 && (
                <label className="flex items-center gap-1.5 text-xs text-ink-secondary dark:text-slate-300">
                  <span className="sr-only">Voice selection</span>
                  <select
                    aria-label="Select speech voice"
                    value={selectedVoice}
                    onChange={(e) => setSelectedVoice(e.target.value)}
                    className="w-full sm:w-auto sm:max-w-[180px] rounded-lg border border-surface-border bg-white px-2 py-1 text-xs text-ink-main dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="">Auto ({language})</option>
                    {voices.slice(0, 25).map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Audio unavailable on this browser
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowTextFallback((v) => !v)}
            className="rounded-lg border border-surface-border bg-white px-2.5 py-1 text-xs font-medium text-ink-main hover:bg-surface-bg dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
          >
            {showTextFallback ? 'Hide Reader View' : 'Reader View'}
          </button>
        </div>
      </div>

      {(showTextFallback || !supported) && (
        <div className="mt-3 rounded-xl border border-surface-border bg-white p-3 text-sm leading-relaxed text-ink-main dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
            Readable Speech Transcript
          </p>
          <p className="whitespace-pre-wrap">{cleanText}</p>
        </div>
      )}
    </section>
  );
}

