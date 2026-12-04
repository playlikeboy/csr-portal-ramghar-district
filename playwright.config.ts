import {defineConfig, devices} from '@playwright/test';

/**
 * End-to-end journeys. Start the app first (npm run dev, or use a deployed URL):
 *   E2E_BASE_URL=http://localhost:3100 npx playwright test
 * Journeys run in order (they hand a project from role to role) and create uniquely named records.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 180_000,
  expect: {timeout: 30_000},
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3100',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    navigationTimeout: 120_000,
    actionTimeout: 30_000,
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
});
