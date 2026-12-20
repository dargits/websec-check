export type SupportedLocale = 'vi' | 'en';

export type ServerRouteAction =
  | { kind: 'redirect'; status: 301 | 302; location: string; vary: boolean }
  | { kind: 'prerender'; locale: SupportedLocale; relPath: string }
  | { kind: 'dynamic-result'; locale: SupportedLocale }
  | { kind: 'not-found'; locale: SupportedLocale };

const PRERENDER_PAGES: ReadonlyMap<string, { locale: SupportedLocale; relPath: string }> = new Map([
  ['/vi', { locale: 'vi', relPath: 'vi/index.html' }],
  ['/en', { locale: 'en', relPath: 'en/index.html' }],
  ['/vi/privacy', { locale: 'vi', relPath: 'vi/privacy/index.html' }],
  ['/en/privacy', { locale: 'en', relPath: 'en/privacy/index.html' }],
  ['/vi/about', { locale: 'vi', relPath: 'vi/about/index.html' }],
  ['/en/about', { locale: 'en', relPath: 'en/about/index.html' }],
  ['/vi/fingerprint', { locale: 'vi', relPath: 'vi/fingerprint/index.html' }],
  ['/en/fingerprint', { locale: 'en', relPath: 'en/fingerprint/index.html' }],
]);

const LEGACY_PATH_RE = /^\/(?:privacy|about|fingerprint|r\/[^/]+)$/;
const LOCALIZED_RESULT_RE = /^\/(vi|en)\/r\/[^/]+$/;
const LOCALE_PREFIX_RE = /^\/(vi|en)(?:\/|$)/;

/** Parse the functional `lang` cookie (`vi` or `en`). */
export function parseLangCookie(cookieHeader: string | undefined): SupportedLocale | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    if (name !== 'lang') continue;
    const value = part.slice(eq + 1).trim();
    if (value === 'vi' || value === 'en') return value;
  }
  return null;
}

/** Pick preferred locale from `lang` cookie first, then `Accept-Language` (prefer `vi`), else `en`. */
export function pickPreferredLocale(
  cookieHeader: string | undefined,
  acceptLanguageHeader: string | undefined,
): SupportedLocale {
  const fromCookie = parseLangCookie(cookieHeader);
  if (fromCookie) return fromCookie;

  if (!acceptLanguageHeader) return 'en';

  let viQ = -1;
  let enQ = -1;

  for (const rawEntry of acceptLanguageHeader.split(',')) {
    const [tagPart, ...params] = rawEntry.trim().split(';');
    const tag = (tagPart ?? '').trim().toLowerCase();
    if (!tag) continue;

    let q = 1;
    for (const p of params) {
      const m = /^q=([0-9.]+)$/i.exec(p.trim());
      if (m && m[1] !== undefined) {
        const parsed = Number.parseFloat(m[1]);
        if (!Number.isNaN(parsed)) q = parsed;
      }
    }
    if (q <= 0) continue;

    if (tag === 'vi' || tag.startsWith('vi-')) {
      viQ = Math.max(viQ, q);
    } else if (tag === 'en' || tag.startsWith('en-')) {
      enQ = Math.max(enQ, q);
    }
  }

  if (viQ > 0 && viQ >= enQ) return 'vi';
  return 'en';
}

/** Resolve how Express should handle a non-API, non-asset GET/HEAD request. */
export function resolveServerRoute(
  pathname: string,
  rawSearch: string,
  cookieHeader: string | undefined,
  acceptLanguageHeader: string | undefined,
): ServerRouteAction {
  const preferred = pickPreferredLocale(cookieHeader, acceptLanguageHeader);

  // 1. Root `/` -> 302 to /vi or /en with Vary: Accept-Language, Cookie
  if (pathname === '/' || pathname === '') {
    return {
      kind: 'redirect',
      status: 302,
      location: `/${preferred}${rawSearch}`,
      vary: true,
    };
  }

  // 2. Trailing slash normalization (e.g. /en/about/ -> /en/about)
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const trimmed = pathname.replace(/\/+$/, '') || '/';
    if (LEGACY_PATH_RE.test(trimmed)) {
      return {
        kind: 'redirect',
        status: 301,
        location: `/${preferred}${trimmed}${rawSearch}`,
        vary: true,
      };
    }
    return {
      kind: 'redirect',
      status: 301,
      location: `${trimmed}${rawSearch}`,
      vary: false,
    };
  }

  // 3. Legacy unprefixed paths (/privacy, /about, /fingerprint, /r/:id) -> 301
  if (LEGACY_PATH_RE.test(pathname)) {
    return {
      kind: 'redirect',
      status: 301,
      location: `/${preferred}${pathname}${rawSearch}`,
      vary: true,
    };
  }

  // 4. Prerendered static routes (/vi, /en, /vi/privacy, ...)
  const prerendered = PRERENDER_PAGES.get(pathname);
  if (prerendered) {
    return { kind: 'prerender', locale: prerendered.locale, relPath: prerendered.relPath };
  }

  // 5. Dynamic scan result pages (/:lang/r/:id)
  const resultMatch = LOCALIZED_RESULT_RE.exec(pathname);
  if (resultMatch && (resultMatch[1] === 'vi' || resultMatch[1] === 'en')) {
    return { kind: 'dynamic-result', locale: resultMatch[1] };
  }

  // 6. Unknown routes -> real HTTP 404 with localized 404 page
  const prefixMatch = LOCALE_PREFIX_RE.exec(pathname);
  const locale: SupportedLocale =
    prefixMatch && (prefixMatch[1] === 'vi' || prefixMatch[1] === 'en')
      ? prefixMatch[1]
      : preferred;
  return { kind: 'not-found', locale };
}
