import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useI18n } from '../i18n/context';
import { stripLocalePrefix } from '../i18n/routing';
import type { TranslationKey } from '../i18n/vi';

function upsertMeta(name: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, hreflang?: string): void {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]:not([hreflang])`;
  let el = document.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    if (hreflang) el.setAttribute('hreflang', hreflang);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function pageSeoKeys(strippedPath: string): { titleKey: TranslationKey; descKey: TranslationKey } {
  if (strippedPath === '/' || strippedPath === '') {
    return { titleKey: 'seo.home.title', descKey: 'seo.home.desc' };
  }
  if (strippedPath.startsWith('/privacy')) {
    return { titleKey: 'seo.privacy.title', descKey: 'seo.privacy.desc' };
  }
  if (strippedPath.startsWith('/fingerprint')) {
    return { titleKey: 'seo.fingerprint.title', descKey: 'seo.fingerprint.desc' };
  }
  if (strippedPath.startsWith('/about')) {
    return { titleKey: 'seo.about.title', descKey: 'seo.about.desc' };
  }
  if (strippedPath.startsWith('/r/')) {
    return { titleKey: 'seo.result.title', descKey: 'seo.result.desc' };
  }
  return { titleKey: 'seo.notFound.title', descKey: 'seo.notFound.desc' };
}

/**
 * Updates document.title, meta description, canonical, and hreflang links on
 * every route/locale change using pure DOM APIs (CSP-safe, no inline scripts).
 */
export function useRouteSeo(): void {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();

  useEffect(() => {
    const rest = stripLocalePrefix(pathname);
    const suffix = rest === '/' ? '' : rest;
    const origin = window.location.origin;

    const { titleKey, descKey } = pageSeoKeys(rest);
    document.title = t(titleKey);
    upsertMeta('description', t(descKey));

    upsertLink('canonical', `${origin}/${locale}${suffix}`);
    upsertLink('alternate', `${origin}/vi${suffix}`, 'vi');
    upsertLink('alternate', `${origin}/en${suffix}`, 'en');
    upsertLink('alternate', `${origin}/vi${suffix}`, 'x-default');
  }, [locale, pathname, t]);
}
