#!/usr/bin/env node
// Asserts a running compile service is the pinned build and only exposes what ADR-003 allows.
//   node scripts/check-compile-health.mjs [baseUrl]   (default $COMPILE_SERVICE_URL or http://localhost:8085)
// Needs COMPILE_SERVICE_TOKEN in env for the "allowed with token" checks.
import { readFileSync } from 'node:fs';

const pin = JSON.parse(
  readFileSync(new URL('../services/compile/pin.json', import.meta.url), 'utf8')
);
const base = (
  process.argv[2] ??
  process.env.COMPILE_SERVICE_URL ??
  'http://localhost:8085'
).replace(/\/$/, '');
const token = process.env.COMPILE_SERVICE_TOKEN ?? '';

let failed = 0;
function check(name, ok, detail = '') {
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`
  );
  if (!ok) failed++;
}

async function post(path, body, withToken) {
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(withToken ? { 'x-compile-token': token } : {}),
    },
    body: JSON.stringify(body),
  });
}

const health = await fetch(`${base}/healthz`);
check('/healthz is 200', health.ok, String(health.status));
const v = health.ok ? await health.json() : {};
check(
  'flutterVersion matches pin',
  v.flutterVersion === pin.flutterVersion,
  v.flutterVersion
);
check(
  'dartVersion matches pin',
  v.dartVersion === pin.dartVersion,
  v.dartVersion
);
check(
  'engineVersion matches pin',
  v.engineVersion === pin.engineVersion,
  v.engineVersion
);
check(
  'serverRevision matches dart-pad commit',
  v.serverRevision === pin.dartpadCommit,
  v.serverRevision
);

const art = await fetch(`${base}/artifacts/dart_sdk_new.js`, {
  method: 'HEAD',
});
check('/artifacts public', art.ok, String(art.status));
check(
  '/artifacts immutable',
  (art.headers.get('cache-control') ?? '').includes('immutable'),
  art.headers.get('cache-control') ?? ''
);
check(
  '/artifacts CORS *',
  art.headers.get('access-control-allow-origin') === '*'
);

const src = { source: 'void main() { print(1); }' };
for (const p of [
  '/api/v3/analyze',
  '/api/v3/compileNewDDC',
  '/api/v3/version',
]) {
  const r = await post(p, src, false);
  check(`${p} without token → 404`, r.status === 404, String(r.status));
}
const wrong = await fetch(`${base}/api/v3/analyze`, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-compile-token': 'wrong-token-wrong-token',
  },
  body: JSON.stringify(src),
});
check(
  '/api/v3/analyze with wrong token → 404',
  wrong.status === 404,
  String(wrong.status)
);
for (const p of [
  '/ws',
  '/api/v3/compileDDC',
  '/api/v3/fixes',
  '/api/v3/generateCode',
  '/api/v3/suggestFix',
  '/api/v3/updateCode',
]) {
  const r = await post(p, src, true);
  check(`${p} → 404 even with token`, r.status === 404, String(r.status));
}

if (token) {
  // Student code can make the compiler read local files (error messages echo them).
  // The compiler runs as an unprivileged user with a scrubbed environment, so the
  // token and other process environments must never come back.
  const probes = [
    "import 'file:///proc/self/environ'; void main() {}",
    "import 'file:///proc/1/environ'; void main() {}",
    "import 'fi' 'le:///proc/1/environ'; void main() {}",
    "part '/proc/self/environ'; void main() {}",
  ];
  for (const source of probes) {
    for (const ep of ['/api/v3/compileNewDDC', '/api/v3/analyze']) {
      const text = await (await post(ep, { source }, true)).text();
      const leaked =
        text.includes(token) ||
        /COMPILE_SERVICE_TOKEN|GEMINI|SECRET/.test(text);
      check(
        `${ep} file-read probe leaks no secrets: ${source.slice(0, 40)}`,
        !leaked
      );
    }
  }

  const a = await post('/api/v3/analyze', src, true);
  check('/api/v3/analyze with token → 200', a.ok, String(a.status));
  check(
    'no CORS header on API responses',
    a.headers.get('access-control-allow-origin') === null
  );
  const c = await post('/api/v3/compileNewDDC', src, true);
  check('/api/v3/compileNewDDC with token → 200', c.ok, String(c.status));
} else {
  console.log('SKIP  token checks (COMPILE_SERVICE_TOKEN not set)');
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
