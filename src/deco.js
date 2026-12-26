// Things to put up: drawn with the same pen as everything else, in whatever colour you're holding.
import { Ink } from './ink.js';
import { COLOR } from './tokens.js';
import { ROOMS } from './rooms.js';
import { PARTS } from './parts.js';

// The crayon tin. Bright enough to colour with, soft enough to live with.
export const CRAYONS = { '#d2452f': 'cranberry', '#ee8f4b': 'orange', '#f4c33f': 'yellow', '#a9c47f': 'moss', '#3f8060': 'pine', '#a8d0e2': 'ice', '#4d7fb5': 'blue', '#8c70ad': 'plum', '#f0a7b4': 'pink', '#a9714b': 'brown', '#5a5a62': 'slate', '#ffffff': 'white' };
export const nameOf = c => CRAYONS[c] || 'your colour';

// A string goes from here to there and sags in the middle. Everything else just sits where you put it.
const along = (dx, dy, u) => [dx * u, dy * u + (Math.hypot(dx, dy) * .13 + 3) * 4 * u * (1 - u)];
const cord = (I, dx, dy, w = 1.5) => { const p = []; for (let i = 0; i <= 10; i++) p.push(...along(dx, dy, i / 10)); I.curve(p, { w }); };
const each = (dx, dy, gap, fn) => { const n = Math.max(2, Math.round(Math.hypot(dx, dy) / gap)); for (let i = 0; i < n; i++) { const u = (i + .5) / n, [x, y] = along(dx, dy, u), [a, b] = along(dx, dy, u + .02); fn(x, y, i, Math.atan2(b - y, a - x)); } };
const white = '#ffffff', red = '#d2452f', other = c => c === red ? '#3f8060' : red;
const turn = (x, y, a, p) => { const c = Math.cos(a), s = Math.sin(a), o = []; for (let i = 0; i < p.length; i += 2) o.push(x + p[i] * c - p[i + 1] * s, y + p[i] * s + p[i + 1] * c); return o; };
const bow = (I, x, y, k, c) => { for (const f of [-1, 1]) { I.poly([x, y, x + f * 6 * k, y + 13 * k, x + f * 9.5 * k, y + 9 * k], { close: true, fill: c, w: 1.4 }); I.blob([x, y, x + f * 8 * k, y - 8 * k, x + f * 14 * k, y - 4 * k, x + f * 13 * k, y + 4 * k, x + f * 7 * k, y + 5 * k], { fill: c, w: 1.5 }); } I.oval(x, y, 3 * k, 3 * k, { fill: c, w: 1.5 }); };
// where: s outside, r in the rooms. box: how far it reaches from the point you put it down on.
export const KINDS = [
  { id: 'lights', name: 'fairy lights', where: 'sr', string: true, draw(I, c, dx, dy, v) { cord(I, dx, dy); each(dx, dy, 15, (x, y, i, a) => { const on = (i + v) % 3; I.blob(turn(x, y, a, [-2.6, 2.5, 2.6, 2.5, 4, 8, 0, 13, -4, 8]), { fill: on ? c : white, w: 1.3 }); I.poly(turn(x, y, a, [-2.4, -.5, 2.4, -.5, 2.4, 3, -2.4, 3]), { close: true, fill: 'ink', w: 1 }); }); } },
  { id: 'bunting', name: 'bunting', where: 'sr', string: true, draw(I, c, dx, dy) { cord(I, dx, dy); each(dx, dy, 19, (x, y, i, a) => I.poly(turn(x, y, a, [-7.5, 0, 7.5, 0, 0, 17]), { close: true, fill: i % 2 ? white : c, w: 1.5 })); } },
  { id: 'chain', name: 'a paper chain', where: 'r', string: true, draw(I, c, dx, dy) { each(dx, dy, 10.5, (x, y, i, a) => { const p = []; for (let k = 0; k < 8; k++) { const q = k / 8 * 6.283; p.push(Math.cos(q) * 7, Math.sin(q) * (i % 2 ? 3.4 : 5.4)); } I.shape(turn(x, y, a, p), { close: true, fill: i % 2 ? white : c, w: 1.5 }); }); } },
  { id: 'wreath', name: 'a wreath', where: 'sr', box: [-19, -19, 19, 22], draw(I, c) { for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; I.oval(Math.cos(a) * 13, Math.sin(a) * 13, 6, 5, { fill: c, w: 1.4 }); } for (const a of [.6, 2.2, 3.9, 5.4]) I.dot(Math.cos(a) * 13, Math.sin(a) * 13, 1.9, other(c)); bow(I, 0, 13, .62, other(c)); } },
  { id: 'star', name: 'a star', where: 'sr', box: [-17, -18, 17, 15], draw(I, c) { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 7.4 : 16.5; p.push(Math.cos(a) * r, Math.sin(a) * r); } I.poly(p, { close: true, fill: c, w: 1.7 }); } },
  { id: 'flake', name: 'a paper snowflake', where: 'r', box: [-19, -19, 19, 19], draw(I, c) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .26; for (const p of [[0, 0, 17, 0], [9, 0, 14, 5.4], [9, 0, 14, -5.4]]) I.tube(turn(0, 0, a, p), 3.6, c); } for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .26; I.ctx.strokeStyle = c; I.ctx.lineWidth = 2.3; I.ctx.beginPath(); for (const p of [[0, 0, 17, 0], [9, 0, 14, 5.4], [9, 0, 14, -5.4]]) { const q = turn(0, 0, a, p); I.ctx.moveTo(q[0], q[1]); I.ctx.lineTo(q[2], q[3]); } I.ctx.stroke(); } } },
  { id: 'bauble', name: 'a bauble', where: 'sr', box: [-11, -16, 11, 22], draw(I, c) { I.line(0, -15, 0, 0, { w: 1.4 }); I.rect(-3, -1, 6, 4.4, { fill: white, w: 1.4 }); I.oval(0, 12, 9.6, 9.6, { fill: c, w: 1.7 }); I.curve([-9, 11, -4.5, 14, 0, 11, 4.5, 14, 9, 11], { w: 1.4 }); I.curve([-5, 6.5, -2, 4.6], { w: 1.3 }); } },
  { id: 'bow', name: 'a bow', where: 'sr', box: [-17, -12, 17, 17], draw(I, c) { bow(I, 0, 0, 1.1, c); } },
  { id: 'balloon', name: 'a balloon', where: 'r', box: [-15, -20, 15, 58], draw(I, c, dx, dy, v) { I.curve([0, 19, -4 + v, 32, 4 - v, 44, 0, 57], { w: 1.4 }); I.blob([0, 17, -12, 5, -14, -7, -7, -18, 7, -18, 14, -7, 12, 5], { fill: c, w: 1.7 }); I.poly([-3, 20, 0, 16, 3, 20], { close: true, fill: c, w: 1.4 }); I.curve([6, -13, 9.5, -8, 9.5, -3], { w: 1.4 }); } },
  { id: 'stocking', name: 'a stocking', where: 'r', box: [-13, -5, 21, 38], draw(I, c) { I.blob([-9, 5, -9, 22, -10, 31, -2, 35, 14, 35, 19, 29, 14, 23, 8, 20, 8, 5], { fill: c, w: 1.7 }); I.curve([12, 34, 12, 29, 17, 25], { w: 1.4 }); I.rect(-11, -3, 21, 10, { fill: white, w: 1.6 }); } },
  { id: 'snowman', name: 'a snowman', where: 's', foot: true, box: [-32, -98, 34, 2], draw(I, c) { I.curve([-16, -44, -25, -52, -31, -63], { w: 1.8 }); I.curve([-25, -52, -31, -52], { w: 1.6 }); I.curve([17, -43, 27, -48, 33, -58], { w: 1.8 }); I.oval(0, -20, 23, 20, { fill: white, w: 1.9 }); I.oval(0, -47, 17, 15, { fill: white, w: 1.9 }); I.oval(0, -71, 12.5, 12, { fill: white, w: 1.9 }); I.blob([-12, -62, 0, -57, 12, -62, 12, -56, 0, -51, -12, -56], { fill: c, w: 1.6 }); I.poly([5, -56, 14, -38, 7, -36, 0, -54], { close: true, fill: c, w: 1.6 }); I.rect(-9, -96, 18, 15, { fill: 'ink', w: 1.4 }); I.line(-14, -81, 14, -81, { w: 3.4 }); I.dot(-4.5, -74, 1.5); I.dot(4.5, -74, 1.5); I.poly([0, -71, 13, -68, 0, -67], { close: true, fill: '#ee8f4b', w: 1.3 }); for (const y of [-47, -40, -22]) I.dot(0, y, 1.7); } },
  { id: 'deer', name: 'a reindeer', where: 's', foot: true, box: [-34, -92, 40, 2], draw(I, c) { for (const x of [-19, -12, 11, 18]) I.tube([x, -28, x + .6, -1], 5, c); I.blob([-24, -45, -10, -49, 14, -48, 22, -42, 20, -27, -21, -26], { fill: c, w: 1.8 }); I.blob([-24, -44, -31, -47, -31, -40, -24, -37], { fill: white, w: 1.5 }); I.poly([11, -46, 19, -66, 28, -62, 22, -38], { close: true, fill: c, w: 1.8 }); I.blob([15, -66, 20, -74, 30, -72, 38, -62, 34, -57, 22, -59], { fill: c, w: 1.8 }); I.blob([17, -70, 8, -75, 10, -67], { fill: c, w: 1.5 }); for (const f of [0, 7]) { I.curve([20 + f, -73, 15 + f, -82, 18 + f, -91], { w: 2 }); I.curve([16 + f, -81, 9 + f, -85], { w: 1.8 }); I.curve([16.5 + f, -84, 23 + f, -88], { w: 1.8 }); } I.oval(37, -61, 3.6, 3.4, { fill: other(c), w: 1.4 }); I.dot(26, -67, 1.5); I.curve([12, -45, 18, -41, 24, -43], { w: 4.2 }); } },
  { id: 'gift', name: 'a present', where: 'sr', foot: true, box: [-20, -41, 20, 2], draw(I, c) { I.rect(-17, -27, 34, 27, { fill: c, w: 1.8 }); I.rect(-3, -27, 6, 27, { fill: white, w: 1.4 }); I.rect(-19, -31, 38, 7, { fill: c, w: 1.7 }); bow(I, 0, -32, .62, white); } },
  { id: 'cane', name: 'a candy cane', where: 's', foot: true, box: [-8, -62, 24, 2], draw(I, c) { const p = [0, 0, 0, -44, 3, -54, 11, -57, 18, -52, 19, -44]; I.tube(p, 8, white); const g = I.ctx; g.save(); g.setLineDash([6, 6]); g.lineCap = 'butt'; g.strokeStyle = c === white ? red : c; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -42); g.bezierCurveTo(0, -62, 19, -61, 19, -44); g.stroke(); g.restore(); } },
  { id: 'lantern', name: 'a lantern', where: 's', foot: true, box: [-14, -44, 14, 2], draw(I, c, dx, dy, v) { I.curve([-7, -31, -6, -41, 0, -44, 6, -41, 7, -31], { w: 1.6 }); I.poly([-12, -29, 0, -37, 12, -29], { close: true, fill: 'ink', w: 1.5 }); I.rect(-9.5, -29, 19, 24, { fill: c, w: 1.8 }); I.blob([-3, -8, -3.4, -14, v - 1, -21, 3.4, -14, 3, -8], { fill: '#fff3c4', w: 1.4 }); I.rect(-12, -5, 24, 5, { fill: 'ink', w: 1.4 }); } },
  { id: 'candle', name: 'a candle', where: 'r', foot: true, box: [-12, -40, 12, 3], draw(I, c, dx, dy, v) { I.oval(0, -1, 11, 3, { fill: white, w: 1.5 }); I.rect(-4, -25, 8, 24, { fill: c, w: 1.6 }); I.line(0, -25, 0, -28, { w: 1.4 }); I.blob([0, -26.5, -3.2, -31, v - 1, -39, 3.2, -31], { fill: '#ffd86b', w: 1.4 }); } },
];
export const kindsFor = place => KINDS.map((k, i) => ({ ...k, i })).filter(k => k.where.includes(place === 'street' ? 's' : 'r'));

