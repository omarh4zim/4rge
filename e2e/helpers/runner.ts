import { expect, type Page } from '@playwright/test';

export const COMPILE_URL =
  process.env.E2E_COMPILE_SERVICE_URL ?? 'http://localhost:8085';

/** Fails loudly if the local compile service isn't up (it's Docker, started by hand). */
export async function requireCompileService() {
  const res = await fetch(`${COMPILE_URL}/healthz`).catch(() => null);
  if (!res?.ok) {
    throw new Error(
      `Compile service not reachable at ${COMPILE_URL}. Start it with: docker compose -f services/compile/docker-compose.yml up -d`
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
 * Replaces the editor's whole text. insertText sends one input event, which Monaco
 * applies like a paste (typing key by key would trigger auto-closing brackets).
 * Then checks the editor really holds the new text.
 */
export async function replaceCode(page: Page, code: string, marker?: string) {
  const editor = page.locator('.monaco-editor').first();
  await editor.click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.insertText(code);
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
