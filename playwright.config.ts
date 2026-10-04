import { defineConfig, devices } from '@playwright/test';
import { ANON_KEY, SERVICE_ROLE_KEY, SUPABASE_URL } from './e2e/helpers/env';

/**
 * e2e always runs its own Next server on :3100 against the LOCAL Supabase
 * stack (`supabase start`), never the dev project in .env.local.
 * Run: `PW_CHANNEL=chrome pnpm exec playwright test` (stop `pnpm dev` first:
 * Next allows one dev server per project directory).
 */
const PORT = 3100;
// R4: the sandbox needs the run frame (separate origin) and the compile service.
// The compile service is Docker, started by hand:
//   docker compose -f services/compile/docker-compose.yml up -d
const FRAME_PORT = 5200;
const COMPILE_URL =
  process.env.E2E_COMPILE_SERVICE_URL ?? 'http://localhost:8085';
const COMPILE_TOKEN =
  process.env.E2E_COMPILE_SERVICE_TOKEN ?? 'local-dev-compile-token';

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
  webServer: [
    {
      // E2E_PROD=1 runs a production build instead (for latency numbers; slow to start).
      command: process.env.E2E_PROD
        ? `pnpm exec next build && pnpm exec next start --port ${PORT}`
        : `pnpm exec next dev --port ${PORT}`,
      url: `http://localhost:${PORT}/login`,
      reuseExistingServer: false,
      timeout: process.env.E2E_PROD ? 600_000 : 180_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: SUPABASE_URL,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON_KEY,
        SUPABASE_SERVICE_ROLE_KEY: SERVICE_ROLE_KEY,
        COMPILE_SERVICE_URL: COMPILE_URL,
        COMPILE_SERVICE_TOKEN: COMPILE_TOKEN,
        NEXT_PUBLIC_COMPILE_ARTIFACTS_URL: `${COMPILE_URL}/artifacts`,
        NEXT_PUBLIC_RUN_FRAME_ORIGIN: `http://localhost:${FRAME_PORT}`,
      },
    },
    {
      // A static server: reusing one that's already up (pnpm frame:dev) is fine.
      command: `node run-frame/build.mjs && node run-frame/serve.mjs ${FRAME_PORT}`,
      url: `http://localhost:${FRAME_PORT}/frame.html`,
      reuseExistingServer: true,
      timeout: 30_000,
      env: {
        RUN_FRAME_PARENT_ORIGINS: `http://localhost:${PORT},http://localhost:3000`,
        NEXT_PUBLIC_COMPILE_ARTIFACTS_URL: `${COMPILE_URL}/artifacts`,
      },
    },
  ],
});
