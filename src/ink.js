// The pen. Every line in Leftovers goes through here, so everything shares one hand.
// Points are flat arrays: [x, y, x, y, ...]
import { COLOR, LINE } from './tokens.js';

const h1 = n => { let t = (n + 0x6D2B79F5) | 0; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 2147483648 - 1; };
const vn = (seed, x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(seed * 7919 + i) * (1 - u) + h1(seed * 7919 + i + 1) * u; };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003; return h; };
export const noise = vn;

// Crayon: a flat colour underneath, then a lot of quick strokes that miss a bit.
const wax = {}; function waxOf(c) {
  return wax[c] ??= (() => { const n = 384, o = Object.assign(document.createElement('canvas'), { width: n, height: n }), g = o.getContext('2d'); g.strokeStyle = c; g.lineCap = 'round';
    for (let i = 0; i < 520; i++) { const x = (h1(i * 5 + 1) + 1) / 2 * n, y = (h1(i * 5 + 2) + 1) / 2 * n, l = 50 + (h1(i * 5 + 3) + 1) * 46, a = -.92 + h1(i * 5 + 4) * .1; g.lineWidth = 3 + (h1(i * 7 + 3) + 1) * 3.4; g.globalAlpha = .1 + (h1(i * 3 + 5) + 1) * .12; for (const u of [-n, 0, n]) for (const v of [-n, 0, n]) { if (x + u + l < 0 || x + u - l > n || y + v + l < 0 || y + v - l > n) continue; g.beginPath(); g.moveTo(x + u, y + v); g.quadraticCurveTo(x + u + Math.cos(a) * l * .5 + 3, y + v + Math.sin(a) * l * .5, x + u + Math.cos(a) * l, y + v + Math.sin(a) * l); g.stroke(); } }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (let i = 0; i < 5200; i++) { g.globalAlpha = .16 + (h1(i * 2 + 9000) + 1) * .2; g.fillRect((h1(i * 2 + 3000) + 1) / 2 * n, (h1(i * 2 + 6001) + 1) / 2 * n, 1.6, 1.6); } return o; })();
}
export function crayon(g, P, c) {
  g.save(); g.clip(P); const f = g.createPattern(waxOf(c), 'repeat'); f.setTransform(new DOMMatrix().scale(.42)); g.fillStyle = c; g.globalAlpha *= .62; g.fillRect(-1000, -1000, 4000, 4000); g.globalAlpha /= .62; g.fillStyle = f; g.fillRect(-1000, -1000, 4000, 4000); g.restore();
}