// ---------- what a link is allowed to contain ----------
const MANY = 60, colour = v => typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v) ? v : null, whole = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0));
export function tidyDress(o) {
  if (!o || typeof o !== 'object') return null; const d = { paint: {}, deco: {} };
  for (const place in PARTS) {
    const p = o.paint?.[place], L = o.deco?.[place], q = {}; if (p && typeof p === 'object') for (const k in PARTS[place]) { const c = Object.hasOwn(p, k) && colour(p[k]); if (c) q[k] = c; } if (Object.keys(q).length) d.paint[place] = q;
    const s = place === 'street' ? 's' : 'r', out = place === 'street'; if (Array.isArray(L)) { const M = L.slice(0, MANY).filter(e => Array.isArray(e) && Number.isInteger(e[0]) && KINDS[e[0]]?.where.includes(s) && colour(e[5])).map(e => [e[0], whole(e[1], out ? -200 : -390, out ? 1200 : 390), whole(e[2], out ? -40 : -285, out ? 640 : 30), ...(KINDS[e[0]].string ? [whole(e[3], -900, 900), whole(e[4], -600, 600)] : [0, 0]), e[5]]); if (M.length) d.deco[place] = M; }
  } return d;
}
export const dressed = g => !!g?.dress && (Object.keys(g.dress.paint).length > 0 || Object.keys(g.dress.deco).length > 0);

