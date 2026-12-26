// Everything that burns: the sparkler in your hand, and the sky at midnight.
import { COLOR, clamp, lerp, easeOut } from './tokens.js';

const rnd = (a = 1, b = 0) => b + Math.random() * (a - b), hash = n => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); };
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.ceil(w)), height: Math.max(1, Math.ceil(h)) });
const HOT = '#fff4d6', glows = {};
const glow = col => glows[col] ??= (() => { const c = canvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, col + 'ee'); q.addColorStop(.2, col + '66'); q.addColorStop(.55, col + '1c'); q.addColorStop(1, col + '00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return c; })();
const bloom = (g, col, x, y, r, a) => { g.globalAlpha = a; g.drawImage(glow(col), x - r, y - r, r * 2, r * 2); };

// ---------- the sparkler ----------
// The tip is exactly where you point. mode: paper (ink), room or night (glowing).
const SMALL = .5;
export function sparkler(g, x, y, t, { lit = true, mode = 'paper', col = COLOR.then, hot = 0 } = {}) {
  const ink = mode === 'paper', X = u => x + 21 * u, Y = u => y + 66 * u; g.save(); g.lineCap = 'round'; g.translate(x, y); g.scale(SMALL, SMALL); g.translate(-x, -y);
  const wire = (a, b, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(X(a), Y(a)); g.quadraticCurveTo(X((a + b) / 2) + 1.5, Y((a + b) / 2), X(b), Y(b)); g.stroke(); };
  wire(.04, 1, ink ? 5 : 4.4, ink ? COLOR.paper : '#1c120b'); wire(.04, .62, 6.6, ink ? COLOR.paper : '#1c120b'); wire(.04, 1, 1.8, ink ? COLOR.ink : '#e9dcc4'); wire(.04, .6, 4, ink ? COLOR.ink : '#a8957a');
  if (lit) {
    const f = Math.floor(t * 22), n = 13 + Math.round(hot * 9), reach = 1 + hot * .55; if (!ink) { g.globalCompositeOperation = 'lighter'; bloom(g, col, x, y, 58 + hot * 26 + hash(f) * 8, .8); bloom(g, HOT, x, y, 17, .95); g.globalAlpha = 1; }
    g.strokeStyle = ink ? COLOR.ink : HOT; g.lineWidth = ink ? 1.6 : 1.5; g.beginPath(); const tips = [];
    for (let i = 0; i < n; i++) { const a = (i + hash(f * 31 + i)) / n * 6.283, r = (9 + 19 * hash(f * 17 + i * 5) ** 1.4) * reach, q = r * (.3 + .35 * hash(f + i * 9)); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); if (i % 3 === 0) tips.push([x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), a]); } g.stroke();
    g.lineWidth = 1.2; g.beginPath(); for (const [u, v, a] of tips) for (const d of [-.9, 0, .9]) { g.moveTo(u, v); g.lineTo(u + Math.cos(a + d) * 5, v + Math.sin(a + d) * 5); } g.stroke();
    g.fillStyle = ink ? col : '#fff'; g.beginPath(); g.arc(x, y, ink ? 4.4 : 3.2, 0, 7); g.fill(); if (ink) { g.lineWidth = 1.8; g.stroke(); }
  }
  g.restore();
}
// The line your hand leaves in the dark, like a long photograph.
export function trail(g, pts, t, life, col) {
  if (pts.length < 3) return; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [w, c, k] of [[6, col, .16], [2.6, col, .5], [1.2, HOT, .9]]) { g.strokeStyle = c; for (let i = 1; i < pts.length; i++) { const a = clamp(1 - (t - pts[i].t) / life); if (a <= 0 || pts[i].cut) continue; g.globalAlpha = a * a * k; g.lineWidth = w * (.35 + .65 * a); g.beginPath(); g.moveTo(pts[i - 1].x, pts[i - 1].y); g.lineTo(pts[i].x, pts[i].y); g.stroke(); } }
  g.restore();
}