export class Ink {
  static dye = {}; // what each part of the street has been coloured in with
  constructor(ctx, { paper = COLOR.paper, fig = COLOR.paper, ink = COLOR.ink, boil = 0, rich = false, weight = LINE.pen, wobble = LINE.wobble, ws = 1, wax = false, pick = null } = {}) {
    Object.assign(this, { ctx, paper, fig, ink, boil, rich, weight, wobble: wobble * ws ** .7, ws, wax, pick, part: null, s: 1 });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  // Give a thing a name and its wobble is the same every time it's drawn.
  piece(name, part = null) { this.s = hash(name); this.part = part; return this; }
  // For drawing things that never take the colour of what they're sitting on, like snow.
  plain(fn) { const q = this.part; this.part = null; fn(); this.part = q; }
  color(c) { return c === 'ink' ? this.ink : c === 'fig' ? this.fig : c === 'paper' ? this.paper : c; }

  _dense(p, close, smooth) {
    const n = p.length / 2, out = [], at = i => { i = close ? (i + n) % n : Math.min(n - 1, Math.max(0, i)); return [p[i * 2], p[i * 2 + 1]]; };
    const segs = close ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const [x1, y1] = at(i), [x2, y2] = at(i + 1), steps = Math.max(smooth ? 4 : 1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 6));
      const [x0, y0] = at(i - 1), [x3, y3] = at(i + 2);
      for (let k = 0; k < steps; k++) {
        const t = k / steps;
        if (!smooth) { out.push(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t); continue; }
        const a = t * t, b = a * t, c = (q0, q1, q2, q3) => .5 * (2 * q1 + (q2 - q0) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * a + (3 * q1 - q0 - 3 * q2 + q3) * b);
        out.push(c(x0, x1, x2, x3), c(y0, y1, y2, y3));
      }
    }
    const [lx, ly] = at(segs); out.push(lx, ly);
    return out;
  }
  _path(d, close, seed, amp) {
    const P = new Path2D(), b = seed + 31 + this.boil * 977; let s = 0;
    for (let i = 0; i < d.length; i += 2) {
      if (i) s += Math.hypot(d[i] - d[i - 2], d[i + 1] - d[i - 1]);
      const x = d[i] + amp * vn(seed, s / 32) + LINE.boil * amp * vn(b, s / 22), y = d[i + 1] + amp * vn(seed + 1, s / 32) + LINE.boil * amp * vn(b + 1, s / 22);
      i ? P.lineTo(x, y) : P.moveTo(x, y);
    }
    if (close) P.closePath();
    return P;
  }
  shape(p, { close = false, smooth = true, fill, w = this.weight, col = 'ink', stroke = true, tex, amp = this.wobble } = {}) {
    const c = this.ctx, d = this._dense(p, close, smooth), seed = this.s += 3, P = this._path(d, close, seed, amp);
    if (this.pick) { if (fill === 'paper' && this.part) { c.fillStyle = this.pick(this.part); c.fill(P); } else if (fill && !this.part) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#0f0'; c.fill(P); c.restore(); } return P; } // green: never takes the colour
    if (fill) { const dye = fill === 'paper' ? this.part && Ink.dye[this.part] : this.wax && fill[0] === '#' && fill; c.fillStyle = dye ? this.paper : this.color(fill); c.fill(P); if (dye && dye !== '#ffffff') crayon(c, P, dye); else if (dye) { c.fillStyle = dye; c.fill(P); } }
    if (tex) this._texture(P, p, tex);
    if (stroke) {
      w *= this.ws;
      c.strokeStyle = this.color(col); c.lineWidth = this.rich ? w * .8 : w; c.stroke(P);
      if (this.rich) c.stroke(this._path(d, close, seed + 500, amp * .82)); // second pass swells and thins the line
    }
    return P;
  }
  curve(p, o) { return this.shape(p, o); }
  blob(p, o) { return this.shape(p, { close: true, fill: 'paper', ...o }); }
  poly(p, o) { return this.shape(p, { smooth: false, ...o }); }
  line(x1, y1, x2, y2, o) { return this.shape([x1, y1, x2, y2], { smooth: false, ...o }); }
  rect(x, y, w, h, o = {}) {
    if (this.rich && o.stroke !== false && o.fill !== 'ink' && Math.min(w, h) > 12) {
      const j = n => vn(this.s + n, 3.3) * 2.6; this.shape([x, y, x + w, y, x + w, y + h, x, y + h], { close: true, smooth: false, fill: 'paper', ...o, stroke: false });
      const L = (...p) => this.line(...p, { w: o.w, amp: o.amp ?? this.wobble * .7 });
      L(x + j(1), y, x + w + j(2), y); L(x + w, y + j(3), x + w, y + h + j(4)); L(x + w + j(5), y + h, x + j(6), y + h); L(x, y + h + j(7), x, y + j(8)); return;
    }
    return this.shape([x, y, x + w, y, x + w, y + h, x, y + h], { close: true, smooth: false, fill: 'paper', ...o });
  }
  oval(x, y, rx, ry = rx, o) { const p = []; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 - 1.2; p.push(x + rx * Math.cos(a), y + ry * Math.sin(a)); } return this.shape(p, { close: true, fill: 'paper', ...o, amp: Math.min(this.wobble, rx * .09) }); }
  dot(x, y, r, col = 'ink') { const c = this.ctx; c.fillStyle = this.color(col); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  // Clouds, snow, trees: arcs that meet in sharp little cusps. pts = [x, y, bulge, ...]
  puffs(p, o = {}) {
    const d = [];
    for (let i = 0; i + 3 < p.length; i += 3) { const [x, y, b, X, Y] = p.slice(i, i + 5), dx = X - x, dy = Y - y; for (let k = 0; k < 12; k++) { const a = Math.PI * k / 12, u = (1 - Math.cos(a)) / 2, v = Math.sin(a) * b; d.push(x + dx * u + dy * v, y + dy * u - dx * v); } }
    d.push(...p.slice(-3, -1)); return this.shape(d, { smooth: false, fill: 'paper', ...o });
  }
  // Sleeves, legs, tails: an outline with a fill inside it.
  tube(p, width, fill = 'fig', o = {}) {
    const c = this.ctx, P = this._path(this._dense(p, false, true), false, this.s += 3, this.wobble * .6);
    const q = this.weight * this.ws; c.strokeStyle = this.ink; c.lineWidth = width + q; c.stroke(P);
    if (fill !== 'ink') { c.strokeStyle = this.color(fill); c.lineWidth = width - q; c.stroke(P); }
    if (o.tex) { c.save(); c.setLineDash([1.9, 5]); c.lineCap = 'butt'; c.strokeStyle = this.ink; c.lineWidth = width; c.stroke(P); c.restore(); }
  }
  _texture(P, p, tex) {
    const c = this.ctx; let a = 1e9, b = 1e9, x = -1e9, y = -1e9;
    for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); x = Math.max(x, p[i]); b = Math.min(b, p[i + 1]); y = Math.max(y, p[i + 1]); }
    a -= 8; b -= 8; x += 8; y += 8;
    c.save(); c.clip(P); c.strokeStyle = c.fillStyle = this.ink; c.lineWidth = 1.5; c.beginPath();
    if (tex === 'stripe') { c.lineWidth = 2.6; for (let v = b + 6; v < y; v += 8) { c.moveTo(a, v); c.lineTo(x, v + 1); } }
    if (tex === 'check') { c.lineWidth = 1.6; for (let v = b - 6, n = 0; v < y + 8; v += 9 + (n++ % 3) * 1.3) { c.moveTo(a, v + 3); c.quadraticCurveTo((a + x) / 2, v + 6, x, v - 2); } for (let v = a, n = 0; v < x; v += 9 + (n++ % 2) * 2) { c.moveTo(v, b); c.quadraticCurveTo(v + 3, (b + y) / 2, v - 1, y); } }
    if (tex === 'stipple') { for (let v = b, n = 0; v < y; v += 3.6) for (let u = a; u < x; u += 3.6, n++) { const q = u + vn(n, .5) * 1.5, z = v + vn(n + 9, .5) * 1.5; c.moveTo(q, z); c.lineTo(q + .1, z + .1); } c.lineWidth = 1.25; }
    if (tex === 'hatch') { c.lineWidth = 1.1; for (let v = a - (y - b); v < x; v += 5) { c.moveTo(v, y); c.lineTo(v + (y - b), b); } }
    c.lineWidth *= this.ws ** .6; c.stroke();
    if (tex === 'dots') for (let v = b, r = 0; v < y; v += 7, r++) for (let u = a + (r % 2) * 4; u < x; u += 8) { c.beginPath(); c.arc(u, v, 1.4, 0, 7); c.fill(); }
    c.restore();
  }
}
