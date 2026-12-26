// What someone leaves behind for someone else. One thing in every room.
// It's bundled up here, locked in house.js, and only the link can open it.
import { Ink } from './ink.js';
import { COLOR } from './tokens.js';
import { ROOMS } from './rooms.js';
import { tidyHat, drawHat } from './props.js';
import { tidyKeep, coverOf } from './covers.js';
import { tidyDress, dressed } from './deco.js';
import { Room, paintRoom, loadPlain } from './scene.js';
export { dressed };

export const LIMIT = { name: 24, note: 140, secret: 70, letter: 500 };
export const blank = () => ({ to: '', from: '', note: '', secret: '', letter: '', keep: [null, null, null], mirror: [], hat: null, photos: [null, null, null], voice: null, dress: null });
export const ITEMS = { living: ['photos', 'hat'], kitchen: ['note'], hall: ['voice', 'letter'], bed: ['keep'], bath: ['mirror'], kids: ['secret'] };
export const ALL = Object.values(ITEMS).flat(), roomOf = k => Object.keys(ITEMS).find(r => ITEMS[r].includes(k));
export const has = (g, k) => { const v = g?.[k]; return Array.isArray(v) ? v.some(Boolean) : !!v; };
export const count = g => ALL.filter(k => has(g, k)).length;
// Two people's things in one house: whatever the second one left goes on top. who remembers whose is whose.
export function layer(under, top) { const g = { ...blank(), to: top.to, from: top.from, who: {} }; for (const k of ALL) { const s = has(top, k) ? top : under; g[k] = s[k]; if (has(s, k)) g.who[k] = s.who?.[k] ?? s.from; } g.dress = top.dress || under.dress; return g; }

// Only ever trust the shape we expect: links can come from anyone.
const text = (v, n) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, n) : '';
export function tidy(o = {}) {
  const g = blank(); g.to = text(o.to, LIMIT.name).trim(); g.from = text(o.from, LIMIT.name).trim(); for (const k of ['note', 'secret', 'letter']) g[k] = text(o[k], LIMIT[k]).trim();
  g.keep = [0, 1, 2].map(i => tidyKeep(o.keep?.[i], i)); g.hat = tidyHat(o.hat); let n = 0;
  g.mirror = (Array.isArray(o.mirror) ? o.mirror : []).slice(0, 60).map(s => (Array.isArray(s) ? s : []).slice(0, 400).map(v => Math.min(100, Math.max(0, Math.round(+v) || 0)))).filter(s => s.length > 1 && (n += s.length) < 1600);
  g.photos = [0, 1, 2].map(i => /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]{20,40000}$/.test(o.photos?.[i] || '') ? o.photos[i] : null);
  g.voice = /^data:audio\/(webm|ogg|mp4);base64,[A-Za-z0-9+/=]{40,80000}$/.test(o.voice || '') ? o.voice : null;
  g.dress = tidyDress(o.dress);
  if (o.who && typeof o.who === 'object') { g.who = {}; for (const k of ALL) if (typeof o.who[k] === 'string') g.who[k] = text(o.who[k], LIMIT.name).trim(); } return g;
}

