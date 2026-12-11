import { expect, test } from '@playwright/test';

test('starts at the picker and opens fullscreen word practice', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Which dictionary?' })).toBeVisible();
  await expect(page.locator('#dictionary-list button')).toHaveCount(6);
  await expect(page.locator('#session')).toBeHidden();
  await page.getByRole('button', { name: 'Animals' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#keyboard')).toBeHidden();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FOX');
  await expect(page.locator('#word-emoji')).toHaveText('🦊');
  await page.keyboard.press('A');
  await expect(page.locator('.letter.solid')).toHaveCount(0);
  await page.keyboard.press('F');
  await expect(page.locator('.letter.solid')).toHaveText('F');
  await page.keyboard.type('ox');
  await expect(page.locator('#practice')).toHaveClass(/celebrate/);
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'CAT');
  await page.getByRole('button', { name: 'Back to dictionaries' }).click();
  await expect(page.getByRole('heading', { name: 'Which dictionary?' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await page.getByRole('button', { name: /Alphabet A–Z/ }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'A');
  expect(errors).toEqual([]);
});

test('adds and edits a persistent custom dictionary from the picker', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('My words');
  await page.getByLabel(/^Words/).fill('RED FOX, 🦊\nZÜRICH');
  await page.getByRole('button', { name: 'Save dictionary' }).click();
  await page.getByRole('button', { name: 'My words' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'RED FOX');
  await page.keyboard.type('red fox');
  await expect(page.locator('#practice')).toHaveClass(/celebrate/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Which dictionary?' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'My words' })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Edit My words' }).click();
  await page.getByLabel(/^Words/).fill('SUN, ☀️');
  await page.getByRole('button', { name: 'Save dictionary' }).click();
  await page.getByRole('button', { name: 'My words' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'SUN');
});

test('opens FreeType fullscreen and restores a draft', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'FreeType' }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  const pad = page.getByRole('textbox', { name: 'FreeType notepad' });
  await expect(pad).toBeFocused();
  await pad.fill('Hello, Pip!');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'FreeType' }).click();
  await expect(pad).toHaveValue('Hello, Pip!');
});

test('uses a minimal practice screen even when fullscreen is unavailable', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen is unavailable'));
  });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  await page.getByRole('button', { name: 'Animals' }).click();
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#practice')).toBeVisible();
  expect(await page.locator('#practice').evaluate((el) => el.getBoundingClientRect().height)).toBe(800);
  await page.keyboard.press('F');
  await expect(page.locator('.letter.solid')).toHaveText('F');
  await page.keyboard.press('Escape');
  await expect(page.locator('#menu')).toBeVisible();
});

test('marks mistakes, undoes letters and skips without a stale celebration timer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: 'Animals' }).click();
  await page.keyboard.press('F');
  await page.keyboard.press('Z');
  await expect(page.locator('.letter.wrong')).toHaveText('O');
  await expect(page.locator('.letter.solid')).toHaveCount(1);
  await page.keyboard.press('Backspace');
  await expect(page.locator('.letter.current')).toHaveText('F');
  await expect(page.locator('.letter.solid')).toHaveCount(0);
  await page.keyboard.type('fox');
  await expect(page.locator('.pip-flight')).toHaveCSS('animation-duration', '2.05s');
  await expect(page.locator('.pip-clap-left')).toHaveCSS('animation-iteration-count', '3');
  await page.keyboard.press('Backspace');
  await expect(page.locator('.letter.current')).toHaveText('X');
  await expect(page.locator('#practice')).not.toHaveClass(/celebrate/);
  await page.keyboard.press('X');
  await page.keyboard.press('Enter');
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'CAT');
  await page.clock.fastForward(2500);
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'CAT');
});
