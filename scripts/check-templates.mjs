#!/usr/bin/env node
// Compiles every sandbox template with the real compile service (no errors from analyze,
// compileNewDDC succeeds). Run after a pin upgrade or a template edit:
//   COMPILE_SERVICE_TOKEN=... node scripts/check-templates.mjs [baseUrl]
import { readFileSync } from 'node:fs';

const base = (
  process.argv[2] ??
  process.env.COMPILE_SERVICE_URL ??
  'http://localhost:8085'
).replace(/\/$/, '');
const token = process.env.COMPILE_SERVICE_TOKEN ?? 'local-dev-compile-token';

// Pull the template strings out of lib/code/templates.ts without a TS toolchain:
// each is a `const NAME = \`...\`;` block.
const src = readFileSync(
  new URL('../lib/code/templates.ts', import.meta.url),
  'utf8'
);
const blocks = [...src.matchAll(/^const (\w+) = `([\s\S]*?)`;$/gm)].map(
  ([, name, body]) => ({
    name,
    // Undo the TS template-literal escapes used in the file.
    code: body.replace(/\\`/g, '`').replace(/\\\$\{/g, '${'),
  })
);

const post = async (ep, body) => {
  const r = await fetch(`${base}/api/v3/${ep}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-compile-token': token },
    body: JSON.stringify(body),
  });
  return { status: r.status, body: r.ok ? await r.json() : await r.text() };
};

let failed = 0;
for (const { name, code } of blocks) {
  const a = await post('analyze', { source: code });
  const errors =
    a.status === 200
      ? a.body.issues.filter((i) => i.kind === 'error')
      : [{ message: a.body }];
  const warnings =
    a.status === 200
      ? a.body.issues.filter((i) => i.kind !== 'error').length
      : 0;
  const c = await post('compileNewDDC', { source: code });
  const ok = errors.length === 0 && c.status === 200;
  if (!ok) failed++;
  console.log(
    `${ok ? 'PASS' : 'FAIL'}  ${name}  (analyze errors: ${errors.length}, other issues: ${warnings}, compile: ${c.status})`
  );
  for (const e of errors) console.log(`      ${e.message}`);
  if (c.status !== 200) console.log(`      ${String(c.body).slice(0, 300)}`);
}
console.log(
  failed
    ? `\n${failed} template(s) failed`
    : `\nall ${blocks.length} templates compile`
);
process.exit(failed ? 1 : 0);
