// Renders the rooms to rooms/*.webp using this computer's graphics card.
//   npm run bake                          all eight, full quality
//   npm run bake -- bed mood=nowK,litK view=-390,-10,180,240 w=760   the spare room with blank covers in it
//   npm run bake -- living w=1100 spp=40  a quick draft of one
import { createServer } from 'node:http'; import { readFile, writeFile } from 'node:fs/promises'; import { spawn } from 'node:child_process'; import { join, normalize, extname, basename } from 'node:path'; import { tmpdir } from 'node:os'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)), args = process.argv.slice(2), o = Object.fromEntries(args.filter(a => a.includes('=')).map(a => a.split('='))), named = args.filter(a => !a.includes('=')), rooms = named.length ? named : ['living', 'kitchen', 'hall', 'bed', 'bath', 'kids', 'left', 'right'], out = o.out || join(root, 'rooms');
const type = { '.html': 'text/html', '.js': 'text/javascript' }; let done; const wait = new Promise(r => done = r);
const srv = createServer(async (q, r) => { const u = new URL(q.url, 'http://x'); try { if (q.method === 'POST') { const b = []; for await (const c of q) b.push(c); r.end(); if (u.pathname === '/done') return done(Buffer.concat(b).toString()); const n = basename(u.searchParams.get('name')); await writeFile(join(out, n), Buffer.concat(b)); console.log(n); return; } const f = normalize(join(root, u.pathname)); if (!f.startsWith(normalize(root))) throw 0; r.setHeader('content-type', type[extname(f)] || 'application/octet-stream'); r.end(await readFile(f)); } catch { r.statusCode = 404; r.end(); } });
await new Promise(r => srv.listen(5181, '127.0.0.1', r)); const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
// The profile is kept between runs so the shader only has to be compiled once.
const p = spawn(chrome, ['--headless=new', '--force_high_performance_gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--no-first-run', `--user-data-dir=${join(tmpdir(), 'leftovers-bake')}`, '--window-size=1600,900', `http://127.0.0.1:5181/render/index.html?room=${rooms}&mood=${o.mood || 'now,lit'}&w=${o.w || 2400}${o.view ? `&view=${o.view}` : ""}&spp=${o.spp || 500}&save=1&tell=1`]);
console.log(await wait); p.kill(); srv.close(); process.exit();
