#!/usr/bin/env node
// Local static server for the built run frame (doc 09: "local static server on another port").
// Serves .vercel/output/static with the same headers Vercel applies from .vercel/output/config.json.
//   node run-frame/serve.mjs [port=5200]
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '.vercel', 'output');
if (!existsSync(join(out, 'config.json'))) {
  console.error('run frame not built: run `pnpm frame:build` first');
  process.exit(1);
}
const { routes } = JSON.parse(readFileSync(join(out, 'config.json'), 'utf8'));
const staticDir = join(out, 'static');
const port = Number(process.argv[2] ?? process.env.PORT ?? 5200);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.otf': 'font/otf',
  '.ttf': 'font/ttf',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  for (const r of routes) {
    if (!new RegExp(`^${r.src}$`).test(path)) continue;
    for (const [k, v] of Object.entries(r.headers ?? {})) res.setHeader(k, v);
    if (r.status) {
      res.statusCode = r.status;
      return res.end();
    }
    if (!r.continue) break;
  }
  const file = normalize(join(staticDir, path));
  if (
    !file.startsWith(staticDir) ||
    !existsSync(file) ||
    !statSync(file).isFile()
  ) {
    res.statusCode = 404;
    return res.end('not found');
  }
  res.setHeader(
    'Content-Type',
    TYPES[extname(file)] ?? 'application/octet-stream'
  );
  createReadStream(file).pipe(res);
}).listen(port, () =>
  console.log(`run frame on http://localhost:${port}/frame.html`)
);
