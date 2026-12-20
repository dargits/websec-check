export const SUPPORTED_LOCALES = ['vi', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const LANG_STORAGE_KEY = 'websec-lang';
export const LANG_COOKIE_NAME = 'lang';

export function isLocale(segment: string | undefined): segment is Locale {
  return segment === 'vi' || segment === 'en';
}

export function detectPreferredLocale(
  saved: string | null | undefined,
  browserLang: string | undefined,
): Locale {
  if (saved === 'vi' || saved === 'en') return saved;
  if (browserLang && browserLang.toLowerCase().startsWith('vi')) return 'vi';
  return 'en';
}

export function readPreferredLocale(): Locale {
  let saved: string | null;
  try {
    saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const browserLang = typeof navigator !== 'undefined' ? navigator.language : undefined;
  return detectPreferredLocale(saved, browserLang);
}

export function savePreferredLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
  try {
    const secure =
      typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${LANG_COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  } catch {
    // ignore cookie errors
  }
}

export function extractLocaleFromPath(pathname: string): Locale | null {
  const m = /^\/(vi|en)(?:\/|$)/.exec(pathname);
  return m && isLocale(m[1]) ? m[1] : null;
}

export function stripLocalePrefix(pathname: string): string {
  const stripped = pathname.replace(/^\/(?:vi|en)(?=\/|$)/, '');
  return stripped === '' ? '/' : stripped;
}

/** Build a locale-prefixed path, e.g. localizePath('en', '/privacy') -> '/en/privacy'. */
export function localizePath(locale: Locale, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const withoutLocale = stripLocalePrefix(clean);
  if (withoutLocale === '/') return `/${locale}`;
  return `/${locale}${withoutLocale}`;
}

/** Switch the locale prefix on the current URL while preserving search & hash. */
export function switchLocaleInPath(pathname: string, search: string, hash: string, target: Locale): string {
  const rest = stripLocalePrefix(pathname);
  const base = rest === '/' ? `/${target}` : `/${target}${rest}`;
  return `${base}${search}${hash}`;
}

const KNOWN_LEGACY_PREFIX_RE = /^\/(?:privacy|about|fingerprint|r\/[^/]+)\/?$/;

/**
 * Resolve redirects for root `/`, legacy unprefixed paths (`/privacy`, `/r/:id`, ...),
 * and unknown 2-letter locale prefixes (`/fr/about` -> `/${preferred}/about`).
 */
export function resolveRedirectTarget(
  pathname: string,
  search: string,
  hash: string,
  preferred: Locale,
): string {
  if (pathname === '/' || pathname === '') {
    return `/${preferred}${search}${hash}`;
  }
  if (extractLocaleFromPath(pathname)) {
    return `${pathname}${search}${hash}`;
  }
  // Check for an unknown 2-letter language prefix like /fr/about or /de
  const unknownLang = /^\/[a-z]{2}(?:(\/.*)|$)/i.exec(pathname);
  if (unknownLang) {
    const rest = unknownLang[1] || '/';
    if (rest === '/' || KNOWN_LEGACY_PREFIX_RE.test(rest)) {
      const target = rest === '/' ? `/${preferred}` : `/${preferred}${rest}`;
      return `${target}${search}${hash}`;
    }
  }
  return `/${preferred}${pathname.startsWith('/') ? pathname : `/${pathname}`}${search}${hash}`;
}
