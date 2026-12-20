import { expect, test } from '@playwright/test';

test('the tracker renders, navigates, and records a tick', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.countdown b')).toBeVisible();
  await page.locator('.sidebar .nav-item').nth(1).click();
  await expect(page.locator('.card').first()).toBeVisible();
  await page.locator('.card .tick').first().click();
  await expect(page.locator('.toast')).toHaveClass(/show/);
  await page.locator('.sidebar .nav-item').nth(2).click();
  await expect(page.locator('.chart').first()).toBeVisible();
});

test('progress survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.locator('.step').first().click();
  await expect(page.locator('.toast')).toHaveClass(/show/);
  await page.reload();
  await expect(page.locator('.stat').nth(1)).toContainText('1Ticks done');
});

test('the command palette opens with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
});
