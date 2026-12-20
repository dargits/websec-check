import { describe, expect, it } from 'vitest';
import { enStructured } from '../i18n/en.js';
import { viStructured } from '../i18n/vi.js';
import {
  buildHeadMetadata,
  buildJsonLd,
  buildSitemapXml,
  INDEXABLE_PAGES,
  SEO_CONFIG,
  SITE_ORIGIN,
  type PageKey,
} from './seo-config.js';

const ALL_PAGES: PageKey[] = ['home', 'privacy', 'about', 'fingerprint', 'result', 'notFound'];

describe('SEO_CONFIG', () => {
  it('defines unique titles (<= 60 chars) and descriptions (140–160 chars) for every route × language', () => {
    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const locale of ['vi', 'en'] as const) {
      for (const page of ALL_PAGES) {
        const entry = SEO_CONFIG[locale][page];
        expect(entry.title.length, `${locale}.${page}.title (${entry.title.length})`).toBeLessThanOrEqual(60);
        expect(entry.title.length).toBeGreaterThanOrEqual(15);
        expect(
          entry.description.length,
          `${locale}.${page}.description (${entry.description.length})`,
        ).toBeGreaterThanOrEqual(140);
        expect(
          entry.description.length,
          `${locale}.${page}.description (${entry.description.length})`,
        ).toBeLessThanOrEqual(160);
        expect(titles.has(entry.title)).toBe(false);
        expect(descriptions.has(entry.description)).toBe(false);
        titles.add(entry.title);
        descriptions.add(entry.description);
      }
    }
  });

  it('marks result and 404 pages as noindex, nofollow and indexable pages as index, follow', () => {
    for (const locale of ['vi', 'en'] as const) {
      expect(SEO_CONFIG[locale].result.robots).toBe('noindex, nofollow');
      expect(SEO_CONFIG[locale].notFound.robots).toBe('noindex, nofollow');
      for (const p of INDEXABLE_PAGES) {
        expect(SEO_CONFIG[locale][p.key].robots).toBe('index, follow');
      }
    }
  });
});

describe('buildHeadMetadata', () => {
  it('builds canonical and reciprocal hreflang links (vi, en, x-default -> /)', () => {
    const meta = buildHeadMetadata('/about', 'en', SITE_ORIGIN);
    expect(meta.htmlLang).toBe('en');
    expect(meta.canonical).toBe(`${SITE_ORIGIN}/en/about`);
    expect(meta.ogLocale).toBe('en_US');
    expect(meta.ogLocaleAlternate).toBe('vi_VN');
    expect(meta.alternates).toEqual([
      { hreflang: 'vi', href: `${SITE_ORIGIN}/vi/about` },
      { hreflang: 'en', href: `${SITE_ORIGIN}/en/about` },
      { hreflang: 'x-default', href: `${SITE_ORIGIN}/` },
    ]);
  });

  it('omits hreflang alternates and sets noindex on result pages', () => {
    const meta = buildHeadMetadata('/r/AbCdEf123456', 'vi', SITE_ORIGIN);
    expect(meta.robots).toBe('noindex, nofollow');
    expect(meta.alternates).toEqual([]);
  });
});

describe('buildJsonLd', () => {
  it('emits valid WebApplication + FAQPage matching visible FAQ items in VI and EN', () => {
    for (const locale of ['vi', 'en'] as const) {
      const blocks = buildJsonLd('home', locale, SITE_ORIGIN);
      const parsed = JSON.parse(JSON.stringify(blocks)) as Record<string, unknown>[];
      expect(parsed).toHaveLength(2);
      expect(parsed[0]?.['@type']).toBe('WebApplication');
      expect(parsed[1]?.['@type']).toBe('FAQPage');

      const expectedFaqs = locale === 'vi' ? viStructured.faqs : enStructured.faqs;
      const entities = parsed[1]?.mainEntity as { name: string; acceptedAnswer: { text: string } }[];
      expect(entities.length).toBe(expectedFaqs.length);
      entities.forEach((e, idx) => {
        expect(e.name).toBe(expectedFaqs[idx]!.q);
        expect(e.acceptedAnswer.text).toBe(expectedFaqs[idx]!.a);
      });
    }
  });

  it('emits BreadcrumbList on privacy, about, and fingerprint', () => {
    for (const page of ['privacy', 'about', 'fingerprint'] as const) {
      const blocks = buildJsonLd(page, 'en', SITE_ORIGIN);
      expect(blocks[0]?.['@type']).toBe('BreadcrumbList');
    }
  });
});

describe('buildSitemapXml', () => {
  it('lists all 8 indexable URLs with hreflang alternates and lastmod, excluding /r/ and 404', () => {
    const xml = buildSitemapXml(SITE_ORIGIN, '2026-12-20');
    expect(xml).toContain('<lastmod>2026-12-20</lastmod>');
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/vi</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/en</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/vi/privacy</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/en/privacy</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/vi/about</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/en/about</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/vi/fingerprint</loc>`);
    expect(xml).toContain(`<loc>${SITE_ORIGIN}/en/fingerprint</loc>`);
    expect(xml).toContain(`hreflang="x-default" href="${SITE_ORIGIN}/"`);
    expect(xml).not.toContain('/r/');
    expect(xml).not.toContain('404');
  });
});
