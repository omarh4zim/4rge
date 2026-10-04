import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { createUser, uniqueEmail, uniqueUsername } from './helpers/users';
import {
  consoleLog,
  expectConsoleLine,
  expectStatus,
  replaceCode,
  requireCompileService,
  tapFab,
} from './helpers/runner';
import { TEMPLATES } from '../lib/code/templates';

/**
 * Doc 13 acceptance checks against the real compile service + run frame (R4).
 * Screenshots go to docs/verification/R4/.
 */
const SHOTS = 'docs/verification/R4';
type MonacoWindow = {
  monaco?: {
    editor: {
      getModelMarkers(filter: object): unknown[];
      getEditors(): { revealLineInCenter(line: number): void }[];
    };
  };
};
const COUNTER = TEMPLATES.find((t) => t.id === 'counter')!.code;

test.describe.configure({ mode: 'serial', timeout: 120_000 });
test.use({
  viewport: { width: 1440, height: 900 },
  // The config's fake x-forwarded-for would also go on the frame's cross-origin
  // artifact requests and fail their CORS preflight (real browsers send no such
  // header). Users here are created via the admin API, so no IP-keyed limits apply.
  extraHTTPHeaders: {},
});

test.beforeAll(requireCompileService);
test.beforeEach(({ page }) => {
  if (!process.env.E2E_DEBUG) return;
  page.on('console', (m) =>
    console.log(`[browser:${m.type()}]`, m.text().slice(0, 400))
  );
  page.on('pageerror', (e) =>
    console.log('[pageerror]', e.message.slice(0, 400))
  );
  page.on('response', (r) => {
    if (r.url().includes('/api/code/'))
      console.log('[api]', r.status(), r.url().split('/api/code/')[1]);
  });
});

async function signIn(page: import('@playwright/test').Page) {
  const username = uniqueUsername('sbx');
  await createUser(uniqueEmail('sandbox'), {
    username,
    account_type: 'self_learner',
    onboarded: true,
  });
  await login(page, username);
}

test('Counter: Run, then hot reload keeps the counter value', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/sandbox');
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running');
  await page.waitForTimeout(1000); // first frame paint
  await page.screenshot({ path: `${SHOTS}/01-sandbox-counter-running.png` });

  for (let i = 1; i <= 3; i++) {
    await tapFab(page);
    await expectConsoleLine(page, `count=${i}`);
  }
  await page.screenshot({
    path: `${SHOTS}/02-sandbox-counter-3-before-reload.png`,
  });

  await replaceCode(
    page,
    COUNTER.replace(
      "title: const Text('Counter')",
      "title: const Text('Hot reloaded')"
    ),
    'Hot reloaded'
  );
  const t0 = Date.now();
  await page.keyboard.press('ControlOrMeta+S');
  await expectStatus(page, 'reloading', 5_000);
  await expectStatus(page, 'running');
  console.log(`hot reload (save → applied): ${Date.now() - t0} ms`);
  await page.waitForTimeout(500);
  await page.screenshot({
    path: `${SHOTS}/03-sandbox-after-reload-still-3.png`,
  });

  // If state survived, the next tap prints 4, not 1.
  await tapFab(page);
  await expectConsoleLine(page, 'count=4');
  await expect(consoleLog(page)).not.toContainText('count=1count=1');
});

test('Syntax error: squiggle within ~1 s, readable console message, no white screen', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/sandbox');
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running');

  await replaceCode(
    page,
    COUNTER.replace('setState(() => _count++);', 'setState(() => _count++)')
  );
  // The squiggle exists as soon as the analysis server's marker is set (doc 13: ~1 s).
  const t0 = Date.now();
  await expect
    .poll(
      () =>
        page.evaluate(
          () =>
            (window as unknown as MonacoWindow).monaco?.editor.getModelMarkers(
              {}
            ).length ?? 0
        ),
      {
        timeout: 3_000,
        intervals: [50],
      }
    )
    .toBeGreaterThan(0);
  const squiggleMs = Date.now() - t0;
  console.log(
    `squiggle after edit: ${squiggleMs} ms (500 ms debounce + analyze)`
  );
  expect(squiggleMs).toBeLessThan(1_500);
  // Scroll the error line into view (Monaco only paints visible lines), as a learner would see it.
  await page.evaluate(() => {
    const m = (window as unknown as MonacoWindow).monaco!;
    const line = (
      m.editor.getModelMarkers({})[0] as { startLineNumber: number }
    ).startLineNumber;
    m.editor.getEditors()[0].revealLineInCenter(line);
  });
  await expect(
    page.locator('.monaco-editor .squiggly-error').first()
  ).toBeVisible();

  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'error');
  await expect(consoleLog(page)).toContainText('Compile error');
  await expect(consoleLog(page)).toContainText("Expected ';'");
  await expect(consoleLog(page)).toContainText('What this means');
  // The phone keeps the last good app instead of going blank.
  await expect(page.getByTestId('run-frame')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/04-sandbox-syntax-error.png` });
});

test('Dart-only program runs as a console program', async ({ page }) => {
  await signIn(page);
  await page.goto('/sandbox?template=dart');
  await page.getByRole('button', { name: 'Run' }).click();
  await expectStatus(page, 'running');
  await expectConsoleLine(page, 'Class average: 86.0');
  await expect(
    page.getByText('Console program', { exact: true })
  ).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/05-sandbox-dart-console.png` });
});

test('Signed-out users are refused by the compile proxy', async ({
  request,
}) => {
  const res = await request.post('/api/code/compile', {
    data: { source: 'void main() {}' },
  });
  expect(res.status()).toBe(401);
});

test.describe('360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('tabs Code · Phone · Console, Run jumps to the phone', async ({
    page,
  }) => {
    await signIn(page);
    await page.goto('/sandbox');
    await page.screenshot({ path: `${SHOTS}/06-sandbox-360-code.png` });
    await page.getByRole('button', { name: 'Run' }).click();
    await expect(page.getByRole('tab', { name: 'Phone' })).toHaveAttribute(
      'aria-selected',
      'true',
      { timeout: 30_000 }
    );
    await expectStatus(page, 'running');
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SHOTS}/07-sandbox-360-phone.png` });
    await tapFab(page);
    await page.getByRole('tab', { name: 'Console' }).click();
    await expectConsoleLine(page, 'count=1');
    await page.screenshot({ path: `${SHOTS}/08-sandbox-360-console.png` });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });
});