// ---------- into a link and back ----------
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
const b64 = b => { let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s); }, un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export const bytesOf = u => un64(u.split(',')[1]);
const soundType = b => b[0] === 0x4f && b[1] === 0x67 ? 'ogg' : b[4] === 0x66 && b[5] === 0x74 ? 'mp4' : 'webm';
// Words first, then three photos and a voice, then the same again for whoever was here before.
export async function bundle(g, under) {
  const bare = ({ photos, voice, ...rest }) => Object.fromEntries(Object.entries(rest).filter(([k, v]) => k === 'who' || (Array.isArray(v) ? v.some(Boolean) : v))), media = g => [...g.photos, g.voice], head = await pipe(new TextEncoder().encode(JSON.stringify({ ...bare(g), under: under ? bare(under) : undefined })), new CompressionStream('deflate-raw')), out = [];
  for (const p of [head, ...[g, ...(under ? [under] : [])].flatMap(media).map(p => p ? bytesOf(p) : new Uint8Array())]) { out.push(p.length >> 8, p.length & 255); for (const c of p) out.push(c); } return Uint8Array.from(out);
}
export const pack = async (g, under) => b64(await bundle(g, under)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unpack = async code => { if (code.length > 260000) throw Error('too long'); return unbundle(un64(code.replace(/-/g, '+').replace(/_/g, '/'))); };
export async function unbundle(b) {
  const parts = []; for (let i = 0; i + 1 < b.length && parts.length < 9;) { const n = b[i] << 8 | b[i + 1]; if (i + 2 + n > b.length) throw Error('cut short'); parts.push(b.slice(i + 2, i + 2 + n)); i += 2 + n; }
  if (parts.length < 5) throw Error('cut short'); const o = JSON.parse(new TextDecoder().decode((await pipe(parts[0], new DecompressionStream('deflate-raw'))).slice(0, 60000)));
  const open = (o, i) => tidy({ ...o, photos: parts.slice(i, i + 3).map(p => p.length ? `data:image/${p[0] === 0xff ? 'jpeg' : 'webp'};base64,${b64(p)}` : null), voice: parts[i + 3]?.length ? `data:audio/${soundType(parts[i + 3])};base64,${b64(parts[i + 3])}` : null });
  return { top: open(o, 1), under: o.under && typeof o.under === 'object' && parts.length > 5 ? open(o.under, 5) : null };
}
// Small enough to send, sharp enough to look closely at.
export async function shrink(file) {
  const W = 256, H = 320, img = await createImageBitmap(file), c = document.createElement('canvas'); c.width = W; c.height = H; const k = Math.max(W / img.width, H / img.height), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) * .4, img.width * k, img.height * k);
  let type = 'image/webp'; if (!c.toDataURL(type).startsWith('data:image/webp')) type = 'image/jpeg'; for (let q = .82; ; q -= .08) { const u = c.toDataURL(type, q); if (u.length < 26000 || q < .12) return u; }
}

// ---------- in the rooms ----------
// Where each thing sits, measured like the people are: from the middle of the room and up from the floor.
const FRAMES = [[96.7, 184.2, 36.6, 45], [252.8, 135.3, 40.4, 46.5], [141.7, 169.2, 25, 30]];
export const PLACE = { photos: [96, 230, 72, 62], hat: [-142, 127, 46, 30], note: [97, 122, 50, 56], letter: [48, 24, 58, 22], voice: [130, 112, 46, 28], keep: [-323, 212, 98, 206], mirror: [-67, 183, 44, 57], secret: [-292, 246, 200, 44] };
export const spotOf = k => { const [x, y, w, h] = PLACE[k], { cx, floor } = ROOMS[roomOf(k)]; return { x: cx + x, y: floor - y, w, h }; };
// Pictures from elsewhere are asked for politely, so a saved picture of the house can include them.
const pics = {}, photo = u => { if (!u) return null; const i = pics[u] ??= Object.assign(new Image(), { referrerPolicy: 'no-referrer', ...(u[0] === 'h' && { crossOrigin: 'anonymous' }), src: u }); return i.complete && i.naturalWidth ? i : null; };
export function lines(g, s, w) { const out = []; for (const para of s.split('\n')) { let l = ''; for (let word of para.split(/\s+/)) { while (g.measureText(word).width > w) { let n = word.length; while (n > 1 && g.measureText(word.slice(0, n)).width > w) n--; if (l) { out.push(l); l = ''; } out.push(word.slice(0, n)); word = word.slice(n); } const t = l ? l + ' ' + word : word; if (g.measureText(t).width > w && l) { out.push(l); l = word; } else l = t; } out.push(l); } return out; }
function fit(g, s, x, y, w, h, big, small, font, weight = 500, mid = false) { let z = big, L; for (; ; z -= .4) { g.font = `${weight} ${z}px ${font}`; L = lines(g, s, w); if (L.length * z * 1.22 <= h || z <= small) break; } const y0 = y + (mid ? (h - L.length * z * 1.22) / 2 : 0) + z * .92; L.forEach((l, i) => { if ((i + 1) * z * 1.22 <= h + z) g.fillText(l, x, y0 + i * z * 1.22); }); return z; }
export function mirrorArt(g, strokes, x, y, w, h) { g.lineCap = g.lineJoin = 'round'; for (const s of strokes) { g.beginPath(); for (let i = 0; i + 1 < s.length; i += 2) { const a = x + s[i] / 100 * w, b = y + s[i + 1] / 100 * h; i ? g.lineTo(a, b) : g.moveTo(a, b); } if (s.length === 2) g.lineTo(x + s[0] / 100 * w + .01, y + s[1] / 100 * h); g.stroke(); } }

