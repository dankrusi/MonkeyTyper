import { expect, test } from '@playwright/test';

// Gameplay tests run silently and independently of model downloads and installed voices.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('typebird:sound', 'false'));
});

test('defaults to German and stays fullscreen between practice sessions', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Welches Wörterbuch?' })).toBeVisible();
  await expect(page.locator('#dictionary-list button')).toHaveCount(6);
  await expect(page.locator('#session')).toBeHidden();
  await page.getByRole('button', { name: 'Tiere', exact: true }).click();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await expect(page.locator('#menu')).toBeHidden();
  await expect(page.locator('#keyboard')).toBeHidden();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FUCHS');
  await expect(page.locator('#word-emoji')).toHaveText('🦊');
  await page.keyboard.press('A');
  await expect(page.locator('.letter.solid')).toHaveCount(0);
  await page.keyboard.press('F');
  await expect(page.locator('.letter.solid')).toHaveText('F');
  await page.keyboard.type('uchs');
  await expect(page.locator('#practice')).toHaveClass(/celebrate/);
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'KATZE');
  await page.getByRole('button', { name: 'Zurück zur Wörterbuchauswahl' }).click();
  await expect(page.getByRole('heading', { name: 'Welches Wörterbuch?' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  await page.getByRole('button', { name: 'Alphabet', exact: true }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'A');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
  expect(errors).toEqual([]);
});

test('adds and edits a persistent custom dictionary from the picker', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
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
  const pad = page.getByRole('textbox', { name: 'FreeType-Notizblock' });
  await expect(pad).toBeFocused();
  await pad.fill('Hello, Pip!');
  await page.getByRole('button', { name: 'Zurück zur Wörterbuchauswahl' }).click();
  await expect(page.locator('#menu')).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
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
  await page.getByRole('button', { name: 'English' }).click();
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
  await page.getByRole('button', { name: 'English' }).click();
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

test('Pip crosses the stage and lands at different heights', async ({ page }) => {
  await page.setViewportSize({ width: 1060, height: 700 });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable in this test'));
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Animals' }).click();
  const pip = page.locator('.pip');
  const home = (await pip.boundingBox())!;
  await expect(pip).toHaveAttribute('data-perch', 'left-low');

  await page.keyboard.type('fox');
  await expect(pip).toHaveClass(/is-flying/);
  await expect(pip).toHaveAttribute('data-perch', 'right-low');
  const apex = await pip.evaluate((bird) => {
    bird.getAnimations()[0].currentTime = 546;
    const { x, y } = bird.getBoundingClientRect();
    return { x, y };
  });
  expect(apex.x).toBeGreaterThan(home.x + 100);
  expect(apex.y).toBeLessThan(home.y - 100);
  await expect(pip).not.toHaveClass(/is-flying/);
  const right = (await pip.boundingBox())!;
  expect(right.x).toBeGreaterThan(home.x + 400);
  expect(Math.abs(right.y - home.y)).toBeLessThan(5);

  await page.keyboard.press('Enter');
  await expect(pip).toHaveAttribute('data-perch', 'left-high');
  await expect(pip).not.toHaveClass(/is-flying/);
  const high = (await pip.boundingBox())!;
  expect(Math.abs(high.x - home.x)).toBeLessThan(5);
  expect(high.y).toBeLessThan(home.y - 150);

  await page.setViewportSize({ width: 360, height: 700 });
  await page.keyboard.press('Enter');
  await expect(pip).toHaveAttribute('data-perch', 'right-mid');
  await expect(pip).not.toHaveClass(/is-flying/);
  const mobile = (await pip.boundingBox())!;
  expect(mobile.x).toBeGreaterThan(180);
  expect(mobile.x + mobile.width).toBeLessThan(360);
});

test('switches between English and German dictionaries and remembers the choice', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Deutsch' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'English' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'English' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Deutsch' }).click();
  await expect(page.getByRole('heading', { name: 'Welches Wörterbuch?' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await page.getByRole('button', { name: 'Tiere', exact: true }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FUCHS');
  await expect(page.locator('#word-emoji')).toHaveText('🦊');
  for (let i = 0; i < 5; i++) await page.keyboard.press('Enter');
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'BÄR');
  await page.keyboard.press('B');
  // Playwright's virtual keyboard uses a US layout, so simulate a German key.
  await page.locator('#practice').dispatchEvent('keydown', { key: 'ä', bubbles: true });
  await page.keyboard.press('R');
  await expect(page.locator('#announcement')).toHaveText('Gut gemacht! Du hast BÄR getippt.');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Deutsch' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Wörterbücher' })).toBeVisible();
  await page.getByRole('button', { name: 'Einstellungen schliessen' }).click();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Which dictionary?' })).toBeVisible();
  await page.getByRole('button', { name: 'Animals' }).click();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FOX');
});

