// R0 negative check: the run frame must ignore any parent that isn't the app origin.
// Loads the same host page from http://127.0.0.1:5100, a different origin from
// http://localhost:5100, the only origin frame.js trusts. Expected:
//  - the frame's `ready` never reaches this parent (frame posts only to the app origin);
//  - an `execute` sent anyway is dropped (frame checks e.origin), so no app starts.
// Usage: node spikes/r0-compile/negative-origin.mjs  (serve.mjs + compile service running)
import { chromium } from 'playwright';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'docs', 'verification', 'R0');
let browser;
for (const channel of [undefined, 'chrome', 'msedge']) {
  try { browser = await chromium.launch(channel ? { channel } : {}); break; } catch { /* next */ }
}
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await page.goto('http://127.0.0.1:5100/');
await page.waitForTimeout(5000);
const readyReceived = await page.evaluate(() => window.spike.frameReady);

// Compile real code and push it at the frame directly, bypassing the page's ready handshake.
const sent = await page.evaluate(async () => {
  const res = await fetch('http://localhost:8080/api/v3/compileNewDDC', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source: document.getElementById('code').value }),
  });
  const { result } = await res.json();
  document.getElementById('frame').contentWindow.postMessage({ command: 'execute', js: result }, '*');
  document.getElementById('status').textContent = 'foreign origin: execute sent, frame should ignore it';
  return result.length;
});
await page.waitForTimeout(15000);
const s = await page.evaluate(() => window.spike);
await page.screenshot({ path: join(out, '07-foreign-origin-ignored.png') });
await browser.close();

const verdict = !readyReceived && !s.started && s.lines.filter((l) => l.kind !== 'meta').length === 0;
console.log(JSON.stringify({ parentOrigin: 'http://127.0.0.1:5100', readyReceived, executeBytesSent: sent, appStarted: s.started, frameMessages: s.lines, verdict: verdict ? 'PASS (frame ignored foreign parent)' : 'FAIL' }, null, 2));
process.exit(verdict ? 0 : 1);
