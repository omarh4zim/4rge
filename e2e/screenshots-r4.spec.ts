/**
 * R4 report screenshots: 375 px, empty and error states.
 *   SCREENSHOTS=R4 PW_CHANNEL=chrome pnpm exec playwright test e2e/screenshots-r4.spec.ts
 * (The acceptance-flow screenshots come from sandbox.spec.ts / items-runner.spec.ts.)
 */
import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import {
  addCourseContent,
  admin,
  createPublicCourse,
  createUser,
  uniqueEmail,
  uniqueUsername,
} from './helpers/users';
import { expectStatus, requireCompileService, tapFab } from './helpers/runner';

const SHOTS = 'docs/verification/R4';

test.skip(
  process.env.SCREENSHOTS !== 'R4',
  'set SCREENSHOTS=R4 to capture the R4 report screenshots'
);
test.describe.configure({ mode: 'serial', timeout: 120_000 });
test.use({ extraHTTPHeaders: {} }); // see sandbox.spec.ts
test.beforeAll(requireCompileService);

async function signIn(page: import('@playwright/test').Page) {
  const username = uniqueUsername('shot');
  const user = await createUser(uniqueEmail('shots'), {
    username,
    account_type: 'self_learner',
    onboarded: true,
  });
  await login(page, username);
  return user;
}

test.describe('375 px', () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test('sandbox: code, phone after Run', async ({ page }) => {
    await signIn(page);
    await page.goto('/sandbox');
    await expect(page.getByRole('tab', { name: 'Code' })).toBeVisible(); // hydrated, mobile layout
    await expect(page.locator('.monaco-editor').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/15-sandbox-375-code.png` });
    await page.getByRole('button', { name: 'Run' }).click();
    await expectStatus(page, 'running');
    await page.waitForTimeout(1000);
    await tapFab(page);
    await page.screenshot({ path: `${SHOTS}/16-sandbox-375-phone.png` });
  });

  test('quest workspace: Run on a function-only quest shows the compiler error', async ({
    page,
  }) => {
    const pub = await createPublicCourse(`Shots ${Date.now()}`);
    const items = await addCourseContent(pub.id, pub.owner.id);
    const user = await signIn(page);
    await admin
      .from('enrollments')
      .insert({ user_id: user.id, course_id: pub.id });
    await page.goto(`/courses/${pub.slug}/items/${items.quest}`);
    await page.getByRole('tab', { name: 'Code' }).click();
    await page.getByRole('button', { name: 'Run' }).click();
    await expect(page.getByRole('tab', { name: 'Preview' })).toBeVisible();
    await expect(page.getByTestId('run-status')).toHaveAttribute(
      'data-status',
      /running|error/,
      { timeout: 60_000 }
    );
    await page.getByRole('tab', { name: 'Preview' }).click();
    await page.screenshot({ path: `${SHOTS}/17-quest-375-run.png` });
  });
});

test('empty state: My snippets for a new user', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  await page.goto('/sandbox');
  await page.getByRole('button', { name: 'My snippets' }).click();
  await expect(page.getByText('Nothing saved yet')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/18-my-snippets-empty.png` });
});

test('error state: compiler unavailable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);
  // Simulate the compile service being down (cold start / outage) for this page only.
  await page.route('**/api/code/compile', (route) =>
    route.fulfill({
      status: 503,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'unavailable',
        message:
          'The compiler is starting up or unavailable. Try again in a moment.',
      }),
    })
  );
  await page.goto('/sandbox');
  await expect(page.locator('.monaco-editor').first()).toBeVisible();
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'error');
  await expect(page.getByTestId('console')).toContainText('starting up');
  await page.screenshot({ path: `${SHOTS}/19-compiler-unavailable.png` });
});

test('not found: a shared link that does not exist (signed out)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const res = await page.goto('/s/DoesNotExist1');
  expect(res?.status()).toBe(404);
  await page.screenshot({ path: `${SHOTS}/20-shared-not-found.png` });
});
