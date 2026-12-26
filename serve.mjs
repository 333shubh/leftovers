// Tiny static server, no dependencies. `npm start`, then open the printed links.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './_worker.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const port = Number(process.env.PORT) || 5180;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
const routes = { '/': '/index.html', '/system': '/system.html' };

// The cupboard for sent houses. Here it only lasts until you stop the server; online it's Cloudflare KV.
const shelf = new Map(), env = { HOUSES: { get: async k => shelf.get(k) ?? null, put: async (k, v) => void shelf.set(k, v) } };

createServer(async (req, res) => {
  try {
    if (/^\/house(\/|$)/.test(req.url)) {
      const b = []; for await (const c of req) b.push(c); const r = await worker.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: { origin: req.headers.origin ?? '' }, body: b.length ? Buffer.concat(b) : undefined }), env);
      res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = normalize(join(root, routes[path] ?? path));
    if (!file.startsWith(root.endsWith(sep) ? root : root + sep) || !types[extname(file)]) throw 0;
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[extname(file)] + (/text|json/.test(types[extname(file)]) ? '; charset=utf-8' : ''), 'cache-control': 'no-cache' });
    res.end(body);
  } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('Nothing in this room.'); }
}).listen(port, '127.0.0.1', () => {
  console.log(`Leftovers      http://localhost:${port}/`);
  console.log(`Design system  http://localhost:${port}/system`);
});
