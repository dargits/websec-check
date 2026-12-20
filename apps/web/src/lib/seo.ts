import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { useI18n } from '../i18n/context';
import { stripLocalePrefix } from '../i18n/routing';
import { buildHeadMetadata, SITE_ORIGIN } from './seo-config';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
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

function removeHreflangLinks(): void {
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
}

/**
 * Synchronizes document.title, meta description, robots, canonical, hreflang,
 * Open Graph, and Twitter Card tags on every route/locale change using pure
 * DOM APIs (CSP-safe, no inline scripts).
 */
export function useRouteSeo(): void {
  const { locale } = useI18n();
  const { pathname } = useLocation();

  useEffect(() => {
    const rest = stripLocalePrefix(pathname);
    const meta = buildHeadMetadata(rest, locale, SITE_ORIGIN);

    document.documentElement.lang = meta.htmlLang;
    document.title = meta.title;

    upsertMeta('name', 'description', meta.description);
    upsertMeta('name', 'robots', meta.robots);

    upsertLink('canonical', meta.canonical);
    if (meta.alternates.length > 0) {
      for (const alt of meta.alternates) {
        upsertLink('alternate', alt.href, alt.hreflang);
      }
    } else {
      removeHreflangLinks();
    }

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'WebSec Check');
    upsertMeta('property', 'og:locale', meta.ogLocale);
    upsertMeta('property', 'og:locale:alternate', meta.ogLocaleAlternate);
    upsertMeta('property', 'og:title', meta.ogTitle);
    upsertMeta('property', 'og:description', meta.ogDescription);
    upsertMeta('property', 'og:url', meta.ogUrl);
    upsertMeta('property', 'og:image', meta.ogImage);
    upsertMeta('property', 'og:image:alt', meta.ogImageAlt);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', meta.ogTitle);
    upsertMeta('name', 'twitter:description', meta.ogDescription);
    upsertMeta('name', 'twitter:image', meta.ogImage);
    upsertMeta('name', 'twitter:image:alt', meta.ogImageAlt);
  }, [locale, pathname]);
}
