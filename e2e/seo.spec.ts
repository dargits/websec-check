import { expect, test } from '@playwright/test';

const SITE_ORIGIN = 'https://websec.shyit.id.vn';

const INDEXABLE_ROUTES = [
  { path: '/vi', lang: 'vi', ogLocale: 'vi_VN', suffix: '' },
  { path: '/en', lang: 'en', ogLocale: 'en_US', suffix: '' },
  { path: '/vi/privacy', lang: 'vi', ogLocale: 'vi_VN', suffix: '/privacy' },
  { path: '/en/privacy', lang: 'en', ogLocale: 'en_US', suffix: '/privacy' },
  { path: '/vi/about', lang: 'vi', ogLocale: 'vi_VN', suffix: '/about' },
  { path: '/en/about', lang: 'en', ogLocale: 'en_US', suffix: '/about' },
  { path: '/vi/fingerprint', lang: 'vi', ogLocale: 'vi_VN', suffix: '/fingerprint' },
  { path: '/en/fingerprint', lang: 'en', ogLocale: 'en_US', suffix: '/fingerprint' },
] as const;

test.describe('SEO, SSR prerendering & server redirects', () => {
  for (const route of INDEXABLE_ROUTES) {
    test(`metadata, hreflang, OG tags and zero console errors on ${route.path}`, async ({ page }) => {
      const consoleErrors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => consoleErrors.push(err.message));

      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);

      await expect(page.locator('html')).toHaveAttribute('lang', route.lang);
      const title = await page.title();
      expect(title.length).toBeGreaterThan(10);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(title).toMatch(/\| WebSec Check$/);

      const desc = await page.locator('meta[name="description"]').getAttribute('content');
      expect(desc?.length ?? 0).toBeGreaterThanOrEqual(140);
      expect(desc?.length ?? 0).toBeLessThanOrEqual(160);

      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index, follow');
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}/${route.lang}${route.suffix}`,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="vi"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}/vi${route.suffix}`,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}/en${route.suffix}`,
      );
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}/`,
      );

      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', route.ogLocale);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
        'content',
        `${SITE_ORIGIN}/${route.lang}${route.suffix}`,
      );
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        'content',
        new RegExp(`^${SITE_ORIGIN}/og/.+\\.png$`),
      );
      await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
        'content',
        'summary_large_image',
      );

      // Exactly one H1 per page
      await expect(page.locator('h1')).toHaveCount(1);
      expect(consoleErrors).toEqual([]);
    });
  }

  test('result page has noindex, nofollow meta and header', async ({ page }) => {
    const response = await page.goto('/en/r/nonexistent1');
    expect(response?.status()).toBe(200);
    expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('server HTTP status codes: 302 /, 301 legacy & trailing slash, 404 unknown, 200 sitemap/robots/OG', async ({
    request,
  }) => {
    const rootVi = await request.get('/', {
      maxRedirects: 0,
      headers: { 'Accept-Language': 'vi-VN,vi;q=0.9' },
    });
    expect(rootVi.status()).toBe(302);
    expect(rootVi.headers()['location']).toBe('/vi');
    expect(rootVi.headers()['vary']).toContain('Accept-Language');
    expect(rootVi.headers()['vary']).toContain('Cookie');

    const rootEn = await request.get('/', {
      maxRedirects: 0,
      headers: { 'Accept-Language': 'en-US,en;q=0.9' },
    });
    expect(rootEn.status()).toBe(302);
    expect(rootEn.headers()['location']).toBe('/en');

    const legacy = await request.get('/privacy', {
      maxRedirects: 0,
      headers: { 'Accept-Language': 'en-US' },
    });
    expect(legacy.status()).toBe(301);
    expect(legacy.headers()['location']).toBe('/en/privacy');

    const trailing = await request.get('/en/about/', { maxRedirects: 0 });
    expect(trailing.status()).toBe(301);
    expect(trailing.headers()['location']).toBe('/en/about');

    const notFound = await request.get('/en/xyz', { maxRedirects: 0 });
    expect(notFound.status()).toBe(404);
    expect(notFound.headers()['x-robots-tag']).toBe('noindex, nofollow');
    expect(await notFound.text()).toContain('404');

    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    expect(sitemapText).toContain('https://websec.shyit.id.vn/vi');
    expect(sitemapText).toContain('https://websec.shyit.id.vn/en/fingerprint');
    expect(sitemapText).not.toContain('/r/');

    const robots = await request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain('Disallow: /*/r/');
    expect(robotsText).toContain('Sitemap: https://websec.shyit.id.vn/sitemap.xml');

    const ogImg = await request.get('/og/home-en.png');
    expect(ogImg.status()).toBe(200);
    expect(ogImg.headers()['content-type']).toContain('image/png');
  });

  test('prerendered HTML contains full H1 and JSON-LD with JavaScript disabled', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();

    await page.goto('http://127.0.0.1:3101/en/about');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('h1')).toHaveText('About WebSec Check');
    await expect(page.locator('main')).toContainText('4-Layer SSRF Defense');

    const aboutSchemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(aboutSchemas.length).toBeGreaterThanOrEqual(1);
    expect(JSON.parse(aboutSchemas[0]!)['@type']).toBe('BreadcrumbList');

    await page.goto('http://127.0.0.1:3101/vi');
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.locator('h1')).toContainText('Website của bạn');
    const homeSchemas = await page.locator('script[type="application/ld+json"]').allTextContents();
    expect(homeSchemas.length).toBe(2);
    expect(JSON.parse(homeSchemas[0]!)['@type']).toBe('WebApplication');
    expect(JSON.parse(homeSchemas[1]!)['@type']).toBe('FAQPage');

    await context.close();
  });
});
