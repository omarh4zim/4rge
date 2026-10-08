import { test, expect } from '@playwright/test';
import { login } from './helpers/auth';
import { createUser, uniqueEmail, uniqueUsername } from './helpers/users';
import {
  consoleLog,
  expectConsoleLine,
  expectStatus,
  replaceCode,
  requireCompileService,
  editorText,
  tapFab,
  timeUntilRunning,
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
  // E2E_THINK_MS: wait like a learner reading the code first (lets the prewarmed frame load).
  if (process.env.E2E_THINK_MS)
    await page.waitForTimeout(Number(process.env.E2E_THINK_MS));
  // Run → app started in the frame (doc 05 budget: p95 < 4 s), timed in the page.
  const runMs = await timeUntilRunning(page, () =>
    page.getByRole('button', { name: 'Run' }).click()
  );
  console.log(`run (click → app started in the frame): ${runMs} ms`);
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
  const reloadMs = await timeUntilRunning(
    page,
    () => page.keyboard.press('ControlOrMeta+S'),
    'reloading'
  );
  console.log(`hot reload (save → applied in the frame): ${reloadMs} ms`);
  await expectStatus(page, 'running');
  await page.waitForTimeout(500);
  await page.screenshot({
    path: `${SHOTS}/03-sandbox-after-reload-still-3.png`,
  });

  // If state survived, the next tap prints 4, not 1.
  await tapFab(page);
  await expectConsoleLine(page, 'count=4');

  await expect(consoleLog(page)).not.toContainText('count=1count=1');
});

test('latency (E2E_PERF=1): first Run after reading, hot reload, Restart after idle', async ({
  page,
}) => {
  test.skip(
    !process.env.E2E_PERF,
    'set E2E_PERF=1 (ideally with E2E_PROD=1) to measure'
  );
  await signIn(page);
  await page.goto('/sandbox');
  await page.waitForTimeout(10_000); // reading the template; the frame prewarms meanwhile
  const runMs = await timeUntilRunning(page, () =>
    page.getByRole('button', { name: 'Run' }).click()
  );
  await page.waitForTimeout(3_000);
  await replaceCode(
    page,
    COUNTER.replace(
      "title: const Text('Counter')",
      "title: const Text('Perf')"
    ),
    'Perf'
  );
  const reloadMs = await timeUntilRunning(
    page,
    () => page.keyboard.press('ControlOrMeta+S'),
    'reloading'
  );
  await page.waitForTimeout(25_000); // idle: the spare frame loads after 15 s
  const restartMs = await timeUntilRunning(page, () =>
    page.getByRole('button', { name: 'Restart' }).click()
  );
  console.log(
    `PERF first-run=${runMs} hot-reload=${reloadMs} restart-after-idle=${restartMs}`
  );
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
    COUNTER.replace('setState(() => _count++);', 'setState(() => _count++)'),
    undefined,
    { format: false } // time the squiggle from the edit itself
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
  // Serial runs measure ~600-900 ms (see REPORT); a fully parallel suite on one laptop
  // (Supabase + compile service + 8 browsers) can push it past 2 s, so allow 3 s here.
  expect(squiggleMs).toBeLessThan(3_000);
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

test('Share: a signed-out visitor sees the code and it runs only after clicking Run', async ({
  page,
  browser,
}) => {
  await signIn(page);
  await page.goto('/sandbox');
  await page.getByLabel('Snippet name').fill('E2E shared counter');
  await page.getByRole('button', { name: 'Share' }).click();
  const link = page.getByTestId('share-url');
  await expect(link).toBeVisible({ timeout: 15_000 });
  const href = (await link.getAttribute('href'))!;
  expect(href).toMatch(/^\/s\/[A-Za-z0-9]{10}$/);
  await page.screenshot({ path: `${SHOTS}/09-sandbox-shared.png` });

  const anon = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const viewer = await anon.newPage();
  await viewer.goto(href);
  await expect(
    viewer.getByRole('heading', { name: 'E2E shared counter' })
  ).toBeVisible();
  await expect(viewer.locator('.monaco-editor')).toContainText('CounterApp');
  // Never auto-runs: no frame, nothing compiled, until the viewer asks.
  await viewer.waitForTimeout(2_000);
  await expect(viewer.getByTestId('run-frame')).toHaveCount(0);
  await expect(viewer.getByTestId('run-status')).toHaveAttribute(
    'data-status',
    'idle'
  );
  await viewer.screenshot({
    path: `${SHOTS}/10-shared-logged-out-before-run.png`,
  });

  await viewer.getByRole('button', { name: 'Run' }).click();
  await expectStatus(viewer, 'running');
  await viewer.waitForTimeout(1_000);
  await tapFab(viewer);
  await expectConsoleLine(viewer, 'count=1');
  await viewer.screenshot({
    path: `${SHOTS}/11-shared-logged-out-after-run.png`,
  });

  // Fork needs an account: signed-out viewers go to login and come back.
  await viewer.getByRole('link', { name: 'Fork' }).click();
  await expect(viewer).toHaveURL(/\/login\?next=/);

  // Unshare: the link stops working.
  await page.getByRole('button', { name: 'Unshare' }).click();
  await expect(page.getByTestId('share-url')).toHaveCount(0);
  const gone = await viewer.goto(href);
  expect(gone?.status()).toBe(404);
  await anon.close();
});

test('Fork: a signed-in user starts from a shared snippet and saves their own copy', async ({
  page,
  browser,
}) => {
  // Owner shares.
  await signIn(page);
  await page.goto('/sandbox?template=dart');
  await page.getByLabel('Snippet name').fill('E2E fork source');
  await page.getByRole('button', { name: 'Share' }).click();
  const href = (await page.getByTestId('share-url').getAttribute('href'))!;

  // Someone else forks.
  const other = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    extraHTTPHeaders: {},
  });
  const forker = await other.newPage();
  await signIn(forker);
  await forker.goto(href);
  await forker.getByRole('link', { name: 'Fork' }).click();
  await expect(forker).toHaveURL(/\/sandbox\?fork=/);
  await expect(forker.getByLabel('Snippet name')).toHaveValue(
    'E2E fork source (fork)'
  );
  await expect(forker.locator('.monaco-editor')).toContainText('Class average');
  await forker.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(forker).toHaveURL(/\/sandbox\?snippet=/);
  await forker.getByRole('button', { name: 'My snippets' }).click();
  await expect(
    forker.getByRole('complementary', { name: 'My snippets' })
  ).toContainText('E2E fork source (fork)');
  await forker.screenshot({ path: `${SHOTS}/12-forked-and-saved.png` });
  await other.close();
});