// ---------- putting it on the page ----------
// Rooms measure from the middle and the floor, like everything else that's left in them.
export const originOf = place => place === 'street' ? [0, 0] : [ROOMS[place].cx, ROOMS[place].floor];
const sprites = new Map(), canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const reach = ([i, , , dx, dy]) => { const K = KINDS[i]; if (!K.string) return K.box; const sag = Math.hypot(dx, dy) * .13 + 3; return [Math.min(0, dx) - 12, Math.min(0, dy) - 8, Math.max(0, dx) + 12, Math.max(0, dy) + sag + 22]; };
export function sprite(e, z, v, room) {
  const key = [room, e[0], e[3], e[4], e[5], z.toFixed(2), v].join(); let c = sprites.get(key); if (c) return c; if (sprites.size > 400) sprites.clear();
  const [a, b, x, y] = reach(e), m = 9; c = canvas((x - a + 2 * m) * z, (y - b + 2 * m) * z); c.ox = a - m; c.oy = b - m; const g = c.getContext('2d'); g.setTransform(z, 0, 0, z, -c.ox * z, -c.oy * z);
  if (room) { g.shadowColor = 'rgba(40,14,0,.5)'; g.shadowBlur = 5 * z; g.shadowOffsetX = 2 * z; g.shadowOffsetY = 3 * z; const t = canvas(c.width, c.height), h = t.getContext('2d'); h.setTransform(g.getTransform()); KINDS[e[0]].draw(new Ink(h, { boil: v, ws: .85 }).piece('deco' + e[0]), e[5], e[3], e[4], v); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(t, 0, 0); }
  else KINDS[e[0]].draw(new Ink(g, { boil: v, wax: true }).piece('deco' + e[0]), e[5], e[3], e[4], v); sprites.set(key, c); return c;
}
const halos = {}; const halo = c => halos[c] ??= (() => { const o = canvas(64, 64), g = o.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c + 'ee'); q.addColorStop(.2, c + '88'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return o; })();
// Only the parts that shine: in a dark room, or on a dark street.
export function shine(g, place, list, t, a = 1) {
  const [ox, oy] = originOf(place); g.save(); g.globalCompositeOperation = 'lighter'; for (const [i, x, y, dx, dy, c] of list || []) { const id = KINDS[i].id, h = halo(c === white ? '#ffe3a0' : c), put = (px, py, r, k) => { g.globalAlpha = a * k; g.drawImage(h, ox + x + px - r, oy + y + py - r, r * 2, r * 2); };
    if (id === 'lights') each(dx, dy, 15, (px, py, n) => put(px, py + 7, 15, .5 + .4 * Math.sin(t * (1.3 + n % 4 * .3) + n * 2.1))); if (id === 'lantern') put(0, -15, 46, .75 + .1 * Math.sin(t * 9)); if (id === 'candle') put(0, -32, 34, .6 + .1 * Math.sin(t * 11)); } g.restore();
}
export function decorate(g, place, list, t, z, skip = -1) {
  if (!list?.length) return; const room = place !== 'street', [ox, oy] = originOf(place), q = Math.floor(t * 4); list.forEach((e, n) => { if (n === skip) return; const c = sprite(e, z, (q + n) % 3, room); g.drawImage(c, ox + e[1] + c.ox, oy + e[2] + c.oy, c.width / z, c.height / z); }); if (room) shine(g, place, list, t, .75);
}
// Which one is under your finger? The last one put up is on top.
export function decoAt(list, x, y, slack = 5) {
  for (let n = (list?.length || 0) - 1; n >= 0; n--) { const e = list[n], [i, ex, ey, dx, dy] = e, px = x - ex, py = y - ey; if (KINDS[i].string) { for (let k = 0; k <= 24; k++) { const [a, b] = along(dx, dy, k / 24); if (Math.hypot(px - a, py - b - 6) < 11 + slack) return n; } } else { const [a, b, c, d] = KINDS[i].box; if (px > a - slack && px < c + slack && py > b - slack && py < d + slack) return n; } } return -1;
}
