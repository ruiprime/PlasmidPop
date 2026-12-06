import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import enHelp from './locales/en/help';
import zhHelp from './locales/zh-CN/help';
import enBench from './locales/en/bench';
import zhBench from './locales/zh-CN/bench';
import enCommon from './locales/en/common';
import enFiles from './locales/en/files';
import enMap from './locales/en/map';
import enDigest from './locales/en/digest';
import zhCommon from './locales/zh-CN/common';
import zhFiles from './locales/zh-CN/files';
import zhMap from './locales/zh-CN/map';
import zhDigest from './locales/zh-CN/digest';

export type LanguagePreference = 'system' | 'en' | 'zh-CN';
const storageKey = 'plasmidpop.language';

export function systemLanguage(languages: readonly string[]): 'en' | 'zh-CN' {
  for (const tag of languages) {
    const base = tag.toLowerCase().split('-')[0];
    if (base === 'zh') return 'zh-CN';
    if (base === 'en') return 'en';
  }
  return 'en';
}

function readPreference(): LanguagePreference {
  try {
    const saved = globalThis.localStorage.getItem(storageKey);
    if (saved === 'en' || saved === 'zh-CN') return saved;
  } catch {
    // The current session still works when storage is unavailable.
  }
  return 'system';
}

let preference = readPreference();
export const getLanguagePreference = (): LanguagePreference => preference;

function currentLanguage() {
  if (preference !== 'system') return preference;
  if (typeof navigator === 'undefined') return 'en';
  const languages = navigator.languages;
  return systemLanguage(languages.length > 0 ? languages : [navigator.language]);
}

i18n.on('languageChanged', (language) => {
  if (typeof document !== 'undefined') document.documentElement.lang = language;
});

void i18n.use(initReactI18next).init({
  lng: currentLanguage(),
  fallbackLng: 'en',
  supportedLngs: ['en', 'zh-CN'],
  load: 'currentOnly',
  defaultNS: 'common',
  ns: ['common', 'files', 'map', 'digest', 'bench', 'help'],
  resources: {
    en: {
      common: enCommon,
      files: enFiles,
      map: enMap,
      digest: enDigest,
      bench: enBench,
      help: enHelp,
    },
    'zh-CN': {
      common: zhCommon,
      files: zhFiles,
      map: zhMap,
      digest: zhDigest,
      bench: zhBench,
      help: zhHelp,
    },
  },
  initAsync: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export function setLanguagePreference(next: LanguagePreference): void {
  preference = next;
  try {
    if (next === 'system') globalThis.localStorage.removeItem(storageKey);
    else globalThis.localStorage.setItem(storageKey, next);
  } catch {
    // Keep the preference for the rest of this session.
  }
  void i18n.changeLanguage(currentLanguage());
}

if (typeof window !== 'undefined') {
  window.addEventListener('languagechange', () => {
    if (preference === 'system') void i18n.changeLanguage(currentLanguage());
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== storageKey && event.key !== null) return;
    preference = readPreference();
    void i18n.changeLanguage(currentLanguage());
  });
}

export default i18n;
