// Renders a picture off-screen: a still background plus people redrawn eight
// times a second, so movement feels drawn by hand.
import { Ink } from './ink.js';
import { COLOR, FPS } from './tokens.js';
import { people, boxOf } from './rooms.js';
import { cast } from './people.js';

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
export const paperOf = era => era === 'now' ? COLOR.paper : COLOR[era];

export class Scene {
  // back(I, era) and live(I, era, t, st) do the drawing, in the box's own units.
  // Without a back, frames stay see-through.
  constructor({ box, scale, ws = 1, back, live, shadow }) { Object.assign(this, { box, scale, ws, shadow, backFn: back, liveFn: live, bg: {}, fr: {}, sh: {}, key: {} }); }
  _begin(c) { const g = c.getContext('2d'), s = this.scale; g.setTransform(s, 0, 0, s, -this.box.x * s, -this.box.y * s); return g; }
  back(era) {
    if (!this.bg[era]) {
      const c = this.bg[era] = canvas(this.box.w * this.scale, this.box.h * this.scale), g = this._begin(c);
      g.fillStyle = paperOf(era); g.fillRect(this.box.x, this.box.y, this.box.w, this.box.h);
      this.backFn(new Ink(g, { paper: paperOf(era), rich: true, ws: this.ws }), era);
    }
    return this.bg[era];
  }
  frame(era, t, st = {}) {
    const b = this.backFn && this.back(era), q = Math.floor(t * FPS + (era === 'now' ? .5 : 0)), key = q + '|' + Math.floor((st.look ?? -1) * FPS) + '|' + (st.id ?? '');
    const f = this.fr[era] ??= canvas(this.box.w * this.scale, this.box.h * this.scale);
    if (this.key[era] !== key) {
      this.key[era] = key; const g = f.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); if (b) g.drawImage(b, 0, 0); else g.clearRect(0, 0, f.width, f.height); this._begin(f);
      cast.list = (this.who ??= {})[era] = []; cast.react = st.react ?? null; this.liveFn(new Ink(g, { paper: paperOf(era), boil: q % 3, ws: this.ws }), era, q / FPS, st); cast.list = cast.react = null;
      if (this.shadow) { const c = this.sh[era] ??= canvas(f.width, f.height), h = c.getContext('2d'), z = this.scale; h.clearRect(0, 0, c.width, c.height); h.shadowColor = 'rgba(50,16,0,.45)'; h.shadowBlur = 7 * z; h.shadowOffsetX = 2.4 * z; h.shadowOffsetY = 3.4 * z; h.drawImage(f, 0, 0); }
    }
    return this.shadow ? this.sh[era] : f;
  }
  // Paint an era in world units, magnified by mag around (cx, cy).
  paint(ctx, era, t, st, cx = 0, cy = 0, mag = 1) {
    const f = this.frame(era, t, st), { x, y, w, h } = this.box;
    ctx.drawImage(f, cx + (x - cx) * mag, cy + (y - cy) * mag, w * mag, h * mag);
  }
}

// The light's edge: never a perfect circle.
export function lightPath(ctx, x, y, r, t, wob = 1) {
  ctx.beginPath();
  const n = Math.max(48, Math.min(240, r / 5 | 0)); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = r * (1 + wob * (.018 * Math.sin(a * 3 + t * 1.3) + .012 * Math.sin(a * 5 - t * 1.9) + .008 * Math.sin(a * 8 + t * 2.4))); i ? ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : ctx.moveTo(x + q, y); }
  ctx.closePath();
}