test('reads each key and waits for the completed spelling before advancing', async ({ page }) => {
  await page.clock.install();
  // Simulate the system voice while Piper is downloading, with explicit speech completion.
  await page.addInitScript(() => {
    window.Worker = class { postMessage() {} terminate() {} } as unknown as typeof Worker;
    const spoken: string[] = [];
    let active: SpeechSynthesisUtterance | undefined;
    window.SpeechSynthesisUtterance = class {
      constructor(public text: string) {}
    } as unknown as typeof SpeechSynthesisUtterance;
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [{ lang: 'de-DE', localService: true }, { lang: 'en-US', localService: true }],
      speak: (utterance: SpeechSynthesisUtterance) => {
        active = utterance;
        spoken.push(`${utterance.lang}: ${utterance.text}`);
        document.documentElement.dataset.spoken = JSON.stringify(spoken);
        document.documentElement.dataset.spokenAt = String(performance.now());
      },
      cancel: () => { active = undefined; },
    } });
    window.addEventListener('finish-speech', () => {
      const utterance = active;
      active = undefined;
      utterance?.onend?.(new Event('end') as SpeechSynthesisEvent);
    });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Ton', exact: true }).click();
  await page.getByRole('button', { name: 'Tiere', exact: true }).click();
  const spoken = () => page.evaluate(() => JSON.parse(document.documentElement.dataset.spoken ?? '[]') as string[]);
  const finish = () => page.evaluate(() => {
    const endedAt = performance.now();
    window.dispatchEvent(new Event('finish-speech'));
    return endedAt;
  });
  const lastSpokenAt = () => page.evaluate(() => Number(document.documentElement.dataset.spokenAt));
  const word = 'de-DE: fuchs.';
  const spelling = 'de-DE: Eff, Uh, Zeh, Hah, Ess.';
  const prompt = [word, spelling, word];
  await expect.poll(spoken).toEqual([word]);
  await page.keyboard.press('F');
  await expect.poll(spoken).toEqual([word]);
  const openingWordEnded = await finish();
  await page.clock.fastForward(600);
  await expect.poll(spoken).toEqual([word, spelling]);
  expect(await lastSpokenAt() - openingWordEnded).toBeGreaterThanOrEqual(599);
  await finish();
  await page.clock.fastForward(250);
  await expect.poll(spoken).toEqual(prompt);
  await finish();
  await expect.poll(spoken).toEqual([...prompt, 'de-DE: Eff.']);
  await finish();
  await page.keyboard.press('Z');
  await expect.poll(spoken).toContain('de-DE: Zett.');
  await finish();
  await page.keyboard.type('uchs');
  for (const name of ['Uh', 'Zeh', 'Hah', 'Ess']) {
    await expect.poll(spoken).toContain(`de-DE: ${name}.`);
    await finish();
  }
  const completedKeys = [...prompt, 'de-DE: Eff.', 'de-DE: Zett.', 'de-DE: Uh.', 'de-DE: Zeh.', 'de-DE: Hah.', 'de-DE: Ess.'];
  await expect.poll(spoken).toEqual([...completedKeys, word]);
  await page.clock.fastForward(2300);
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FUCHS');
  const completedWordEnded = await finish();
  await page.clock.fastForward(600);
  await expect.poll(spoken).toEqual([...completedKeys, word, spelling]);
  expect(await lastSpokenAt() - completedWordEnded).toBeGreaterThanOrEqual(599);
  await finish();
  await page.clock.fastForward(250);
  await expect.poll(spoken).toEqual([...completedKeys, ...prompt]);
  const finalWordEnded = await finish();
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'FUCHS');
  await page.clock.fastForward(600);
  await expect(page.locator('#word')).toHaveAttribute('aria-label', 'KATZE');
  await expect.poll(spoken).toContain('de-DE: katze.');
  expect(await lastSpokenAt() - finalWordEnded).toBeGreaterThanOrEqual(599);
  await page.locator('#back').click();
  await page.getByRole('button', { name: 'English' }).click();
  await page.getByRole('button', { name: 'Animals' }).click();
  await expect.poll(spoken).toContain('en-US: fox.');
  await finish();
  await page.clock.fastForward(600);
  await expect.poll(spoken).toContain('en-US: eff, oh, ex.');
});
