import { expect, type Page } from '@playwright/test';

export const COMPILE_URL =
  process.env.E2E_COMPILE_SERVICE_URL ?? 'https://stable.api.dartpad.dev';

/** Fails loudly if the DartPad backend can't be reached (it's on the internet). */
export async function requireCompileService() {
  const res = await fetch(`${COMPILE_URL}/api/v3/version`).catch(() => null);
  if (!res?.ok) {
    throw new Error(
      `DartPad backend not reachable at ${COMPILE_URL}. Check the internet connection.`
    );
  }
}

export const runStatus = (page: Page) => page.getByTestId('run-status');
export const consoleLog = (page: Page) => page.getByTestId('console');

export async function expectStatus(
  page: Page,
  status: string,
  timeout = 60_000
) {
  const ok = await expect
    .poll(
      async () => {
        const s = await runStatus(page).getAttribute('data-status');
        // An unexpected error won't recover: stop waiting and report the console.
        return s === 'error' && status !== 'error' ? 'error' : s;
      },
      { timeout }
    )
    .toBe(status)
    .then(() => true)
    .catch(() => false);
  if (!ok) {
    if (process.env.E2E_DEBUG)
      await page.screenshot({ path: 'test-results/debug-status.png' });
    const text = await consoleLog(page)
      .innerText()
      .catch(() => '(no console)');
    throw new Error(`run status never became "${status}". Console:\n${text}`);
  }
}

/**
 * Replaces the editor's whole text. insertText sends one input event; Monaco
 * treats it like typing, so new lines get auto-indented into a staircase. We
 * then run Format (Shift+Alt+F → /api/code/format, the real Dart formatter),
 * which also exercises Format end to end. Code with a syntax error can't be
 * formatted; it just stays as typed (whitespace doesn't matter to Dart).
 */
export async function replaceCode(
  page: Page,
  code: string,
  marker?: string,
  { format = true }: { format?: boolean } = {}
) {
  const editor = page.locator('.monaco-editor').first();
  await editor.click();
  // Set the model directly when Monaco's global is there: typing makes Monaco
  // auto-close brackets and quotes, which corrupts multi-line programs.
  const set = await page.evaluate((text) => {
    const monaco = (
      window as unknown as {
        monaco?: {
          editor: { getEditors(): { setValue(v: string): void }[] };
        };
      }
    ).monaco;
    const ed = monaco?.editor.getEditors()[0];
    if (!ed) return false;
    ed.setValue(text);
    return true;
  }, code);
  if (!set) {
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.insertText(code);
  }
  if (marker) await expect(editor).toContainText(marker);
  if (!format) return;
  const formatted = page.waitForResponse(
    (r) => r.url().includes('/api/code/format'),
    { timeout: 15_000 }
  );
  await page.keyboard.press('Shift+Alt+F');
  await formatted;
  if (marker) await expect(editor).toContainText(marker);
}

/** Taps the Counter template's floating action button inside the scaled phone. */
export async function tapFab(page: Page, logicalWidth = 390) {
  const box = await page.getByTestId('run-frame').boundingBox();
  if (!box) throw new Error('run frame not visible');
  const scale = box.width / logicalWidth;
  await page.mouse.click(
    box.x + box.width - 44 * scale,
    box.y + box.height - 44 * scale
  );
}

export async function expectConsoleLine(
  page: Page,
  text: string,
  timeout = 15_000
) {
  await expect(consoleLog(page)).toContainText(text, { timeout });
}

/**
 * Milliseconds from `action` until the run status is 'running' again after
 * having left it (or, with `via`, after passing through that status). Measured
 * in the page with a MutationObserver: expect.poll's back-off would quantize it.
 */
export async function timeUntilRunning(
  page: Page,
  action: () => Promise<void>,
  via?: string
): Promise<number> {
  await page.evaluate((viaStatus) => {
    const el = document.querySelector('[data-testid="run-status"]')!;
    (window as unknown as { __timing: Promise<number> }).__timing = new Promise(
      (resolve) => {
        const t0 = performance.now();
        let armed = false;
        const mo = new MutationObserver(() => {
          const st = el.getAttribute('data-status');
          if (viaStatus ? st === viaStatus : st !== 'running') armed = true;
          if (armed && st === 'running') {
            mo.disconnect();
            resolve(performance.now() - t0);
          }
        });
        mo.observe(el, { attributes: true, attributeFilter: ['data-status'] });
      }
    );
  }, via ?? null);
  await action();
  return Math.round(
    await page.evaluate(
      () => (window as unknown as { __timing: Promise<number> }).__timing
    )
  );
}

/** The editor's whole text (Monaco only renders the visible lines into the DOM). */
export async function editorText(page: Page): Promise<string> {
  return page.evaluate(
    () =>
      (
        window as unknown as {
          monaco?: { editor: { getModels(): { getValue(): string }[] } };
        }
      ).monaco?.editor
        .getModels()
        .map((m) => m.getValue())
        .join('\n') ?? ''
  );
}
