// R0 spike helper for slow/flaky networks: a caching mirror of storage.googleapis.com.
// Flutter honours FLUTTER_STORAGE_BASE_URL for the Dart SDK and `flutter precache`, but its
// own downloader gives up after a few retries. This mirror downloads each file once with
// curl (resume + unlimited retries), keeps it in .cache/, and serves it to the Docker build.
// Usage: node spikes/r0-compile/storage-mirror.mjs   (then build with
//        --build-arg FLUTTER_STORAGE_BASE_URL=http://host.docker.internal:5300)
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { mkdir, rename, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const UPSTREAM = 'https://storage.googleapis.com';
const CACHE = join(dirname(fileURLToPath(import.meta.url)), '.cache');
const inflight = new Map();

const exists = (p) => stat(p).then(() => true, () => false);

function curlOnce(url, part) {
  return new Promise((resolve) => {
    const p = spawn('curl', ['-sS', '-L', '-f', '-C', '-', '--retry', '20', '--retry-all-errors', '--retry-delay', '3', '-o', part, url]);
    p.stderr.on('data', (d) => process.stdout.write(`  curl: ${d}`));
    p.on('close', resolve);
  });
}

async function fetchToCache(path) {
  const file = join(CACHE, path);
  if (await exists(file)) return file;
  await mkdir(dirname(file), { recursive: true });
  const part = `${file}.part`;
  for (let attempt = 1; ; attempt++) {
    const code = await curlOnce(UPSTREAM + path, part);
    if (code === 0) break;
    if (code === 22) throw new Error(`upstream 4xx for ${path}`); // -f: real 404, don't loop forever
    console.log(`retry ${attempt} for ${path} (curl exit ${code})`);
    await new Promise((r) => setTimeout(r, 2000));
  }
  await rename(part, file);
  return file;
}

createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path.includes('..')) return res.writeHead(400).end();
  console.log(`${req.method} ${path}`);
  try {
    if (!inflight.has(path)) inflight.set(path, fetchToCache(path).finally(() => inflight.delete(path)));
    const file = await inflight.get(path);
    const { size } = await stat(file);
    res.writeHead(200, { 'Content-Length': size, 'Content-Type': 'application/octet-stream' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
    console.log(`  served ${path} (${(size / 1e6).toFixed(1)} MB)`);
  } catch (e) {
    console.log(`  404 ${path}: ${e.message}`);
    res.writeHead(404).end();
  }
}).listen(5300, () => console.log(`mirror of ${UPSTREAM} on http://localhost:5300, cache ${CACHE}`));
