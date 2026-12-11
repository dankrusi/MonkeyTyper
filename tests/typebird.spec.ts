import { expect, test } from '@playwright/test';

test('practises letters, ignores a wrong key, celebrates and advances', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FOX');
  await expect(page.locator('#word-emoji')).toHaveText('🦊');
  await page.keyboard.press('A');
  await expect(page.locator('.letter.solid')).toHaveCount(0);
  await page.keyboard.press('F');
  await expect(page.locator('.letter.solid')).toHaveText('F');
  await page.getByRole('button', { name: 'O', exact: true }).click();
  await page.keyboard.press('X');
  await expect(page.locator('#stage')).toHaveClass(/celebrate/);
  await expect(page.locator('#score-count')).toHaveText('1 word');
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'CAT');
  await page.getByRole('button', { name: /Alphabet A–Z/ }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'A');
  await page.getByRole('button', { name: 'Skip word' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'B');
  expect(errors).toEqual([]);
});

test('persists custom dictionaries and supports editing them', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Add your own' }).click();
  await page.getByLabel('Dictionary name').fill('My words');
  await page.getByLabel(/^Words/).fill('RED FOX, 🦊\nZÜRICH');
  await page.getByRole('button', { name: 'Save dictionary' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'RED FOX');
  await page.keyboard.type('red fox');
  await expect(page.locator('#stage')).toHaveClass(/celebrate/);
  await page.reload();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'RED FOX');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Edit My words' }).click();
  await page.getByLabel(/^Words/).fill('SUN, ☀️');
  await page.getByLabel('Show word emojis').uncheck();
  await page.getByRole('button', { name: 'Save dictionary' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'SUN');
  await expect(page.locator('#word-emoji')).toBeHidden();
});

test('keeps a free-typing draft and provides a fullscreen toggle', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Enter fullscreen' }).click();
  await expect(page.locator('#app')).toHaveClass(/focus-mode/);
  await expect(page.locator('.sidebar')).toBeHidden();
  await page.getByRole('button', { name: 'Exit fullscreen' }).click();
  await expect(page.locator('.sidebar')).toBeVisible();
  await page.getByRole('button', { name: 'Free type' }).click();
  await page.getByRole('textbox', { name: 'My notepad' }).fill('Hello, Pip!');
  await expect(page.locator('#pad-count')).toHaveText('11 characters');
  await page.reload();
  await page.getByRole('button', { name: 'Free type' }).click();
  await expect(page.getByRole('textbox', { name: 'My notepad' })).toHaveValue('Hello, Pip!');
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'My notepad' })).toHaveValue('');
});

test('fits a narrow screen and supports onscreen typing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('button', { name: 'F', exact: true }).click();
  await expect(page.locator('.letter.solid')).toHaveText('F');
});
