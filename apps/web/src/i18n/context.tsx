import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import type { Finding, FindingFix } from '@websec/shared';
import { en, enStructured } from './en';
import { localizeFindingItem } from './findings';
import {
  extractLocaleFromPath,
  localizePath,
  readPreferredLocale,
  savePreferredLocale,
  switchLocaleInPath,
  type Locale,
} from './routing';
import { vi, viStructured, type StructuredDict, type TranslationKey, type Translations } from './vi';

export type { Locale } from './routing';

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
  localePath: (path: string) => string;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  dict: StructuredDict;
  formatDate: (iso: string) => string;
  formatNumber: (n: number, maxFractionDigits?: number) => string;
  localizeError: (code: string | undefined, fallbackMessage?: string) => string;
  localizeFinding: (finding: Finding) => { title: string; why: string; fix?: FindingFix };
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();

  // The URL `:lang` segment is the single source of truth for the active language.
  const locale: Locale = extractLocaleFromPath(location.pathname) ?? readPreferredLocale();

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback(
    (next: Locale) => {
      savePreferredLocale(next);
      const target = switchLocaleInPath(location.pathname, location.search, location.hash, next);
      if (target !== `${location.pathname}${location.search}${location.hash}`) {
        navigate(target, { state: { preserveScroll: true } });
      }
    },
    [location.hash, location.pathname, location.search, navigate],
  );

  const localePath = useCallback((path: string) => localizePath(locale, path), [locale]);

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
        localePath,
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
