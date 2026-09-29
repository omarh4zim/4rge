// R0 spike: latency + memory numbers for ADR-003.
// Starts a fresh container, times start-up, one cold compile, 5 warm compiles,
// 5 hot-reload compiles and 5 analyze calls, while sampling `docker stats`.
// Usage: node spikes/r0-compile/measure.mjs [image]
import { execSync, spawn } from 'node:child_process';

const IMAGE = process.argv[2] ?? '4rge/dart-services:8f0ff6e-3.47.5';
const NAME = 'r0-dart-services';
const API = 'http://localhost:8080/api/v3';
const COUNTER = (label, n) => `import 'package:flutter/material.dart';
void main() => runApp(const MaterialApp(home: Scaffold(body: Center(child: Text('${label} ${n}')))));
`;

const sh = (cmd) => execSync(cmd, { encoding: 'utf8' }).trim();
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function timed(path, body) {
  const t0 = performance.now();
  const res = await fetch(`${API}/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path} failed: ${JSON.stringify(json).slice(0, 300)}`);
  return { ms: Math.round(performance.now() - t0), json };
}

// Memory sampler: parses "1.23GiB / 15.5GiB".
let peakMiB = 0;
const toMiB = (s) => {
  const m = s.match(/([\d.]+)\s*([kKMG]?i?B)/);
  if (!m) return 0;
  return +m[1] * ({ B: 1 / 1048576, KiB: 1 / 1024, kB: 1 / 1024, MiB: 1, MB: 1, GiB: 1024, GB: 1024 }[m[2]] ?? 0);
};
function sampleMemory() {
  const p = spawn('docker', ['stats', NAME, '--format', '{{.MemUsage}}']);
  p.stdout.on('data', (d) => {
    for (const line of d.toString().split(/\r?\n/)) {
      const m = line.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').split('/')[0].trim();
      if (/\d/.test(m)) peakMiB = Math.max(peakMiB, toMiB(m));
    }
  });
  return p;
}

try { sh(`docker rm -f ${NAME}`); } catch { /* not running */ }
const t0 = Date.now();
// The base image's ENTRYPOINT is `flutter`; upstream's Cloud Run deploy overrides it with
// --command=bin/server, so we do the same.
sh(`docker run -d --name ${NAME} -p 8080:8080 --entrypoint bin/server ${IMAGE}`);
const stats = sampleMemory();
let version;
for (;;) {
  try { version = await (await fetch(`${API}/version`)).json(); break; } catch { await sleep(250); }
  if (sh(`docker inspect -f "{{.State.Running}}" ${NAME}`) !== 'true') throw new Error(`container exited: ${sh(`docker logs --tail 20 ${NAME} 2>&1`)}`);
  if (Date.now() - t0 > 300_000) throw new Error('server did not start within 5 min');
}
const startMs = Date.now() - t0;

const cold = await timed('compileNewDDC', { source: COUNTER('cold', 0) });
const warm = [];
for (let i = 1; i <= 5; i++) warm.push((await timed('compileNewDDC', { source: COUNTER('warm', i) })).ms);
let delta = cold.json.deltaDill;
const reload = [];
for (let i = 1; i <= 5; i++) {
  const r = await timed('compileNewDDCReload', { source: COUNTER('cold', i), deltaDill: delta });
  delta = r.json.deltaDill;
  reload.push(r.ms);
}
const analyze = [];
for (let i = 1; i <= 5; i++) analyze.push((await timed('analyze', { source: COUNTER('an', i) })).ms);
await sleep(2000);
stats.kill();

const imageSize = sh(`docker image inspect ${IMAGE} --format "{{.Size}}"`);
console.log(JSON.stringify({
  image: IMAGE,
  imageSizeGB: +(Number(imageSize) / 1e9).toFixed(2),
  version: { dart: version.dartVersion, flutter: version.flutterVersion, engine: version.engineVersion },
  containerStartToReadyMs: startMs,
  compileColdMs: cold.ms,
  compileWarmMs: { runs: warm, median: median(warm) },
  reloadMs: { runs: reload, median: median(reload) },
  analyzeMs: { runs: analyze, median: median(analyze) },
  compiledModuleKB: Math.round(cold.json.result.length / 1024),
  deltaDillKB: Math.round((cold.json.deltaDill ?? '').length / 1024),
  peakMemoryMiB: Math.round(peakMiB),
}, null, 2));
