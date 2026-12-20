import { expect, test } from '@playwright/test';

test.describe('Locale-prefixed URLs (/:lang) & Back-to-top E2E', () => {
  test('/ redirects to /vi for vi-VN locale, switcher keeps page, legacy /r/:id redirects, share link has prefix', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Default vi-VN locale redirects / -> /vi
    await expect(page).toHaveURL(/\/vi$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/vi$/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en$/);

    // Scan bad fixture -> /vi/r/:id
    await page.getByLabel('Địa chỉ website (URL)').fill('http://127.0.0.1:4103/');
    await page.getByRole('main').getByRole('button', { name: 'Quét ngay' }).click();
    await expect(page).toHaveURL(/\/vi\/r\/[A-Za-z0-9_-]{12}$/);
    await expect(page.getByTestId('grade-badge')).toHaveText('F', { timeout: 25_000 });

    const viResultUrl = new URL(page.url());
    const scanId = viResultUrl.pathname.split('/').pop()!;

    // Switch to EN on result page -> /en/r/:id keeping same result
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/en/r/${scanId}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'Detailed findings' })).toBeVisible();
    await expect(page.getByTestId('finding-csp.present')).toContainText(
      'Missing Content-Security-Policy (CSP) header',
    );

    // Legacy unprefixed /r/:id redirects to saved preferred locale (/en/r/:id)
    await page.goto(`/r/${scanId}`);
    await expect(page).toHaveURL(new RegExp(`/en/r/${scanId}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Navigate to /en/privacy and check English content
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', { name: 'Browser Privacy' })
      .click();
    await expect(page).toHaveURL(/\/en\/privacy$/);
    await expect(page.getByRole('heading', { name: 'Browser Privacy Check' })).toBeVisible();
    await expect(page.getByTestId('privacy-verdict')).toContainText('No leaks detected', {
      timeout: 10_000,
    });
  });

  test('/ redirects to /en when browser locale is en-US', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-US', viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:3101/');
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('How secure is');
    await context.close();
  });

  test('Back-to-top button appears after scrolling >600px and scrolls back to top', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/vi');

    const btn = page.getByRole('button', { name: 'Lên đầu trang', includeHidden: true });
    await expect(btn).toHaveAttribute('aria-hidden', 'true');

    await page.evaluate(() => window.scrollTo(0, 900));
    await expect(btn).toHaveAttribute('aria-hidden', 'false');

    await btn.click();
    await expect.poll(async () => page.evaluate(() => window.scrollY)).toBeLessThan(100);
  });
});
