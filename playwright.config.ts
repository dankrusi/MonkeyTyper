import { defineConfig } from '@playwright/test';

// Playwright launches headless Chrome with its own isolated temporary profile.
export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:42424', channel: 'chrome', headless: true },
  webServer: { command: 'pnpm dev', url: 'http://127.0.0.1:42424', reuseExistingServer: true },
});