// Where the outdoors shows in a room picture, as fractions of it.
function gapOf(img) { const c = canvas(200, 80), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 200, 80); const d = g.getImageData(0, 0, 200, 80).data; let a = 200, b = 0, e = 80, f = 0; for (let y = 0; y < 80; y++) for (let x = 0; x < 200; x++) if (d[(y * 200 + x) * 4 + 3] > 40) { a = Math.min(a, x); b = Math.max(b, x + 1); e = Math.min(e, y); f = Math.max(f, y + 1); } return b > a ? { x: a / 200, y: e / 80, w: (b - a) / 200, h: (f - e) / 80 } : null; }
const flake = canvas(32, 32); { const g = flake.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(236,241,255,1)'); q.addColorStop(.35, 'rgba(226,234,255,.75)'); q.addColorStop(1, 'rgba(210,222,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }
let pane;
// A rendered room with ink people in it.
const pics = {};
export function loadRoom(k) {
  return pics[k] ??= (() => { const p = { tint: {}, info: { glows: [] } }; p.ready = Promise.all([...['now', 'lit', 'out'].map(m => { const i = p[m] = new Image(); i.src = `/rooms/${k}-${m}.webp`; return i.decode(); }), fetch(`/rooms/${k}.json`).then(r => r.json()).then(j => p.info = j)]).then(() => { p.gap = gapOf(p.out); p.ok = true; }); return p; })();
}
const spark = canvas(64, 64); { const g = spark.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,190,90,.95)'); q.addColorStop(.16, 'rgba(255,150,50,.5)'); q.addColorStop(1, 'rgba(255,110,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
export class Room {
  constructor(k, scale) { this.k = k; this.box = boxOf(k); this.pic = loadRoom(k); this.cast = new Scene({ box: this.box, scale, ws: .72, shadow: true, live: (I, e, t, st) => people(I, k, e, t, st) }); }
  // The lit room, warmed to the colour of the year it belongs to.
  lit(era) {
    const p = this.pic; if (!p.ok) return null; if (!p.tint[era]) { const c = p.tint[era] = canvas(p.lit.naturalWidth, p.lit.naturalHeight), g = c.getContext('2d'); g.drawImage(p.lit, 0, 0); g.globalCompositeOperation = 'color'; g.globalAlpha = .34; g.fillStyle = COLOR[era]; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = .55; g.fillRect(0, 0, c.width, c.height); } return p.tint[era];
  }
  // Stretch the ceiling and floor past the edge of the picture, for when the camera is still moving.
  apron(g) { const { x, y, w, h } = this.box, p = this.pic.now; if (!this.pic.ok) return; g.drawImage(p, 0, 0, p.naturalWidth, 2, x, y - 300, w, 301); g.drawImage(p, 0, p.naturalHeight - 2, p.naturalWidth, 2, x, y + h - 1, w, 300); }
  prepare(era, t = 0) { this.lit(era); this.cast.frame(era, t); this.cast.frame('now', t); }
  paint(g, era, t, st = {}, cx = 0, cy = 0, mag = 1) {
    const { x, y, w, h } = this.box, now = era === 'now', pic = now ? this.pic.now : this.lit(era); g.save(); g.translate(cx, cy); g.scale(mag, mag); g.translate(-cx, -cy); g.fillStyle = now ? '#2a1a10' : COLOR[era]; g.fillRect(x, y, w, h); if (this.pic.ok && pic) g.drawImage(pic, x, y, w, h); this.live(g, t, now ? 1 : .7, era); Room.extra?.(g, this.k, era, t);
    this.cast.paint(g, era, t, st); g.restore();
  }
  // What a still picture can't do: snow outside, lights that twinkle, a fire that breathes.
  live(g, t, a, era) {
    const { glows } = this.pic.info, o = this.pic.gap, X = v => this.box.x + this.box.w / 2 + v, Y = v => this.box.y + 284 - v; g.save();
    if (o && this.pic.ok && !(this.k === 'hall' && era === 'now')) { // falling snow, drawn on its own and cut to the glass
      const { x, y, w, h } = this.box, W = o.w * w, H = o.h * h, z = 3, c = pane ??= canvas(8, 8), pw = Math.ceil(W * z), ph = Math.ceil(H * z); if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; } const q = c.getContext('2d'), p = this.pic.out; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, pw, ph);
      const n = Math.round(W * H / 190); for (let i = 0; i < n; i++) { const d = ((i * .7548) % 1) ** 2.2, r = (.55 + d * 1.7) * z, fall = (7 + d * 26) * t, px = ((i * .618 + Math.sin(t * (.3 + d * .5) + i * 2.4) * .025 + t * .006 * (1 + d)) % 1) * 1.1 - .05, py = ((i * .3247 * H * 7 + fall) % (H + 8)) - 4; q.globalAlpha = .75 - d * .4; q.drawImage(flake, px * pw - r, py * z - r, r * 2, r * 2); }
      q.globalAlpha = 1; q.globalCompositeOperation = 'destination-in'; q.drawImage(p, o.x * p.naturalWidth, o.y * p.naturalHeight, o.w * p.naturalWidth, o.h * p.naturalHeight, 0, 0, pw, ph); g.globalAlpha = a; g.drawImage(c, x + o.x * w, y + o.y * h, W, H); g.globalAlpha = 1; }
    g.globalCompositeOperation = 'lighter'; glows.forEach(([x, y, k], i) => { const f = k > 1; g.globalAlpha = a * (f ? .2 + .07 * Math.sin(t * 9) + .06 * Math.sin(t * 13.7 + 1) + .04 * Math.sin(t * 23) : .32 + .3 * Math.sin(t * (.9 + (i % 5) * .22) + i * 2.1)); const r = f ? 74 : 6.5; g.drawImage(spark, X(x) - r, Y(y) - r, r * 2, r * 2); }); g.restore();
  }
}
