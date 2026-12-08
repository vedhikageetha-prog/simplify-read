import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'simplifyme_preferences_v1';

const DEFAULT_PREFS = {
  full_name: '',
  bio: '',
  preferred_language: 'English',
  default_explanation_level: 'Beginner',
  theme: 'light',
  font_size: 'medium',
  reduced_motion: false,
  high_contrast: false,
  tts_voice: '',
  tts_rate: 1.0,
  daily_goal_minutes: 15,
  save_history: true,
  onboarding_completed: false,
};

const PreferencesContext = createContext(null);

export function PreferencesProvider({ children }) {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState(() => {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      return cached ? { ...DEFAULT_PREFS, ...JSON.parse(cached) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });
  const [syncing, setSyncing] = useState(false);

  // Apply theme, font-size, reduced-motion, and high-contrast to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.classList.remove('font-small', 'font-medium', 'font-large', 'font-xlarge');
    root.classList.add(`font-${prefs.font_size || 'medium'}`);

    if (prefs.reduced_motion) root.classList.add('reduced-motion');
    else root.classList.remove('reduced-motion');

    if (prefs.high_contrast) root.classList.add('high-contrast');
    else root.classList.remove('high-contrast');

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }
  }, [prefs]);

  const loadFromServer = useCallback(async () => {
    if (!user) return;
    try {
      const profile = await apiRequest('/api/profile');
      if (profile) {
        setPrefs((prev) => ({
          ...prev,
          ...profile,
          tts_rate: Number(profile.tts_rate ?? prev.tts_rate),
        }));
      }
    } catch {
      // Silently keep local preferences if backend is temporarily unreachable
    }
  }, [user]);

  useEffect(() => {
    loadFromServer();
  }, [loadFromServer]);

  const updatePreferences = useCallback(
    async (partial, { persistServer = true } = {}) => {
      setPrefs((prev) => ({ ...prev, ...partial }));
      if (persistServer && user) {
        setSyncing(true);
        try {
          const updated = await apiRequest('/api/profile', {
            method: 'PATCH',
            body: partial,
          });
          setPrefs((prev) => ({
            ...prev,
            ...updated,
            tts_rate: Number(updated.tts_rate ?? prev.tts_rate),
          }));
        } finally {
          setSyncing(false);
        }
      }
    },
    [user]
  );

  return (
    <PreferencesContext.Provider
      value={{
        prefs,
        syncing,
        updatePreferences,
        refreshPreferences: loadFromServer,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used inside PreferencesProvider');
  return ctx;
}

