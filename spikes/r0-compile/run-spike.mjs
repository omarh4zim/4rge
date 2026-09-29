// R0 spike driver: proves Run, hot reload with state kept, console via postMessage,
// and a compile error without a white screen. Saves screenshots to docs/verification/R0/.
// Needs: compile service on :8080 (see RESULTS.md) and `node spikes/r0-compile/serve.mjs`.
// Usage: node spikes/r0-compile/run-spike.mjs
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', '..', 'docs', 'verification', 'R0');
await mkdir(out, { recursive: true });

// Use an installed Chrome/Edge if Playwright's bundled Chromium isn't downloaded.
async function launch() {
  for (const channel of [undefined, 'chrome', 'msedge']) {
    try { return await chromium.launch(channel ? { channel } : {}); } catch { /* try next */ }
  }
  throw new Error('no Chromium, Chrome or Edge available');
}
const browser = await launch();
console.log(`browser: ${browser.version()}`);
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.on('console', (m) => { if (m.type() === 'error') console.log('[browser]', m.text()); });

const spike = () => page.evaluate(() => window.spike);
const stdout = async () => (await spike()).lines.filter((l) => l.kind === 'stdout').map((l) => l.text);
const waitFor = async (fn, timeout = 120_000) => {
  try {
    return await page.waitForFunction(fn, null, { timeout, polling: 100 });
  } catch (e) {
    console.log('timed out waiting for:', fn);
    console.log(JSON.stringify((await spike()).lines, null, 2));
    await shot('zz-failure.png');
    throw e;
  }
};
const shot = (name) => page.screenshot({ path: join(out, name) });

// The FAB sits 16 px from the bottom-right of the Scaffold and is 56 px wide.
async function tapFab() {
  const box = await page.locator('#frame').boundingBox();
  await page.mouse.click(box.x + box.width - 44, box.y + box.height - 44);
}

async function expectStdout(line) {
  await waitFor(`window.spike.lines.some(l => l.kind === 'stdout' && l.text === ${JSON.stringify(line)})`, 10_000);
}

await page.goto('http://localhost:5100/');
await waitFor('window.spike.frameReady', 30_000);

// 1. Full compile + boot.
let t0 = Date.now();
await page.click('#run');
await waitFor('window.spike.started');
await page.waitForTimeout(1500); // let the first frame paint
console.log(`run → app started in ${Date.now() - t0} ms (compile + frame boot)`);
await shot('01-counter-running.png');

// 2. Tap + three times.
for (let i = 1; i <= 3; i++) {
  await tapFab();
  await expectStdout(`count=${i}`);
}
await page.waitForTimeout(300);
await shot('02-counter-3-before-reload.png');

// 3. Change the AppBar text, hot reload, state must survive.
const code = await page.inputValue('#code');
await page.fill('#code', code.replace("Text('Before reload')", "Text('After reload')"));
t0 = Date.now();
await page.click('#reload');
await waitFor('window.spike.reloaded >= 1', 60_000);
console.log(`hot reload applied in ${Date.now() - t0} ms (compile + apply)`);
await page.waitForTimeout(800);
await shot('03-after-reload-counter-still-3.png');

// 4. One more tap: if state was kept the app prints count=4, not count=1.
await tapFab();
await expectStdout('count=4');
await page.waitForTimeout(300);
await shot('04-console-postmessage.png');

// 5. Syntax error: compile fails, readable message, phone keeps the last good app.
await page.fill('#code', (await page.inputValue('#code')).replace("print('count=$_count');", "print('count=$_count')"));
await page.click('#reload');
await waitFor(`window.spike.lines.some(l => l.kind === 'compile')`, 60_000);
await page.waitForTimeout(500);
await shot('05-syntax-error.png');

// 6. Narrow viewport.
await page.setViewportSize({ width: 375, height: 812 });
await page.waitForTimeout(800);
await shot('06-spike-375px.png');

const s = await spike();
console.log(JSON.stringify({
  stdout: await stdout(),
  compileErrors: s.lines.filter((l) => l.kind === 'compile').map((l) => l.text.slice(0, 200)),
  jsErrors: s.lines.filter((l) => l.kind === 'jserr' || l.kind === 'stderr').map((l) => l.text.slice(0, 200)),
  timings: s.timings,
}, null, 2));

await browser.close();
