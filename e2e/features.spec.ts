import { expect, test } from '@playwright/test';

test('appearance picks theme, accent and custom color; motion persists', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sidebar .nav-item').nth(3).click();
  await expect(page.locator('#s-title')).toBeVisible();

  const root = page.locator('html');

  // Theme picker: System / Light / Dark.
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(root).toHaveAttribute('data-theme', 'light');

  // Accent swatches drive the --accent CSS variable.
  await page.getByRole('button', { name: 'Green accent' }).click();
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(accent.toLowerCase()).toBe('#2fbf5b');

  // Custom color picker accepts any value.
  await page.getByLabel('Custom accent color').fill('#123456');
  const custom = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(custom.toLowerCase()).toBe('#123456');

  await page.getByRole('checkbox', { name: 'Reduce motion' }).check();
  await expect(root).toHaveAttribute('data-reduce-motion', 'true');

  // Everything persists across a reload.
  await page.reload();
  await page.locator('.sidebar .nav-item').nth(3).click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(root).toHaveAttribute('data-reduce-motion', 'true');
  const persisted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--accent').trim());
  expect(persisted.toLowerCase()).toBe('#123456');
});

test('missions can be searched, filtered, switched to list view, and created', async ({ page }) => {
  await page.goto('/');
  await page.locator('.sidebar .nav-item').nth(1).click();
  await expect(page.locator('.card').first()).toBeVisible();

  await page.locator('#mission-search').fill('year journal');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.locator('.card')).toHaveCount(13);

  await page.getByRole('button', { name: /^Also/ }).click();
  await expect(page.locator('.card')).toHaveCount(4);
  await page.getByRole('button', { name: /^All/ }).click();

  await page.getByRole('button', { name: 'List view' }).click();
  await expect(page.locator('.mission-row')).toHaveCount(13);
  await page.reload();
  await page.locator('.sidebar .nav-item').nth(1).click();
  await expect(page.locator('.mission-row')).toHaveCount(13);
  await page.getByRole('button', { name: 'Grid view' }).click();

  await page.locator('.top-add').click();
  const editor = page.getByRole('dialog', { name: 'New mission' });
  await editor.locator('#f-title').fill('Publish launch notes');
  await editor.locator('#f-count').fill('4');
  await editor.getByRole('button', { name: 'Save mission' }).click();
  await expect(page.getByRole('dialog', { name: 'New mission' })).toHaveCount(0);
  const card = page.locator('.card').filter({ hasText: 'Publish launch notes' });
  await expect(card).toBeVisible();
  await expect(card.locator('.tick')).toHaveCount(4);
  await card.locator('.tick').first().click();
  await expect(card.locator('.tick.done')).toHaveCount(1);
  await expect(card).toContainText('1/4');
});

test.describe('mobile layout', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('floating tab bar navigates without horizontal overflow', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.tabbar')).toBeVisible();
    await expect(page.locator('.sidebar')).toBeHidden();

    for (const [index, name] of [[0, 'today'], [1, 'missions'], [2, 'insights'], [3, 'settings']] as const) {
      await page.locator('.tabbar button').nth(index).click();
      await page.waitForTimeout(250);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${name} should not overflow horizontally`).toBeLessThanOrEqual(0);
    }
    await page.locator('.tabbar button').nth(1).click();
    await expect(page.locator('.card').first()).toBeVisible();
    const filters = page.locator('.filter-scroll');
    await filters.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(page.getByRole('button', { name: /^Archived/ })).toBeVisible();
  });
});
