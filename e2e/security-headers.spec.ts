import { test, expect } from '@playwright/test';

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
  expect(csp).not.toContain('www.gstatic.com');
  expect(res.headers()['access-control-allow-origin']).toBe('*');
});
