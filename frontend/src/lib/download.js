export const EXPLANATION_LEVELS = [
  {
    value: "Explain Like I'm 10",
    shortLabel: 'ELI10',
    description: 'Super clear everyday language and fun analogies.',
  },
  {
    value: 'Beginner',
    shortLabel: 'Beginner',
    description: 'Plain language with helpful definitions and examples.',
  },
  {
    value: 'Intermediate',
    shortLabel: 'Intermediate',
    description: 'Balanced detail with clear cause-and-effect.',
  },
  {
    value: 'Advanced',
    shortLabel: 'Advanced',
    description: 'Rich terminology organized for deep understanding.',
  },
  {
    value: 'Expert',
    shortLabel: 'Expert',
    description: 'Concise, rigorous synthesis for practitioners.',
  },
];

export const SUPPORTED_LANGUAGES = [
  { name: 'English', native: 'English', rtl: false },
  { name: 'Tamil', native: 'தமிழ்', rtl: false },
  { name: 'Hindi', native: 'हिन्दी', rtl: false },
  { name: 'Malayalam', native: 'മലയാളം', rtl: false },
  { name: 'Telugu', native: 'తెలుగు', rtl: false },
  { name: 'Kannada', native: 'ಕನ್ನಡ', rtl: false },
  { name: 'Spanish', native: 'Español', rtl: false },
  { name: 'French', native: 'Français', rtl: false },
  { name: 'German', native: 'Deutsch', rtl: false },
  { name: 'Arabic', native: 'العربية', rtl: true },
  { name: 'Chinese', native: '中文', rtl: false },
  { name: 'Japanese', native: '日本語', rtl: false },
];

export const RTL_LANGUAGE_NAMES = new Set(['arabic', 'hebrew', 'urdu', 'persian', 'farsi']);

export function isRtlLanguage(lang) {
  return RTL_LANGUAGE_NAMES.has((lang || '').trim().toLowerCase());
}

export async function copyToClipboard(text) {
  if (!text) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  }
}

export function downloadTextFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

