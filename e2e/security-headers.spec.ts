import { test, expect } from './fixtures';
import { login } from './helpers/auth';
import { createUser, uniqueEmail, uniqueUsername } from './helpers/users';

/** R4.6 (doc 07): the app can't be framed and may only frame the run frame + Supabase. */
test('app pages send framing headers', async ({ request }) => {
  const res = await request.get('/login');
  const csp = res.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toMatch(
    /frame-src 'self' http:\/\/localhost:5200 http:\/\/127\.0\.0\.1:54321/
  );
  expect(csp).toContain("object-src 'none'");
  expect(res.headers()['x-frame-options']).toBe('DENY');
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});

test('run frame sends its own strict CSP, framable only by the app', async ({
  request,
}) => {
  const res = await request.get('http://localhost:5200/frame.html');
  const csp = res.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("default-src 'none'");
  expect(csp).toMatch(/frame-ancestors [^;]*http:\/\/localhost:3100/);
  // Scripts only from itself, the DartPad backend and Flutter's CanvasKit CDN.
  expect(csp).toMatch(
    /script-src 'self' blob: https:\/\/stable\.api\.dartpad\.dev https:\/\/www\.gstatic\.com 'wasm-unsafe-eval';/
  );
  expect(res.headers()['access-control-allow-origin']).toBe('*');
});

test('production builds do not ship the dev runner', async ({ page }) => {
  test.skip(!process.env.E2E_PROD, 'only meaningful against `next start`');
  // Signed in, so the auth gate lets the request reach the page itself.
  const email = uniqueEmail('devrunner');
  await createUser(email, {
    username: uniqueUsername('devrun'),
    account_type: 'student',
    onboarded: true,
  });
  await login(page, email);
  const res = await page.goto('/dev/runner');
  expect(res?.status()).toBe(404);
});
