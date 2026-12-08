export function isSpeechSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function getAvailableVoices() {
  if (!isSpeechSupported()) return [];
  return window.speechSynthesis.getVoices() || [];
}

export function pickVoiceForLanguage(voices, languageName, preferredVoiceName) {
  if (!voices.length) return null;
  if (preferredVoiceName) {
    const exact = voices.find((v) => v.name === preferredVoiceName);
    if (exact) return exact;
  }
  const langMap = {
    English: 'en',
    Tamil: 'ta',
    Hindi: 'hi',
    Malayalam: 'ml',
    Telugu: 'te',
    Kannada: 'kn',
    Spanish: 'es',
    French: 'fr',
    German: 'de',
    Arabic: 'ar',
    Chinese: 'zh',
    Japanese: 'ja',
  };
  const code = langMap[languageName] || '';
  if (code) {
    const match = voices.find((v) => v.lang.toLowerCase().startsWith(code));
    if (match) return match;
  }
  return voices.find((v) => v.default) || voices[0];
}

