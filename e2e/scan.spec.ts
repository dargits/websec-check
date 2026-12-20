import { expect, test } from '@playwright/test';

test.describe('Website security scan E2E', () => {
  test('scans good HTTPS fixture and gets Grade A (100/100)', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Địa chỉ website (URL)').fill('https://127.0.0.1:4101/');
    await page.getByRole('main').getByRole('button', { name: 'Quét ngay' }).click();

    await expect(page).toHaveURL(/\/(?:vi|en)\/r\/[A-Za-z0-9_-]{12}$/);
    await expect(page.getByTestId('grade-badge')).toHaveText('A', { timeout: 25_000 });
    await expect(page.getByTestId('score-value')).toHaveText('100');
  });

  test('scans bad HTTP fixture and gets Grade F with expected failing findings', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Địa chỉ website (URL)').fill('http://127.0.0.1:4103/');
    await page.getByRole('main').getByRole('button', { name: 'Quét ngay' }).click();

    await expect(page).toHaveURL(/\/(?:vi|en)\/r\/[A-Za-z0-9_-]{12}$/);
    await expect(page.getByTestId('grade-badge')).toHaveText('F', { timeout: 25_000 });
    await expect(page.getByTestId('finding-csp.present')).toContainText(
      'Thiếu header Content-Security-Policy',
    );
    await expect(page.getByTestId('finding-server.version')).toContainText('Apache/2.4.1');
    await expect(page.getByTestId('finding-powered.by')).toContainText('PHP/5.6');
    await expect(page.getByTestId('finding-cookies.httponly')).toContainText('thiếu thuộc tính HttpOnly');
    await expect(page.getByTestId('finding-third.party')).toContainText('quá nhiều tên miền bên thứ ba');
  });

  test('blocks redirect-to-internal fixture (302 → 169.254.169.254) and reports policy block', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByLabel('Địa chỉ website (URL)').fill('http://127.0.0.1:4104/');
    await page.getByRole('main').getByRole('button', { name: 'Quét ngay' }).click();

    await expect(page).toHaveURL(/\/(?:vi|en)\/r\/[A-Za-z0-9_-]{12}$/);
    await expect(page.getByTestId('scan-failed')).toBeVisible({ timeout: 25_000 });
    await expect(page.getByTestId('scan-failed')).toContainText('bị chặn');
  });
});
