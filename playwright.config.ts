import { defineConfig, devices } from '@playwright/test';
import { ANON_KEY, SERVICE_ROLE_KEY, SUPABASE_URL } from './e2e/helpers/env';

/**
 * e2e always runs its own Next server on :3100 against the LOCAL Supabase
 * stack (`supabase start`), never the dev project in .env.local.
 * Run: `PW_CHANNEL=chrome pnpm exec playwright test` (stop `pnpm dev` first:
 * Next allows one dev server per project directory).
 */
const PORT = 3100;

// The app's auth rate limits key on the client IP (doc 07). Locally every
// request comes from one address, so each worker (this config loads once per
// worker process) presents its own made-up IP; a run never trips limits left
// over from the previous one. Tests that check the limits still hit them.
const workerIp = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

export default defineConfig({
  testDir: './e2e',
  // The dev server compiles routes on first hit; under full parallel load
  // that alone can take seconds, so allow more than the 30 s / 5 s defaults.
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // Deletes e2e-created courses/users so `supabase test db` stays green after a run.
  globalTeardown: './e2e/global-teardown.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'html' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    extraHTTPHeaders: { 'x-forwarded-for': workerIp },
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      // PW_CHANNEL=chrome uses the installed Chrome instead of a Playwright download.
      use: {
        ...devices['Desktop Chrome'],
        channel: process.env.PW_CHANNEL || undefined,
      },
    },
  ],
  webServer: {
    command: `pnpm exec next dev --port ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_KEY,
    },
  },
});
