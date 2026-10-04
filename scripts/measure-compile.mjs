#!/usr/bin/env node
// Compile / hot-reload / analyze latency against the compile service directly (the
// same thing R0's spike measured, so numbers compare with ADR-003's 726 / 655 / 46 ms).
//   COMPILE_SERVICE_TOKEN=... node scripts/measure-compile.mjs [baseUrl] [runs=10]
// Each run changes a string literal so nothing is cached (the service itself has no cache).
const base = (
  process.argv[2] ??
  process.env.COMPILE_SERVICE_URL ??
  'http://localhost:8085'
).replace(/\/$/, '');
const runs = Number(process.argv[3] ?? 10);
const token = process.env.COMPILE_SERVICE_TOKEN ?? 'local-dev-compile-token';

const counter = (label) => `import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: P()));
class P extends StatefulWidget { const P({super.key}); @override State<P> createState() => _S(); }
class _S extends State<P> { int c = 0;
  @override Widget build(BuildContext context) => Scaffold(appBar: AppBar(title: const Text('${label}')),
    body: Center(child: Text('$c')),
    floatingActionButton: FloatingActionButton(onPressed: () => setState(() => c++), child: const Icon(Icons.add))); }`;

async function post(ep, body) {
  const t0 = performance.now();
  const r = await fetch(`${base}/api/v3/${ep}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-compile-token': token },
    body: JSON.stringify(body),
  });
  const json = r.ok ? await r.json() : null;
  if (!r.ok) throw new Error(`${ep}: HTTP ${r.status} ${await r.text()}`);
  return { ms: performance.now() - t0, json };
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2
    ? s[(s.length - 1) / 2]
    : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const p95 = (xs) =>
  [...xs].sort((a, b) => a - b)[
    Math.min(xs.length - 1, Math.ceil(xs.length * 0.95) - 1)
  ];

const compile = [];
const reload = [];
const analyze = [];
await post('compileNewDDC', { source: counter('warm-up') }); // first compile is cold
for (let i = 0; i < runs; i++) {
  const full = await post('compileNewDDC', {
    source: counter(`run ${i} ${Date.now()}`),
  });
  compile.push(full.ms);
  const re = await post('compileNewDDCReload', {
    source: counter(`reload ${i} ${Date.now()}`),
    deltaDill: full.json.deltaDill,
  });
  reload.push(re.ms);
  analyze.push((await post('analyze', { source: counter(`analyze ${i}`) })).ms);
}

const row = (name, xs, r0) =>
  console.log(
    `${name.padEnd(22)} median ${median(xs).toFixed(0).padStart(5)} ms   p95 ${p95(xs).toFixed(0).padStart(5)} ms   (R0 median ${r0} ms)`
  );
console.log(`${base}, ${runs} runs each`);
row('full compile', compile, 726);
row('hot-reload compile', reload, 655);
row('analyze', analyze, 46);