test('editor intelligence: completion, hover docs and Format come from the analysis server', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/sandbox?template=dart');
  const editor = page.locator('.monaco-editor').first();
  await expect(editor).toContainText('Class average');

  // Completion: a member list after "scores." (inside main()).
  await replaceCode(
    page,
    // Ends at "scores." so the cursor sits right after the dot.
    'void main() {\n  final scores = <int>[1, 2];\n  scores.',
    undefined,
    { format: false }
  );
  const completion = page.waitForResponse((r) =>
    r.url().includes('/api/code/complete')
  );
  await page.keyboard.press('Control+Space');
  expect((await completion).status()).toBe(200);
  const suggest = page.locator('.monaco-editor .suggest-widget');
  await expect(suggest).toBeVisible();
  await expect(suggest).toContainText('length');
  await page.screenshot({ path: `${SHOTS}/21-editor-completion.png` });
  await page.keyboard.press('Escape');

  // Hover: dartdoc for print().
  await replaceCode(page, "void main() {\n  print('hi');\n}\n", 'print');
  const hoverDoc = page.waitForResponse((r) =>
    r.url().includes('/api/code/document')
  );
  await editor.getByText('print', { exact: true }).hover();
  expect((await hoverDoc).status()).toBe(200);
  await expect(page.locator('.monaco-hover').first()).toContainText('print');
  await page.screenshot({ path: `${SHOTS}/22-editor-hover.png` });

  // Format (Shift+Alt+F): the real Dart formatter rewrites one squashed line.
  await replaceCode(page, 'void main(){print(1);print(2);}', undefined, {
    format: false,
  });
  const formatted = page.waitForResponse((r) =>
    r.url().includes('/api/code/format')
  );
  await page.keyboard.press('Shift+Alt+F');
  expect((await formatted).status()).toBe(200);
  await expect(editor).toContainText('void main() {');
  // main, print, print, } and the trailing newline dart format adds
  await expect(page.locator('.monaco-editor .view-line')).toHaveCount(5);
});

test('draft recovery: unsaved edits survive a refresh and can be discarded', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/sandbox');
  await replaceCode(
    page,
    COUNTER.replace(
      "title: const Text('Counter')",
      "title: const Text('My draft')"
    ),
    'My draft'
  );
  await page.waitForTimeout(800); // drafts are written 400 ms after the last edit
  await page.reload();
  await expect(
    page.getByText('We restored your unsaved changes.')
  ).toBeVisible();
  await expect.poll(() => editorText(page)).toContain('My draft');
  await page.screenshot({ path: `${SHOTS}/23-draft-restored.png` });
  await page.getByRole('button', { name: 'Discard them' }).click();
  await expect.poll(() => editorText(page)).not.toContain('My draft');
  await page.reload();
  await expect(page.getByText('We restored your unsaved changes.')).toHaveCount(
    0
  );
});

test('output flood: print in a big loop is capped and the page stays usable', async ({
  page,
}) => {
  await signIn(page);
  await page.goto('/sandbox?template=dart');
  await replaceCode(
    page,
    'void main() {\n  for (var i = 0; i < 100000; i++) {\n    print(i);\n  }\n}\n',
    undefined,
    { format: false }
  );
  await page.getByRole('button', { name: 'Run' }).click();
  await expectConsoleLine(page, 'Output stopped after 5000 lines', 60_000);
  await expect(consoleLog(page)).not.toContainText('99999');
  // Still responsive: the editor takes input and Run works again.
  await page.getByRole('button', { name: 'Clear console' }).click();
  await expect(consoleLog(page)).toContainText('Output from print()');
  await page.screenshot({ path: `${SHOTS}/25-output-flood-capped.png` });
});

test.describe('360 px', () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test('tabs Code · Phone · Console, Run jumps to the phone', async ({
    page,
  }) => {
    await signIn(page);
    await page.goto('/sandbox');
    await expect(page.getByRole('tab', { name: 'Code' })).toBeVisible(); // hydrated, mobile layout
    await expect(page.locator('.monaco-editor').first()).toBeVisible();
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
