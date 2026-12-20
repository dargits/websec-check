import { expect, test } from '@playwright/test';

test.describe('English language switcher (i18n) E2E', () => {
  test('switches to EN and renders Home, Result /r/:id, and /privacy in English', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    // Default VI from playwright.config.ts locale: 'vi-VN'
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

    // Switch to EN
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('How secure is');

    // Persists across reload
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Scan bad fixture and verify Result page & findings are in English
    await page.getByLabel('Website URL').fill('http://127.0.0.1:4103/');
    await page.getByRole('main').getByRole('button', { name: 'Scan now' }).click();
    await expect(page.getByTestId('grade-badge')).toHaveText('F', { timeout: 25_000 });
    await expect(page.getByRole('heading', { name: 'Detailed findings' })).toBeVisible();
    await expect(page.getByTestId('finding-csp.present')).toContainText(
      'Missing Content-Security-Policy (CSP) header',
    );
    await expect(page.getByTestId('finding-csp.present')).toContainText('How to fix');

    // Navigate to /privacy and verify English UI + no false leak on private HTTP IP
    await page
      .getByRole('navigation', { name: 'Main navigation' })
      .getByRole('link', {
        name: 'Browser Privacy',
      })
      .click();
    await expect(page.getByRole('heading', { name: 'Browser Privacy Check' })).toBeVisible();
    await expect(page.getByTestId('privacy-verdict')).toContainText('No leaks detected', {
      timeout: 10_000,
    });
    await expect(page.getByTestId('ip-card')).toContainText('Public IP (HTTP)');
  });
});