const FONT = '"Familjen Grotesk", "Segoe UI", sans-serif';
// ---------- the listening corner ----------
// The room was rendered a second time with a blank poster, a blank book and a blank sleeve in it.
// Real covers get printed on the blanks, so they catch the same lamplight as everything else.
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) }), CLOTH = ['#2f4a3a', '#6f2a20', '#b98532'], SIZE = [[300, 432], [300, 436], [400, 400]];
let corner; const made = { sig: '' };
const loadCorner = () => corner ??= (() => { const c = {}; c.wait = Promise.all([fetch('/rooms/bedK.json').then(r => r.json()), ...['now', 'lit'].map(m => { const i = c[m] = new Image(); i.src = `/rooms/bed-${m}K.webp`; return i.decode(); })]).then(([j]) => Object.assign(c, j, { ok: true })).catch(() => corner = null); return c; })();
function front(e, i, h = SIZE[i][1]) { // the cover itself, or a plain cloth one with the title on
  const w = SIZE[i][0], c = canvas(w, h), g = c.getContext('2d'), im = photo(coverOf(e, i)); g.fillStyle = CLOTH[i]; g.fillRect(0, 0, w, h); if (im) { const fx = w / im.naturalWidth, fy = h / im.naturalHeight, r = Math.max(fx, fy), a = w / r, b = h / r; g.imageSmoothingQuality = 'high'; g.drawImage(im, (im.naturalWidth - a) / 2, (im.naturalHeight - b) / 2, a, b, 0, 0, w, h); } else { g.fillStyle = '#f6e7c4'; fit(g, e.t, 26, 34, w - 52, h - 68, 54, 24, FONT, 700); } return c;
}
// Lay a flat picture onto four corners, a small triangle at a time.
function onto(g, im, q, n = 10) {
  const at = (u, v) => [0, 1].map(k => (q[0][k] * (1 - u) + q[1][k] * u) * (1 - v) + (q[3][k] * (1 - u) + q[2][k] * u) * v), W = im.width, H = im.height, tri = (a, b, c, A, B, C) => { const [x0, y0] = a, d = (b[0] - x0) * (c[1] - y0) - (c[0] - x0) * (b[1] - y0), f = k => [((B[k] - A[k]) * (c[1] - y0) - (C[k] - A[k]) * (b[1] - y0)) / d, ((C[k] - A[k]) * (b[0] - x0) - (B[k] - A[k]) * (c[0] - x0)) / d], [ax, cx] = f(0), [bx, dx] = f(1), mx = (A[0] + B[0] + C[0]) / 3, my = (A[1] + B[1] + C[1]) / 3, out = p => { const x = p[0] - mx, y = p[1] - my, l = Math.hypot(x, y) || 1; return [p[0] + x / l * .7, p[1] + y / l * .7]; }; g.save(); g.beginPath(); for (const p of [A, B, C]) g.lineTo(...out(p)); g.clip(); g.transform(ax, bx, cx, dx, A[0] - ax * x0 - cx * y0, A[1] - bx * x0 - dx * y0); g.drawImage(im, 0, 0); g.restore(); };
  const c = canvas(g.canvas.width, g.canvas.height), o = g; g = c.getContext('2d'); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [u, v, U, V] = [i / n, j / n, (i + 1) / n, (j + 1) / n], P = [[u, v], [U, v], [U, V], [u, V]].map(([a, b]) => [a * W, b * H]), Q = [[u, v], [U, v], [U, V], [u, V]].map(p => at(...p)); tri(P[0], P[1], P[2], Q[0], Q[1], Q[2]); tri(P[0], P[2], P[3], Q[0], Q[2], Q[3]); } o.drawImage(c, 0, 0);
}
function corners(keep, era) { // printed once, then kept
  const C = loadCorner(); if (!C.ok) return null; const dye = Room.dye.bed, sig = JSON.stringify([keep, dye]) + keep.map((e, i) => +!!photo(coverOf(e, i))); if (made.sig !== sig) { made.sig = sig; for (const k of ['now', 'then', 'next', 'label']) delete made[k]; }
  if (dye && !['nowK', 'litK'].every(m => loadPlain('bed-' + m).ok)) return null; if (made[era]) return made[era];
  const raw = era === 'now' ? C.now : C.lit, im = dye ? paintRoom(raw, `bed-${era === 'now' ? 'now' : 'lit'}K`, dye) : raw, [vx, vy, vw, vh] = C.view, W = raw.naturalWidth, H = raw.naturalHeight, z = W / vw, P = p => [(p[0] - vx) * z, (vy + vh - p[1]) * z], c = canvas(W, H), g = c.getContext('2d'); g.drawImage(im, 0, 0);
  if (era !== 'now') { g.globalCompositeOperation = 'color'; g.globalAlpha = .34; g.fillStyle = COLOR[era]; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  const mask = canvas(W, H), m = mask.getContext('2d'), hole = (pts, a, b = a) => { const q = pts.map(P), x0 = Math.min(...q.map(p => p[0])) - a * z, x1 = Math.max(...q.map(p => p[0])) + b * z, y0 = Math.min(...q.map(p => p[1])) - a * z, y1 = Math.max(...q.map(p => p[1])) + a * z; for (let i = 0; i < 10; i++) { const d = i * .3 * z; m.globalAlpha = .28; m.beginPath(); m.roundRect(x0 + d, y0 + d, x1 - x0 - 2 * d, y1 - y0 - 2 * d, 3 * z); m.fill(); } };
  const { book, song, disc } = C.art, film = C.art.film.map(p => [...p]), poster = photo(coverOf(keep[1], 1)), cut = poster ? Math.min(1, Math.max(.5, SIZE[1][0] / SIZE[1][1] * poster.naturalHeight / poster.naturalWidth)) : 1; if (cut < 1) for (const [a, b] of [[2, 1], [3, 0]]) film[a] = film[a].map((v, n) => film[b][n] + (v - film[b][n]) * cut); // a short poster gets a short piece of paper
  ['book', 'film', 'song'].forEach((n, i) => { const e = keep[i]; if (!e) return; const q = (n === 'film' ? film : C.art[n]).map(P); g.save(); g.globalCompositeOperation = 'multiply'; onto(g, front(e, i, i === 1 ? Math.round(SIZE[1][1] * cut) : undefined), q); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .5; g.fillStyle = '#ffe2b0'; g.beginPath(); for (const p of q) g.lineTo(...p); g.fill(); g.restore(); });
  if (keep[0]) hole(book, 4, 6); if (keep[1]) hole(film, cut < 1 ? .9 : 4); if (keep[2]) { const [x, y] = disc[0]; hole([[x - 24, y + 24], [x + 32, y - 24]], 3); hole(song, 4.5); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0); made[era] = c; return c;
}
// Everything that has to arrive before a picture can be taken. Gives up politely after four seconds.
export const ready = G => { const L = [...G.photos.filter(Boolean), ...G.keep.map((e, i) => coverOf(e, i)).filter(Boolean)].map(u => { photo(u); return pics[u].decode().catch(() => {}); }); if (G.keep.some(Boolean)) L.push(loadCorner().wait); return Promise.race([Promise.all(L), new Promise(r => setTimeout(r, 4000))]); };
export const record = { turning: false, a: 0, t: 0 };
function keepsakes(g, keep, era, t) {
  const c = corners(keep, era), C = corner; if (!c) return; const { cx, floor } = ROOMS.bed, [vx, vy, vw, vh] = C.view; g.imageSmoothingQuality = 'high'; g.drawImage(c, cx + vx, floor - vy - vh, vw, vh); if (!keep[2]) return;
  if (era === 'now') { const d = Math.min(.1, Math.max(0, t - record.t)); record.t = t; if (record.turning) record.a += d * 3.49; } // 33 and a third
  const im = made.label ??= front(keep[2], 2), [[dx, dy], r] = C.art.disc, R = r * .86, now = era === 'now'; g.save(); g.translate(cx + dx, floor - dy); g.scale(1, .985); g.rotate(record.a);
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.save(); g.clip(); g.drawImage(im, -R, -R, R * 2, R * 2); g.globalCompositeOperation = 'multiply'; g.fillStyle = now ? '#c99a6c' : '#f3cf98'; g.fillRect(-R, -R, R * 2, R * 2); g.restore(); g.fillStyle = '#b9975a'; g.beginPath(); g.arc(0, 0, .75, 0, 7); g.fill();
  g.globalAlpha = .2; g.strokeStyle = '#ffe9c4'; g.lineWidth = .35; for (const [q, a, l] of [[11, .4, .9], [14, 2.6, 1.2], [17, 4.4, .7]]) { g.beginPath(); g.arc(0, 0, q * .86, a, a + l); g.stroke(); } g.restore();
}
export const paint = (g, k, G, era, t, o) => { for (const key of ITEMS[k] || []) if (has(G, key)) paintOne(g, key, G, era, t, o); };
function paintOne(g, key, G, era, t, { turned, fresh } = {}) {
  const k = roomOf(key), now = era === 'now', { cx, floor } = ROOMS[k], { x, y, w, h } = spotOf(key), I = new Ink(g, { ws: .72 }); g.save(); g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  if (key === 'photos') G.photos.forEach((u, i) => { const p = photo(u); if (!p) return; const [a, b, c, d] = FRAMES[i], X = cx + a + 3.4, Y = floor - b - d + 3.4, W = c - 6.8, H = d - 6.8, r = Math.max(W / p.naturalWidth, H / p.naturalHeight), sw = W / r, sh = H / r; g.imageSmoothingQuality = 'high'; g.drawImage(p, (p.naturalWidth - sw) / 2, (p.naturalHeight - sh) / 2, sw, sh, X, Y, W, H); g.globalCompositeOperation = 'multiply'; g.fillStyle = now ? '#c08a5c' : '#ffdca6'; g.fillRect(X, Y, W, H); g.globalCompositeOperation = 'source-over'; const s = g.createLinearGradient(X, Y, X, Y + 5); s.addColorStop(0, 'rgba(20,8,0,.5)'); s.addColorStop(1, 'rgba(20,8,0,0)'); g.fillStyle = s; g.fillRect(X, Y, W, 5); });
  if (key === 'note') { g.translate(x + w / 2, y + h / 2); g.rotate(-.035); I.piece('leftnote'); I.poly([-w / 2, -h / 2, w / 2, -h / 2, w / 2, h / 2 - 7, w / 2 - 8, h / 2, -w / 2, h / 2], { close: true, fill: now ? COLOR.then : 'fig' }); I.oval(0, -h / 2 + 3, 2.6, 2.6, { fill: 'ink' }); g.fillStyle = COLOR.ink; fit(g, G.note, -w / 2 + 4.5, -h / 2 + 7, w - 9, h - 12, 8, 3.6, FONT); }
  if (key === 'letter') { g.translate(x + w / 2, y + h / 2); g.rotate(.05); I.piece('letter'); const a = w / 2, b = h / 2; I.poly([-a, -b, a, -b, a, b, -a, b], { close: true, fill: 'paper' }); if (turned) I.line(-a, -b, 0, 2, a, -b, { w: 1.6 }); else { I.line(-a, -b, 0, 2, a, -b, { w: 1.6 }); I.oval(0, 1.5, 4.4, 4.2, { fill: COLOR.next }); } }
  if (key === 'keep') keepsakes(g, G.keep, era, t);
  if (key === 'hat' && now) { g.translate(x + w / 2, y + h); g.rotate(-.07); drawHat(I, G.hat, (u, v) => [u * 19, -v * 25], .9); }
  if (key === 'voice') { const on = record.tape ? .7 + .3 * Math.sin(t * 20) : fresh ? +(t % 1.3 < .65) : .25, X = cx + 171.7, Y = floor - 89; g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(X, Y, 0, X, Y, 9); q.addColorStop(0, `rgba(255,150,110,${on})`); q.addColorStop(.18, `rgba(255,40,20,${on * .8})`); q.addColorStop(1, 'rgba(255,20,0,0)'); g.fillStyle = q; g.fillRect(X - 9, Y - 9, 18, 18); }
  if (key === 'mirror') { const X = x + w / 2, Y = y + h / 2; g.beginPath(); g.ellipse(X, Y, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.clip(); const q = g.createRadialGradient(X, Y + 6, 4, X, Y, h / 1.7); q.addColorStop(0, 'rgba(232,236,236,.78)'); q.addColorStop(1, 'rgba(214,218,216,.5)'); g.fillStyle = q; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(46,34,26,.82)'; g.lineWidth = 1.7; mirrorArt(g, G.mirror, x, y, w, h); }
  if (key === 'secret' && !now) { g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = '#fff6d8'; g.shadowBlur = 14 + 5 * Math.sin(t * 2); fit(g, G.secret, x + w / 2, y, w, h, 13, 6, FONT, 700, true); }
  g.restore();
}
// A little envelope on the sill, so you can tell from the street.
export function mark(g, o, k, t, fresh) { const x = o.x + o.w - 15, y = o.y + (k === 'hall' ? 22 : o.h - 9) - (fresh ? Math.abs(Math.sin(t * 2.2 + o.x)) * 2.5 : 0), I = new Ink(g); I.piece('mark' + k); I.poly([x, y - 12, x + 19, y - 12, x + 19, y + 1, x, y + 1], { close: true, fill: fresh ? COLOR.then : COLOR.paper, w: 1.8 }); I.line(x, y - 12, x + 9.5, y - 4, x + 19, y - 12, { w: 1.5 }); }
