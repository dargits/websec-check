import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Finding, FindingFix } from '@websec/shared';
import { en, enStructured } from './en';
import { localizeFindingItem } from './findings';
import { vi, viStructured, type StructuredDict, type TranslationKey, type Translations } from './vi';

export type Locale = 'vi' | 'en';

const STORAGE_KEY = 'websec-lang';

function readInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  if (typeof navigator !== 'undefined' && navigator.language) {
    return navigator.language.toLowerCase().startsWith('vi') ? 'vi' : 'en';
  }
  return 'vi';
}

const DICTS: Record<Locale, Translations> = { vi, en };
const STRUCTURED: Record<Locale, StructuredDict> = { vi: viStructured, en: enStructured };

function interpolate(template: string, vars?: Record<string, string | number>): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_match, k: string) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`,
  );
}

export interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  dict: StructuredDict;
  formatDate: (iso: string) => string;
  formatNumber: (n: number, maxFractionDigits?: number) => string;
  localizeError: (code: string | undefined, fallbackMessage?: string) => string;
  localizeFinding: (finding: Finding) => { title: string; why: string; fix?: FindingFix };
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => interpolate(DICTS[locale][key], vars),
    [locale],
  );

  const formatDate = useCallback(
    (iso: string) => {
      try {
        return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
          dateStyle: 'short',
          timeStyle: 'medium',
        }).format(new Date(iso));
      } catch {
        return iso;
      }
    },
    [locale],
  );

  const formatNumber = useCallback(
    (n: number, maxFractionDigits = 1) =>
      new Intl.NumberFormat(locale === 'vi' ? 'vi-VN' : 'en-US', {
        maximumFractionDigits: maxFractionDigits,
      }).format(n),
    [locale],
  );

  const localizeError = useCallback(
    (code: string | undefined, fallbackMessage?: string) => {
      if (code) {
        const key = `err.${code}` as TranslationKey;
        if (key in DICTS[locale]) {
          // For Vietnamese, prefer specific server reason when provided (e.g. exact SSRF reason)
          if (locale === 'vi' && fallbackMessage && (code === 'URL_NOT_ALLOWED' || code === 'INVALID_URL')) {
            return fallbackMessage;
          }
          return DICTS[locale][key];
        }
      }
      return fallbackMessage || DICTS[locale]['err.REQUEST_FAILED'];
    },
    [locale],
  );

  const localizeFinding = useCallback((finding: Finding) => localizeFindingItem(finding, locale), [locale]);

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t,
        dict: STRUCTURED[locale],
        formatDate,
        formatNumber,
        localizeError,
        localizeFinding,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within I18nProvider');
  return ctx;
}
