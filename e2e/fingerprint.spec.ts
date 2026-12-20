import { expect, test } from '@playwright/test';

test.describe('Browser fingerprint report (/fingerprint) E2E', () => {
  test('renders verdict within 5s in VI and EN, shows webdriver signal, no 360px overflow, no console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    // 1. Desktop VI + webdriver automation signal
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/fingerprint');

    await expect(page.getByTestId('fp-verdict')).toBeVisible({ timeout: 5_000 });
    await expect(page.getByTestId('fp-id')).toHaveText(/^[0-9a-f]{16}$/);

    await page.getByRole('tab', { name: /Tín hiệu tự động hóa/ }).click();
    await expect(page.getByTestId('fp-auto-webdriver')).toBeVisible();

    // 2. Switch to EN and verify verdict & webdriver signal in English
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Browser Fingerprint Report' })).toBeVisible();
    await expect(page.getByTestId('fp-verdict')).toBeVisible({ timeout: 5_000 });
    await page.getByRole('tab', { name: /Automation signals/ }).click();
    await expect(page.getByTestId('fp-auto-webdriver')).toContainText('navigator.webdriver = true');

    // 3. 360px mobile overflow check (including All parameters tab)
    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole('tab', { name: /All parameters/ }).click();
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);

    expect(consoleErrors).toEqual([]);
  });
});
