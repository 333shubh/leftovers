// Everything outside that moves: wind, trees, smoke, a bird, and whoever is walking by.
import { COLOR, clamp, lerp, easeInOut } from './tokens.js';
import { Ink } from './ink.js';
import { person, hand } from './people.js';
import { GROUND, drawHat } from './props.js';

const W = (t, a, b = 0) => Math.sin(t * a + b), paperOf = e => e === 'now' ? COLOR.paper : COLOR[e];
export const wind = t => .5 * W(t, .62) + .28 * W(t, 1.43, 1) + .55 * Math.max(0, W(t, .31, 2)) ** 3 * (1 + .4 * W(t, 5));
const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.ceil(w), height: Math.ceil(h) });

// ---------- trees: a trunk and four puffy tiers, each on its own hinge ----------
const PARTS = [[-136, 5], [-264, -108], [-348, -206], [-424, -298], [-492, -384]];
function treePart(I, cx, k, m, n, part) {
  I.piece('tree' + cx + n, part); const X = u => cx + u * m * k, Y = v => GROUND + v * k;
  if (!n) { for (const u of [-8, 8]) I.line(X(u), Y(-130), X(u * 1.15), Y(0), { w: 2 }); I.line(X(1), Y(-96), X(2), Y(-14), { w: 1.4 }); return; }
  const tier = (top, h, w, cut) => I.puffs([X(-w * .34), Y(top), .16 * m, X(-w), Y(top + h * .66), -.42 * m, X(-w * .62), Y(top + h * .98), -.34 * m, X(-w * cut), Y(top + h * 1.02), -.3 * m, X(w * .3), Y(top + h * 1.04), -.36 * m, X(w * .66), Y(top + h * .96), -.42 * m, X(w), Y(top + h * .6), .16 * m, X(w * .34), Y(top), 0].map((v, i) => i % 3 === 2 ? -Math.abs(v) * (m > 0 ? 1 : -1) : v), { w: 2.2 });
  const nick = (x, y, s = 1) => { I.curve([X(x), Y(y - 5 * s), X(x + 5 * s), Y(y + 4 * s), X(x + 15 * s), Y(y + 6 * s), X(x + 22 * s), Y(y - 1 * s)], { w: 1.8 }); I.curve([X(x + 22 * s), Y(y - 1 * s), X(x + 28 * s), Y(y + 6 * s), X(x + 37 * s), Y(y + 5 * s)], { w: 1.8 }); };
  if (n === 1) { tier(-250, 128, 112, .16); nick(-52, -178, 1.2); nick(22, -196); }
  if (n === 2) { tier(-336, 116, 94, .2); nick(-44, -270); nick(18, -286, .9); }
  if (n === 3) { tier(-410, 100, 72, .14); nick(-26, -350, .9); }
  if (n === 4) { I.puffs([X(-52), Y(-408), -.42 * m, X(-30), Y(-392), -.36 * m, X(8), Y(-390), -.36 * m, X(34), Y(-394), -.42 * m, X(52), Y(-412), -.2 * m, X(17), Y(-478), -.6 * m, X(-17), Y(-478), -.2 * m, X(-52), Y(-408), 0], { close: true, w: 2.2 }); nick(-16, -430, .75); }
}
const TREES = [{ cx: 122, k: 1, m: 1, ph: 0 }, { cx: 886, k: .94, m: -1, ph: 1.7 }];

// ---------- the bird, who found a paper hat ----------
const PERCH = [[385, 72], [627, 14], [790, 104], [236, 74]];
function bird(I, x, y, f, t, fly, hop, hat) {
  const c = I.ctx; c.save(); c.translate(x, y - hop); c.scale(f, 1); I.piece('bird');
  if (!fly) { I.line(-3, 0, -4, -10, { w: 1.5 }); I.line(4, 0, 4, -10, { w: 1.5 }); }
  const nod = fly ? 0 : W(t, 2.1) > .8 ? 3 : 0;
  I.blob([-19, -26 + nod, -15, -36 + nod, -4, -35, 1, -26, 15, -25, 29, -32 - W(t, 3) * 2, 20, -15, 5, -7, -9, -12], { fill: 'fig', w: 1.8 }); I.poly([-19, -29 + nod, -30, -26 + nod, -19, -22 + nod], { fill: 'ink', w: 1 }); I.dot(-11, -28 + nod, 1.5);
  if (fly) { const u = W(t, 22) * 17; I.blob([-6, -26, 2, -30 - u, 16, -34 - u * 1.3, 14, -24 - u * .3, 6, -18], { fill: 'fig', w: 1.6 }); } else I.curve([0, -20, 9, -14, 18, -20], { w: 1.5 });
  if (hat) drawHat(I, hat, (u, v) => [-9.5 + u * 9.6, -33.5 + nod - v * 14], 1); else I.poly([-18, -34 + nod, -20, -45 + nod, -14, -40 + nod, -9, -48 + nod, -5, -40 + nod, 2, -44 + nod, -1, -34 + nod], { close: true, fill: 'fig', w: 1.4 }); c.restore();
}