// Little embers that drop off the sparkler, drawn in ink by day and in light by night.
export class Embers {
  constructor() { this.p = []; }
  add(x, y, n, speed, col) { for (let i = 0; i < n && this.p.length < 90; i++) { const a = rnd(6.283), v = speed * rnd(1, .35); this.p.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * .35, a: 0, life: rnd(.95, .45), r: rnd(2.5, 1.2), col }); } }
  step(dt) { this.p = this.p.filter(p => { p.a += dt; p.vy += 520 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; return p.a < p.life; }); }
  draw(g, ink) { if (!this.p.length) return; g.save(); if (!ink) g.globalCompositeOperation = 'lighter'; for (const p of this.p) { const k = 1 - p.a / p.life, r = p.r * (.4 + .6 * k); g.fillStyle = ink ? p.col : HOT; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill(); if (ink) { g.strokeStyle = COLOR.ink; g.lineWidth = 1.1; g.stroke(); } } g.restore(); }
}

// ---------- the midnight sky ----------
// Fireworks the way you'd draw them: a few quick white pen strokes and a dot. No colour, no glow.
export class Sky {
  constructor(on = () => {}) { this.on = on; this.r = []; this.p = []; }
  size(w, h) { this.w = w; this.h = h; }
  get busy() { return this.r.length || this.p.length; }
  // How much the sky is lighting the street right now, 0..1
  get light() { return Math.min(1, this.p.reduce((s, f) => s + .8 * Math.exp(-f.a * 1.5), 0)); }
  clear() { this.r = []; this.p = []; }
  launch(x, y, R = 120, up = .95) { if (this.r.length + this.p.length > 9) return; this.r.push({ x0: x + rnd(30, -30), y0: this.h + 8, x, y, R, a: 0, up, w: rnd(6) }); this.on('launch'); }
  step(dt) {
    for (const f of this.p) f.a += dt; this.p = this.p.filter(f => f.a < 2.6);
    this.r = this.r.filter(r => { r.a += dt; if (r.a < r.up) return true; const n = 13 + Math.round(r.R / 26); this.p.push({ x: r.x, y: r.y, R: r.R, a: 0, rays: Array.from({ length: n }, (_, i) => ({ a: i / n * 6.283 + rnd(.12, -.12), l: (i % 2 ? .62 : 1) * rnd(1.08, .92), b: rnd(.07, -.07) })) }); this.on('boom', r.R / 130); return false; });
  }
  draw(g) {
    if (!this.busy) return; g.save(); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = 'round';
    for (const r of this.r) { const u = easeOut(r.a / r.up), v = easeOut(Math.max(0, r.a - .12) / r.up), X = q => lerp(r.x0, r.x, q) + Math.sin(q * 8 + r.w) * 3 * (1 - q), Y = q => lerp(r.y0, r.y, q); g.globalAlpha = 1 - u * .5; g.lineWidth = 1.9; g.beginPath(); g.moveTo(X(v), Y(v)); g.lineTo(X(u), Y(u)); g.stroke(); }
    for (const f of this.p) { const o = easeOut(clamp(f.a / .8)), i = easeOut(clamp((f.a - .22) / 1.5)), drop = f.a * f.a * f.R * .05, fade = clamp((2.6 - f.a) / 1.1); g.globalAlpha = fade;
      for (const q of f.rays) { const R = f.R * q.l, at = k => [f.x + Math.cos(q.a + q.b * k) * R * k, f.y + Math.sin(q.a + q.b * k) * R * k + drop * k * k], [x0, y0] = at(lerp(.14, .93, i) * o), [mx, my] = at(lerp(.5, .97, i) * o), [x1, y1] = at(o); g.lineWidth = 2.2; if (i < .97) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); } g.beginPath(); g.arc(x1, y1, 2.1 + (q.l > .8 ? .7 : 0), 0, 7); g.fill(); } }
    g.restore();
  }
}
