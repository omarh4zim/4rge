import { test as base, expect } from '@playwright/test';

/**
 * The app's auth rate limits key on the client IP (doc 07). Locally every
 * request comes from one address, so each worker presents its own made-up IP
 * and a run never trips limits left over from the previous one (tests that
 * check the limits still hit them). The header goes only to the app's own
 * origin: cross-origin requests (DartPad backend, CDNs) must stay "simple".
 */
const workerIp = `10.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;

export const test = base.extend<{ appIp: string }>({
  appIp: [
    async ({ context, baseURL }, use) => {
      const origin = new URL(baseURL ?? 'http://localhost:3100').origin;
      await context.route(
        (url) => url.origin === origin,
        (route) =>
          route.continue({
            headers: {
              ...route.request().headers(),
              'x-forwarded-for': workerIp,
            },
          })
      );
      await use(workerIp);
    },
    { auto: true },
  ],
});

export { expect };