// ---------- people (and others) passing ----------
const stride = (t, k = 7, a = 7) => ({ step: W(t, k) * a, near: [-3 - W(t, k) * 5, 14, -2 - W(t, k) * 12, 26], far: [4 + W(t, k) * 5, 14, 5 + W(t, k) * 12, 26] });
const legs4 = (I, x, y, L, t, k, w = 4.5) => [[-13, 0], [-8, 2.2], [9, 3.3], [14, 1]].forEach(([u, p]) => { const s = W(t, k, p) * 6; I.tube([x + u, y - L, x + u + s * .4, y - L * .5, x + u + s, y - 1], w, 'ink'); });
export function dog(I, x, y, t, still, leg) {
  I.piece('dog'); if (still) [[-13, 0], [-8, 0], [9, 0], [14, 0]].forEach(([u], i) => { const up = leg && i === 0; I.tube([x + u, y - 14, x + u - (up ? 7 : 0), y - (up ? 15 : 8), x + u - (up ? 13 : 0), y - (up ? 19 : 1)], 4.5, 'fig'); }); else [[-13, 0], [-8, 2.2], [9, 3.3], [14, 1]].forEach(([u, p]) => { const s = W(t, 11, p) * 6; I.tube([x + u, y - 14, x + u + s * .4, y - 8, x + u + s, y - 1], 4.5, 'fig'); });
  I.curve([x - 18, y - 24, x - 26, y - 32, x - 25 + W(t, 14) * 5, y - 40], { w: 3.4 }); I.blob([x - 20, y - 26, x - 12, y - 32, x + 12, y - 31, x + 20, y - 26, x + 17, y - 13, x - 17, y - 13], { fill: 'fig', tex: 'stripe', w: 1.8 });
  const n = still && !leg ? 9 : 0; I.blob([x + 15, y - 30 + n, x + 16, y - 43 + n, x + 27, y - 46 + n, x + 41, y - 36 + n, x + 40, y - 31 + n, x + 25, y - 27 + n], { fill: 'fig', w: 1.8 }); I.blob([x + 17, y - 43 + n, x + 10, y - 38 + n, x + 12, y - 27 + n, x + 19, y - 32 + n], { fill: 'ink', w: 1 }); I.dot(x + 40, y - 35 + n, 2.4); I.dot(x + 28, y - 39 + n, 1.4);
}
const box = (I, x, y, w, h, tex) => { I.rect(x - w / 2, y - h, w, h, { fill: 'fig', tex, w: 1.7 }); I.line(x, y - h, x, y, { w: 2.6 }); I.curve([x, y - h, x - 6, y - h - 6, x - 1, y - h - 1, x + 6, y - h - 6, x, y - h], { w: 1.5 }); };
// Each act draws itself walking right, feet at (0, 0).
export const ACTS = {
  dog: { v: 58, w: [-60, 110], stop: true, draw(I, t, still) { const s = still ? { near: [6, 10, 14, 6], far: [4, 15, 6, 27] } : { ...stride(t), near: [8, 10, 17, 8] }; person(I, { name: 'walker', x: 0, y: 0, h: 124, hair: 'bun', top: 'ink', bot: 'fig', mouth: still ? 'flat' : 'smile', look: still ? -2 : 0, eyes: still && t % 2 > 1.4 ? 'shut' : 'open', ...s }); I.piece('lead'); I.curve([21, -60, 44, still ? -36 : -44, 66, -32], { w: 1.5 }); dog(I, 76, 0, t, still, still && t % 5 > 2); } },
  tree: { v: 46, w: [-170, 40], draw(I, t) { // the tree that was so important last week
    I.piece('oldtree'); const j = W(t, 9) * 1.5; I.tube([-12, -46, -30, -34 + j, -46, -26 + j], 5, 'fig'); I.poly([-44, -25 + j, -58, -48 + j, -62, -36 + j, -84, -50 + j, -86, -35 + j, -112, -44 + j, -112, -30 + j, -154, -17, -112, -9, -114, -2, -88, -5, -84, 1, -64, -4, -58, 1], { close: true, fill: 'fig', w: 2 }); for (const [a, b] of [[-68, -26], [-92, -20], [-78, -12], [-108, -24], [-124, -17]]) I.line(a, b + j, a - 9, b + 4 + j, { w: 1.5 }); I.oval(-98, -31 + j, 5.5, 5.5, { fill: 'ink', w: 1 });
    for (let i = 0; i < 7; i++) { const u = (t * .9 + i / 7) % 1; I.line(-140 - i * 4 - u * 16, -6 + u * 5, -145 - i * 4 - u * 16, -5 + u * 6, { w: 1.4 }); }
    person(I, { name: 'dragger', x: 0, y: 0, h: 128, hair: 'short', beard: 'ink', topTex: 'check', mouth: 'flat', brow: .7, lean: 7, ...stride(t, 5.4, 8), near: [-9, 9, -14, 22], far: [-7, 9, -12, 21] }); } },
  sled: { v: 74, w: [-130, 40], draw(I, t) { const b = Math.abs(W(t, 6)) * 2; I.piece('sled'); I.curve([-106, -4, -60, -4, -50, -8, -46, -18], { w: 3 }); I.line(-104, -13, -52, -13, { w: 3 }); for (const x of [-96, -64]) I.line(x, -12, x, -5, { w: 2 }); I.curve([-47, -16, -26, -28, -12, -50], { w: 1.5 }); person(I, { name: 'sledkid', x: -88, y: 4 - b, h: 74, headK: 1.45, sit: true, hair: 'pony', topTex: 'stripe', mouth: 'laugh', eyes: 'happy', near: [-5, -9, -9 + W(t, 8) * 3, -23], far: [9, -9, 14 + W(t, 8) * 3, -23] }); person(I, { name: 'puller', x: 0, y: 0, h: 128, hair: 'curly', top: 'ink', bot: 'fig', mouth: 'grin', lean: 6, ...stride(t, 7, 8), near: [-6, 10, -10, 20] }); } },
  gifts: { v: 50, w: [-40, 60], draw(I, t) { const s = stride(t, 6.6, 6), q = W(t, 3.1) * 4; person(I, { name: 'returns', x: 0, y: 0, h: 126, hair: 'long', topTex: 'dots', mouth: 'o', brow: 1, step: s.step, near: null, far: [10, 10, 20, 12] }); I.piece('boxes'); box(I, 25, -46, 34, 20); box(I, 26 + q * .5, -66, 28, 16, 'stripe'); box(I, 24 + q * 1.3, -82, 32, 13); box(I, 26 + q * 2.4, -95, 18, 14, 'dots'); I.piece('arm'); I.tube([-5, -84, 2, -62, 16, -54], 10, 'fig'); hand(I, 16, -54, 0, 6.5, 1); } },
  fox: { v: 128, w: [-60, 60], draw(I, t) { const b = Math.abs(W(t, 12)) * 3; I.piece('fox'); legs4(I, 0, 0, 15, t, 13, 4); I.blob([-18, -22 - b, -34, -34 - b + W(t, 6) * 4, -56, -28 + W(t, 6) * 5, -46, -16, -30, -14 - b], { fill: 'fig', w: 1.9 }); I.blob([-56, -28 + W(t, 6) * 5, -48, -30 + W(t, 6) * 4, -44, -20, -48, -17], { fill: 'ink', w: 1 }); I.blob([-22, -24 - b, -8, -31 - b, 14, -30 - b, 20, -22 - b, 14, -13 - b, -18, -13 - b], { fill: 'fig', w: 1.9 }); I.blob([12, -27 - b, 14, -43 - b, 19, -53 - b, 23, -43 - b, 30, -52 - b, 31, -40 - b, 47, -29 - b, 32, -23 - b, 18, -21 - b], { fill: 'fig', w: 1.9 }); I.dot(46, -30 - b, 2.4); I.oval(28, -35 - b, 1.5, 2.6, { fill: 'ink', w: 1 }); I.blob([32, -26 - b, 40, -31 - b, 54, -24 - b, 56, -14 - b, 46, -10 - b, 37, -17 - b], { fill: 'fig', w: 1.9 }); I.tube([36, -24 - b, 28, -21 - b, 24, -17 - b], 4, 'fig'); for (const d of [0, 5]) I.line(44 + d, -20 - b, 49 + d, -17 - b, { w: 1.3 }); } },
  jog: { v: 104, w: [-50, 40], draw(I, t) { const s = stride(t, 11, 12); person(I, { name: 'jogger', x: 0, y: -Math.abs(W(t, 11)) * 5, h: 124, hair: 'flop', topTex: 'stripe', mouth: 'o', brow: 1, lean: 8, step: s.step, near: [-8, 9, 2 - W(t, 11) * 9, 13], far: [8, 9, 16 + W(t, 11) * 9, 10] }); I.piece('sweat'); for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; I.oval(-12 - u * 22, -116 - 10 * Math.sin(u * 3) + i * 5, 2, 3, { fill: 'fig', w: 1.2 }); } } },
};
const ORDER = ['dog', 'sled', 'fox', 'tree', 'jog', 'gifts'];

