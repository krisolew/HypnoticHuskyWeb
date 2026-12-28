import { defineConfig, devices } from '@playwright/test';
import { GRAPHICS } from './scripts/graphics.js';
import { site } from './site.config.js';

const { pathname } = new URL(site.url);
const PORT = 4318;
// Not "localhost", which Firefox sometimes looks up as another address than the one the server uses.
const address = `http://127.0.0.1:${PORT}${pathname}`;

// Tests the built site under its real base path. Run `npm run build` first.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 6,
  timeout: 30000,
  use: { baseURL: address },
  webServer: { command: `npx vite preview --port ${PORT} --strictPort --host 127.0.0.1 --bypass-lock`, url: address, reuseExistingServer: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], launchOptions: { args: GRAPHICS } } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
