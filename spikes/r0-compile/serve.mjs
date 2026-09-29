// R0 spike: two static servers on two ports = two origins.
//   http://localhost:5100  -> parent/  (stands in for the app origin)
//   http://localhost:5200  -> frame/   (stands in for the run-frame origin)
// Usage: node spikes/r0-compile/serve.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
};

function serve(root, port) {
  createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const rel = normalize(decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
    if (rel.includes('..')) return res.writeHead(403).end();
    try {
      const body = await readFile(join(root, rel));
      // The frame runs with an opaque origin ('null'), so even its own asset fetches are
      // cross-origin. Frame assets are public static files, so allow any origin.
      res.writeHead(200, {
        'Content-Type': TYPES[extname(rel)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  }).listen(port, () => console.log(`serving ${root} on http://localhost:${port}`));
}

serve(join(here, 'parent'), 5100);
serve(join(here, 'frame'), 5200);