export class Outdoors {
  constructor(scale, calm) { this.scale = scale; this.calm = calm; this.sprites = {}; this.jolt = [0, 0]; this.fall = []; this.puffs = []; this.walk = null; this.n = 0; this.wait = 1.2; this.t = 0; this.b = { at: 0, to: 0, u: 1, next: 5 }; }
  sprite(era, i, n, v) { return this.sprites[[era, i, n, v, Ink.dye['tree' + i]]] ??= (() => { const { cx, k, m } = TREES[i], [a, b] = PARTS[n], s = this.scale, x = cx - 132, y = GROUND + a * k - 4, c = mk(264 * s, ((b - a) * k + 8) * s), g = c.getContext('2d'); g.setTransform(s, 0, 0, s, -x * s, -y * s); treePart(new Ink(g, { paper: paperOf(era), boil: v }), cx, k, m, n, 'tree' + i); return Object.assign(c, { ox: x, oy: y }); })(); }
  shake(i) { this.jolt[i] = 1; this._drop(i, 16); }
  _drop(i, n) { const { cx, k } = TREES[i]; while (n-- && this.fall.length < 70) { const h = Math.random(), w = (112 - 66 * h) * k; this.fall.push({ x: cx + (Math.random() * 2 - 1) * w, y: GROUND - (130 + h * 300) * k, vx: (Math.random() - .5) * 40, vy: Math.random() * 30, r: 2.5 + Math.random() * 5 }); } }
  scare() { if (this.b.u >= 1) this.b.next = 0; }
  birdAt() { return PERCH[this.b.at]; }
  hit(x, y) { const [bx, by] = this.birdAt(); if (this.b.u >= 1 && Math.hypot(x - bx, y - by + 24) < 30) return 'bird'; const i = TREES.findIndex(({ cx, k }) => { const h = (GROUND - y) / k; return h > 120 && h < 480 && Math.abs(x - cx) < (125 - (h - 120) * .22) * k; }); return i < 0 ? null : i; }
  step(dt, span, walking = true) {
    if (this.calm) return; const t = this.t += dt; this.jolt = this.jolt.map(j => j * .16 ** dt);
    if (wind(t) > .82 && t > (this.gust || 0)) { this.gust = t + 4; this._drop(Math.random() > .5 ? 1 : 0, 5); }
    this.fall = this.fall.filter(p => { p.vy += 330 * dt; p.vx += wind(t) * 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < GROUND + 4) return true; for (const d of [-1, 1]) this.puffs.push({ x: p.x, y: GROUND, d, a: 0, r: p.r * .55 }); return false; });
    this.puffs = this.puffs.filter(p => (p.a += dt) < .4);
    const b = this.b; if (b.u < 1) { b.u = Math.min(1, b.u + dt / 1.9); if (b.u >= 1) { b.at = b.to; b.next = t + 6 + Math.random() * 6; } } else if (t > b.next) { do b.to = Math.floor(Math.random() * PERCH.length); while (b.to === b.at); b.u = 0; }
    const w = this.walk; if (w) { w.t += dt; if (w.hold > 0) w.hold -= dt; else { const x = w.x; w.x += w.f * w.act.v * dt; for (const { cx } of TREES) if (w.act.stop && !w.did && (x + 90 * w.f - cx) * (w.x + 90 * w.f - cx) <= 0) { w.did = true; w.hold = 5; } } if (w.f > 0 ? w.x > span[1] + 180 : w.x < span[0] - 180) { this.walk = null; this.wait = 2.5 + Math.random() * 3; } }
    else if (walking && (this.wait -= dt) < 0) { const f = Math.random() > .5 ? 1 : -1, act = ACTS[ORDER[this.n++ % ORDER.length]]; this.walk = { act, f, x: f > 0 ? span[0] - 150 : span[1] + 150, t: 0, hold: 0, q: -1, c: mk((act.w[1] - act.w[0] + 24) * this.scale, 172 * this.scale) }; }
  }
  trees(g, era) {
    const t = this.t, v = Math.floor(t * 3) % 2;
    TREES.forEach(({ cx, k, ph }, i) => { const a = this.calm ? 0 : wind(t - ph * .4) * .03 + this.jolt[i] * Math.sin(t * 27) * .035;
      PARTS.forEach(([lo, hi], n) => { const s = this.sprite(era, i, n, v), h = -hi * k, lag = this.calm ? 0 : a * (.85 + .15 * Math.sin(t * 1.9 - n * .7)), dx = lag * h * h / 420, y = GROUND - h; g.save(); g.translate(cx + dx, y); g.rotate(n ? lag * (.35 + h / 330) : 0); g.translate(-cx, -y); g.drawImage(s, s.ox, s.oy, s.width / this.scale, s.height / this.scale); g.restore(); }); });
  }
  // Smoke, bird and falling snow. fill is the paper colour of the year being drawn.
  air(g, era) {
    const t = this.t, fill = paperOf(era), I = new Ink(g, { paper: fill, boil: Math.floor(t * 8) % 3 }); g.lineWidth = 1.7; g.strokeStyle = COLOR.ink; g.fillStyle = fill;
    for (let i = 0; i < 6; i++) { const u = (t * .17 + i / 6) % 1, r = (3 + u * 13) * Math.min(1, (1 - u) * 3.2), x = 627 + (18 + 46 * wind(t - 1)) * u * u * 1.6 + Math.sin(u * 8 + i) * 4, y = 10 - u * 92; if (r < .6) continue; g.beginPath(); g.ellipse(x, y, r * 1.15, r, .2, 0, 7); g.fill(); g.stroke(); }
    const b = this.b; if (b.u < 1) { const e = easeInOut(b.u), [x0, y0] = PERCH[b.at], [x1, y1] = PERCH[b.to]; bird(I, lerp(x0, x1, e), lerp(y0, y1, e) - Math.sin(e * Math.PI) * 58, x1 > x0 ? -1 : 1, t, true, 0, era === 'next' && this.hat); } else { const [x, y] = PERCH[b.at], h = t % 4.2; bird(I, x + (h < .5 ? Math.sin(h * 6.28) * 5 : 0), y, Math.floor(t / 4.2) % 3 ? 1 : -1, t, false, h < .5 ? Math.abs(Math.sin(h * 12.6)) * 6 : 0, era === 'next' && this.hat); }
    for (const p of this.fall) { g.beginPath(); g.ellipse(p.x, p.y, p.r, p.r * .86, .4, 0, 7); g.fill(); g.stroke(); } for (const p of this.puffs) { const u = p.a / .4; g.globalAlpha = 1 - u; g.beginPath(); g.arc(p.x + p.d * u * 13, p.y - Math.sin(u * 3.1) * 7, p.r, 0, 7); g.fill(); g.stroke(); } g.globalAlpha = 1;
  }
  walkers(g) {
    const w = this.walk; if (!w) return; const s = this.scale, x0 = w.act.w[0] - 12, q = Math.floor(w.t * 12);
    if (q !== w.q) { w.q = q; const c = w.c.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w.c.width, w.c.height); c.setTransform(s, 0, 0, s, -x0 * s, 162 * s); w.act.draw(new Ink(c, { boil: q % 3 }), q / 12, w.hold > 0); }
    g.save(); g.translate(w.x, GROUND + 15); g.scale(w.f, 1); g.drawImage(w.c, x0, -162, w.c.width / s, w.c.height / s); g.restore();
  }
}
