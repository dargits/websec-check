import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test.describe('Responsive layout (360px) & theme toggle', () => {
  test('has no horizontal overflow at 360px on /, /r/:id, /privacy and /about', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });

    // 1. Home /
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);

    // 2. Result /r/:id (bad fixture so findings & code blocks render)
    await page.getByLabel('Địa chỉ website (URL)').fill('http://127.0.0.1:4103/');
    await page.getByRole('main').getByRole('button', { name: 'Quét ngay' }).click();
    await expect(page.getByTestId('grade-badge')).toHaveText('F', { timeout: 25_000 });
    await expectNoHorizontalOverflow(page);

    // 3. Privacy /privacy
    await page.goto('/privacy');
    await expect(page.getByTestId('ip-card')).toBeVisible({ timeout: 10_000 });
    await expectNoHorizontalOverflow(page);

    // 4. About /about
    await page.goto('/about');
    await expect(page.getByRole('heading', { name: 'Giới thiệu WebSec Check' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('theme toggle switches between dark and light and persists across reload', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    await page.getByRole('button', { name: 'Chuyển sang giao diện sáng' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
});
