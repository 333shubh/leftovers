// The front of the house. Every curtained window is a way in.
import { head, hand, person, cat } from './people.js';
import { town } from './rooms.js';
import { Ink } from './ink.js';
import { PARTS } from './parts.js';
import { GROUND, lobes, drips, brick, sill, clockFace, bauble } from './props.js';

export const STREET = { x: -8, y: -22, w: 1030, h: 640 };
const Ww = 58, Wh = 88, C = [383, 471, 559], R = [135, 270, 405];
// Order matters: it is the order the lights go out.
export const WINDOWS = {
  bath:    { x: C[2], y: R[0], room: 'bath' },
  kids:    { x: C[0], y: R[1], room: 'kids' },
  bed:     { x: C[0], y: R[0], room: 'bed' },
  attic:   { x: C[2], y: R[1], room: null },
  gran:    { x: C[1], y: R[1], room: null },
  cat:     { x: C[1], y: R[0], room: null },
  kitchen: { x: C[2], y: R[2], room: 'kitchen' },
  living:  { x: C[0], y: R[2], room: 'living' },
};
for (const k in WINDOWS) Object.assign(WINDOWS[k], { w: Ww, h: Wh });
export const DOORWAY = { x: 463, y: 418, w: 74, h: 128, room: 'hall' };
// The neighbours who are up.
export const NEXTDOOR = [[254, 344, 52, 84], [254, 206, 52, 84], [690, 428, 48, 88], [766, 288, 48, 88], [718, 144, 32, 68]];
// Two of them will let you in.
export const NEIGHBOURS = { left: { x: 254, y: 344, w: 52, h: 84 }, right: { x: 718, y: 144, w: 32, h: 68 } };
export const CLOCK = { x: 500, y: 50, r: 19 };

const keystone = (I, x, y, w) => { const c = x + w / 2, k = w * .19;
  I.poly([x - 6, y, x - 10, y - 8, x - 4, y - 8, x - 7, y - 16, c - k, y - 16], { w: 1.7 }); I.poly([x + w + 6, y, x + w + 10, y - 8, x + w + 4, y - 8, x + w + 7, y - 16, c + k, y - 16], { w: 1.7 });
  I.poly([c - k * 1.4, y - 21, c + k * 1.4, y - 21, c + k * .8, y + 1, c - k * .8, y + 1], { close: true, fill: 'paper', w: 1.7 }); };
const panes = (I, x, y, w, h) => { I.plain(() => I.rect(x, y, w, h, { w: 1.6 })); I.line(x + w / 2, y + 2, x + w / 2, y + h - 2, { w: 1.6 }); I.line(x + 2, y + h / 2, x + w - 2, y + h / 2, { w: 1.6 }); };
const flatTop = (I, x, y, w) => { I.poly([x - 6, y - 10, x + w + 6, y - 10, x + w + 4, y, x - 4, y], { close: true, fill: 'paper', w: 1.6 }); lobes(I, x - 4, x + w + 4, y - 10, 8, 3, { w: 1.6 }); };
const archTop = (I, x, y, w) => { const c = x + w / 2, arc = (a, b, o) => { const p = []; for (let i = 0; i <= 8; i++) { const q = Math.PI * (1 - i / 8); p.push(c + Math.cos(q) * a, y + 6 - Math.sin(q) * b); } I.shape(p, o); }; arc(w / 2 + 11, 27, { fill: 'paper', w: 1.6 }); arc(w / 2 + 1, 15, { w: 1.6 }); I.line(x - 11, y + 6, x - 1, y + 7, { w: 1.6 }); I.line(x + w + 11, y + 6, x + w + 1, y + 7, { w: 1.6 }); lobes(I, x - 5, x + w + 5, y - 11, 13, 3, { w: 1.6 }); };
const bracket = (I, x, y, h) => { I.curve([x, y, x, y + h * .78, x + 5, y + h, x + 14, y + h * .9, x + 17, y + h * .7, x + 17, y], { fill: 'paper', w: 1.6 }); I.curve([x + 11, y + 7, x + 5, y + h * .22, x + 12, y + h * .4, x + 5, y + h * .6, x + 10, y + h * .78], { w: 1.4 }); };
const scales = (I, x, y, w, rows, n, name) => { I.piece('sc' + name, 'roof'); const s = w / n; for (let r = 0; r < rows; r++) { const off = r % 2 ? s / 2 : 0, m = n - (r % 2), skip = (r * 7 + n) % (m + 1); for (let i = 0; i < m; i++) { if (i === skip && r % 3 === 1) continue; const a = x + off + i * s, b = y + r * 14; const p = []; for (let k = 0; k <= 6; k++) { const q = Math.PI * k / 6; p.push(a + s / 2 - Math.cos(q) * s * .5, b + Math.sin(q) * s * .42); } I.shape(p, { w: 1.5 }); } } };
const railing = (I, x0, x1, h = 52) => { for (let x = x0 + 5; x < x1; x += 11) { I.line(x, GROUND - h, x, GROUND, { w: 1.6 }); I.dot(x, GROUND - h - 3, 2.3); } I.line(x0, GROUND - h + 8, x1, GROUND - h + 8, { w: 1.6 }); I.line(x0, GROUND - h + 13, x1, GROUND - h + 13, { w: 1.6 }); };

export function streetBack(I, era) {
  const now = era === 'now';
  // ---------- left neighbour: brownstone ----------
  I.piece('left', 'left'); I.rect(128, 128, 214, 472, { w: 1.9 });
  for (const y of [206, 344, 482]) for (const x of [156, 254]) { I.piece('lw' + x + y, 'leftTrim'); panes(I, x, y, 52, 84); archTop(I, x, y, 52); sill(I, x, y + 84, 52); }
  for (const [x, y] of [[218, 250], [228, 261], [314, 380], [220, 520]]) { I.part = 'left'; brick(I, x, y, 24, 10); }
  I.piece('lcor', 'leftTrim'); I.rect(112, 96, 238, 13, { w: 1.9 }); I.rect(118, 109, 226, 8, { w: 1.6 }); for (const x of [126, 192, 258, 318]) bracket(I, x, 117, 48);
  lobes(I, 116, 226, 96, 23, 4); lobes(I, 238, 296, 96, 17, 2); lobes(I, 303, 348, 96, 13, 2);

  // ---------- right neighbour: slate roof and dormers ----------
  I.piece('right', 'right'); I.rect(658, 236, 234, 364, { w: 1.9 }); I.part = 'roof'; I.rect(658, 118, 234, 106, { w: 1.9 });
  scales(I, 661, 126, 42, 7, 2, 'a'); scales(I, 764, 126, 42, 7, 2, 'b'); scales(I, 850, 126, 40, 7, 2, 'c');
  for (const x of [708, 806]) { I.piece('dorm' + x, 'right'); I.rect(x, 128, 52, 92, { w: 1.7 }); panes(I, x + 10, 144, 32, 68); I.part = 'rightTrim'; I.poly([x - 11, 132, x + 26, 101, x + 63, 132, x + 57, 139, x + 26, 113, x - 5, 139], { close: true, fill: 'paper', w: 1.7 }); lobes(I, x - 8, x + 60, 113, 17, 3); }
  lobes(I, 661, 696, 118, 12, 2); lobes(I, 768, 796, 118, 11, 2);
  I.piece('rgut', 'rightTrim'); I.rect(652, 224, 244, 11, { w: 1.7 }); drips(I, 662, 235, [[17, 21], [19, 13]]); drips(I, 742, 235, [[20, 17]]); drips(I, 822, 235, [[18, 19], [14, 11]]);
  for (const y of [288, 428]) for (const x of [690, 766, 842]) { I.piece('rw' + x + y, 'rightTrim'); panes(I, x, y, 48, 88); flatTop(I, x, y, 48); sill(I, x, y + 88, 48); }
  for (const [x, y] of [[743, 330], [820, 470], [662, 270]]) { I.part = 'right'; brick(I, x, y, 19, 9); }
  I.piece('wallR', 'garden'); I.rect(664, 548, 112, 52, { w: 1.8 }); lobes(I, 670, 726, 548, 26, 2); lobes(I, 730, 770, 548, 18, 2); I.rect(776, 540, 16, 60, { w: 1.8 }); I.oval(784, 534, 10, 6, { w: 1.7 });

  // ---------- our house ----------
  I.piece('house', 'wall'); I.rect(346, 96, 308, 504, { w: 2 });
  // a curly gable with the clock in it
  I.piece('gable', 'gable'); I.puffs([392, 88, .3, 416, 62, 0, 424, 62, .32, 452, 30, 0, 459, 30, .5, 541, 30, 0, 548, 30, .32, 576, 62, 0, 584, 62, .3, 608, 88, 0], { w: 2 });
  I.puffs([408, 88, .28, 425, 70, 0, 434, 70, .3, 460, 38, 0, 466, 38, .46, 534, 38, 0, 540, 38, .3, 566, 70, 0, 575, 70, .28, 592, 88, 0], { w: 1.5 });
  I.curve([428, 80, 440, 84, 448, 76, 440, 70, 436, 77], { w: 1.4 }); I.curve([572, 80, 560, 84, 552, 76, 560, 70, 564, 77], { w: 1.4 });
  lobes(I, 455, 545, 30, 27, 3, { fill: null, stroke: false });
  I.piece('gsnow'); I.puffs([448, 34, .5, 468, 16, .42, 498, 4, .42, 530, 14, .5, 552, 34, .16, 500, 18, .16, 448, 34, 0], { close: true, w: 1.9 }); lobes(I, 396, 424, 66, 11, 2); lobes(I, 576, 604, 66, 11, 2);
  I.piece('cor', 'trim'); I.rect(336, 88, 328, 9, { w: 1.9 }); I.rect(342, 97, 316, 7, { w: 1.6 }); for (let i = 0; i < 24; i++) if (![3, 4, 13, 20].includes(i)) I.line(352 + i * 12.6, 109, 355 + i * 12.6, 114, { w: 2.2 });
  drips(I, 386, 104, [[15, 16], [12, 9]]); drips(I, 512, 104, [[17, 14]]); drips(I, 600, 104, [[12, 8], [14, 15]]); lobes(I, 340, 392, 88, 15, 3); lobes(I, 610, 660, 88, 15, 3);
  // chimney
  I.piece('chim', 'chimney'); I.rect(612, 22, 30, 54, { w: 1.8 }); I.rect(607, 14, 40, 9, { w: 1.7 }); brick(I, 617, 34, 13, 7); brick(I, 626, 48, 13, 7);
  for (const [x, y] of [[350, 330], [350, 341], [631, 226], [446, 182], [534, 318], [631, 500]]) { I.piece('b' + x + y, 'wall'); brick(I, x, y, 18, 9); }
  for (const k in WINDOWS) { const { x, y, w, h } = WINDOWS[k]; I.piece('ow' + k, 'trim'); keystone(I, x, y, w); }

  // porch: little roof, lantern, steps, railings
  const D = DOORWAY; I.piece('porch', 'trim');
  I.rect(D.x - 12, D.y - 6, 10, D.h + 6, { w: 1.7 }); I.rect(D.x + D.w + 2, D.y - 6, 10, D.h + 6, { w: 1.7 });
  I.poly([D.x - 24, D.y - 6, D.x + D.w + 24, D.y - 6, D.x + D.w + 18, D.y - 16, D.x - 18, D.y - 16], { close: true, fill: 'paper', w: 1.8 }); lobes(I, D.x - 18, D.x + D.w + 18, D.y - 16, 18, 4);
  I.part = 'steps'; for (let i = 0; i < 4; i++) I.rect(D.x - 14 - i * 5, D.y + D.h + i * 13.5, D.w + 28 + i * 10, 13.5, { w: 1.8 });
  for (const f of [1, -1]) { const X = u => 500 + f * u; I.curve([X(50), D.y + D.h - 30, X(62), D.y + D.h - 32, X(68), D.y + D.h - 8, X(78), D.y + D.h + 14, X(76), D.y + D.h + 20], { w: 3.4 }); I.dot(X(76), D.y + D.h + 18, 4.2); I.line(X(75), D.y + D.h + 18, X(75), GROUND, { w: 2.6 }); I.line(X(52), D.y + D.h - 28, X(52), D.y + D.h + 4, { w: 2.4 }); }
  I.piece('hedge'); lobes(I, 354, 418, GROUND - 52, 24, 2); lobes(I, 582, 646, GROUND - 52, 24, 2); I.piece('rail'); railing(I, 350, 420); railing(I, 580, 650);

  if (now) { for (const k in WINDOWS) if (WINDOWS[k].room) curtained(I, k, 0); streetDoor(I, 0); }

  // ---------- the pavement ----------
  I.piece('ground'); I.line(96, GROUND, 912, GROUND, { w: 2.2 });
  for (const x of [88, 854]) { I.piece('guard' + x); I.rect(x - 4, 586, 76, 14, { w: 1.8 }); for (let i = 0; i < 6; i++) I.line(x + 4 + i * 12, 556, x + 4 + i * 12, 586, { w: 1.7 }); I.line(x - 2, 564, x + 70, 564, { w: 1.8 }); }
}

// Curtains: o = 0 shut, 1 parted, 2 gone.
export function curtain(I, x, y, w, h, o, t = 0) {
  const m = y + h * .5; if (o >= 2) return;
  for (const f of [1, -1]) {
    const X = u => f > 0 ? x + 1 + u * w / 2 : x + w - 1 - u * w / 2, a = 1 - Math.max(0, o - 1) * 1.02 - o * .12, b = Math.max(-.02, .98 - o * .8 + (o > .9 ? Math.sin(t * 7 + f) * .05 : 0)), c = .8 * Math.max(0, a);
    I.part = 'curtain'; I.poly([X(0), y + 2, X(Math.max(0, a)), y + 2, X(Math.max(0, b + (a - b) * .4)), y + h * .26, X(Math.max(0, b)), m - 3, X(Math.max(0, b)), m + 3, X(Math.max(0, b + (a - b) * .4)), y + h * .74, X(Math.max(0, a)), y + h - 1, X(0), y + h - 1], { close: true, fill: 'paper', tex: 'stipple', w: 1.5 });
    if (c > .15) for (const q of [.3, .66]) { I.line(X(c * q), y + 5, X(b * q), y + h * .36, { w: 2.1 }); I.line(X(b * q), y + h * .62, X(c * q * 1.05), y + h - 5, { w: 2.1 }); }
    I.part = null; I.line(X(0), m - 3, X(Math.max(0, b)), m - 3, { w: 1.6 }); I.line(X(0), m + 3, X(Math.max(0, b)), m + 3, { w: 1.6 });
  }
}

// The two halves of a window (or a door), on hinges. a = 0 shut, 1 wide open.
// Windows swing out towards you; the front door swings in.
export function leaves(I, { x, y, w, h }, a, { door = false } = {}) {
  const c = I.ctx, th = a * (door ? 1.45 : 2.05), cos = Math.cos(th), dep = Math.sin(th) * w / 2, cy = y + h / 2;
  for (const f of [1, -1]) {
    const hx = f > 0 ? x : x + w, d = door ? -dep : dep, P = (u, v) => { const k = 1 + d * u / (door ? 170 : 105); return [hx + f * u * w / 2 * cos, cy + (v - .5) * h * k]; }, R = (u0, v0, u1, v1) => [...P(u0, v0), ...P(u1, v0), ...P(u1, v1), ...P(u0, v1)];
    if (door) { I.part = 'door'; I.poly(R(0, 0, 1, 1), { close: true, fill: 'paper', w: 2 }); I.poly(R(.2, .1, .8, .46), { close: true, w: 1.6 }); I.poly(R(.2, .57, .8, .9), { close: true, w: 1.6 }); const [kx, ky] = P(.88, .53); I.part = null; I.oval(kx, ky, 2.4 * Math.abs(cos) + .6, 2.8, { fill: 'paper', w: 1.5 }); continue; }
    if (a > .02) { c.save(); c.globalAlpha = .34; I.poly(R(.08, .04, .92, .96), { close: true, fill: 'paper', stroke: false }); c.restore(); }
    const m = .09, n = .045; I.poly(R(0, 0, 1, 1), { close: true, w: 1.8 }); if (a > .02) I.poly(R(m, n, 1 - m, 1 - n), { close: true, w: 1.2 }); I.line(...P(a > .02 ? m : 0, .5), ...P(a > .02 ? 1 - m : 1, .5), { w: 1.6 });
    if (a > .1) for (const q of [.3, .46]) I.line(...P(q, .14), ...P(q - .12, .3), { w: 1.2 });
  }
}

const inWindow = (I, k, fill, fn) => { const { x, y, w, h } = WINDOWS[k], c = I.ctx; I.piece('in' + k); I.rect(x, y, w, h, { fill, w: 1.8 }); c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); fn(x + w / 2, y + h, x, y); c.restore(); I.piece('sill' + k, 'trim'); sill(I, x, y + h, w); };

// Who you see through each window. Big heads, close to the glass.
function guests(I, k, next, t, W) {
  const bust = (o) => person(I, { h: 178, hide: true, near: null, far: null, ...o });
  inWindow(I, k, 'paper', (cx, b, x, y) => {
    if (k === 'bed') { const j = Math.abs(W(4.6)) * 20; person(I, { name: 'wjump', x: cx + 2, y: b + 22 - j, h: next ? 122 : 112, headK: 1.35, hair: 'curly', top: 'fig', topTex: 'stripe', near: [-9, -8, -15, -22], far: [9, -8, 15, -22], mouth: 'laugh', eyes: 'happy' }); }
    if (k === 'cat') { bust({ name: 'wsing', x: cx - 10, y: b + 98, hair: 'long', topTex: 'dots', mouth: 'laugh', eyes: 'shut', lean: W(3) * 5 }); bust({ name: 'wsing2', x: cx + 17, y: b + 104, f: -1, side: true, hair: 'short', top: 'ink', mouth: 'o', lean: W(3) * -4 }); }
    if (k === 'bath') bust({ name: 'wteeth', x: cx - 2, y: b + 92, hair: 'bun', topTex: 'check', glasses: true, mouth: 'o', near: [10, 4, 17 + W(12) * 1.5, -9] });
    if (k === 'kids') { bust({ name: 'wk1', x: cx - 13, y: b + 38, h: next ? 128 : 112, headK: 1.3, hair: 'flop', topTex: 'stripe', mouth: 'grin', look: W(2), hat: true }); bust({ name: 'wk2', x: cx + 16, y: b + 30 + W(5) * 3, h: next ? 114 : 98, f: -1, headK: 1.35, hair: 'pony', top: 'ink', mouth: 'laugh' }); }
    if (k === 'gran') bust({ name: 'wgran', x: cx - 3, y: b + 92, hair: 'granny', glasses: true, top: 'ink', mouth: 'laugh', near: [10, -2, 18 + W(6) * 4, -20] });
    if (k === 'attic') { bust({ name: 'wdance', x: cx - 9 + W(3) * 6, y: b + 96, hair: 'curly', top: 'ink', eyes: 'happy', mouth: 'grin', near: [11, -4, 22, -15 + W(3) * 5] }); if (next) bust({ name: 'wnew', x: cx + 17 + W(3) * 5, y: b + 100, f: -1, hair: 'bob', topTex: 'stripe', eyes: 'happy', mouth: 'smile' }); }
    if (k === 'kitchen') { for (let i = 0; i < 4; i++) { const u = (t * .4 + i / 4) % 1; I.oval(cx + 12 + Math.sin(u * 6 + i) * 8, b - 30 - u * 66, 5 + u * 9, 4 + u * 8, { fill: i % 2 ? 'fig' : 'ink', w: 1.4 }); } bust({ name: 'wcook', x: cx - 9, y: b + 94, hair: 'short', beard: 'ink', topTex: 'stripe', mouth: 'o', brow: 1, near: [12, 0, 24, -8 + W(12) * 5] }); }
    if (k === 'living') { bust({ name: 'wuncle', x: cx - 6, y: b + 92, hair: 'bald', tash: true, topTex: 'check', eyes: 'shut', mouth: 'grin', hat: next ? undefined : 'stripe', lean: W(2) * 3 }); if (next) { head(I, cx + 19, b - 18, 10, { f: -1, hair: 'baby', eyes: 'happy', mouth: 'laugh', hat: 'stripe' }); } bauble(I, cx + 18, y + 16 + W(2) * 2, 5); }
  });
}

// One window with its curtains, drawn straight onto the page while it moves.
export function curtained(I, k, o, a = 0) { if (NEIGHBOURS[k]) { if (a > .01) { I.piece('leaf' + k); leaves(I, NEIGHBOURS[k], a); } return; } const q = WINDOWS[k]; I.piece('cw' + k); I.rect(q.x, q.y, q.w, q.h, { w: 1.8 }); curtain(I, q.x, q.y, q.w, q.h, o); I.piece('leaf' + k); leaves(I, q, a); I.piece('sill' + k, 'trim'); sill(I, q.x, q.y + q.h, q.w); I.part = null; }

export function streetDoor(I, open, era = 'now', see = false) {
  const { x, y, w, h } = DOORWAY; I.piece('sdoor'); I.rect(x, y, w, h, { fill: see ? null : open > .02 && era === 'now' ? 'ink' : 'paper', w: 2 });
  const lx = x + w / 2; for (const f of [1, -1]) { const d = w / 2 * (1 - open * .82), X = u => f > 0 ? x + u * d : x + w - u * d, sk = open * 7, Y = (v, u) => y + v * h + (v - .5) * 2 * sk * u;
    I.part = 'door'; I.poly([X(0), Y(0, 0), X(1), Y(0, 1), X(1), Y(1, 1), X(0), Y(1, 0)], { close: true, fill: 'paper', w: 2 });
    I.puffs([X(.2), Y(.3, .2), 0, X(.2), Y(.14, .2), .62 * (f > 0 ? 1 : -1), X(.8), Y(.14, .8), 0, X(.8), Y(.46, .8), 0, X(.2), Y(.46, .2), 0], { close: true, w: 1.6 }); I.poly([X(.2), Y(.58, .2), X(.8), Y(.58, .8), X(.8), Y(.9, .8), X(.2), Y(.9, .2)], { close: true, w: 1.6 }); I.part = null; I.oval(X(.88), Y(.53, .9), 2.6, 2.8, { fill: 'paper', w: 1.5 }); }
  if (open < .3) { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; I.oval(lx + Math.cos(a) * 12, y + 34 + Math.sin(a) * 12, 5, 4.4, { w: 1.5 }); } I.poly([lx - 8, y + 53, lx, y + 47, lx + 8, y + 53, lx, y + 50], { close: true, fill: 'ink', w: 1 }); }
}

// The parts redrawn eight times a second.
export function streetLive(I, era, t, st = {}) {
  const W = (a, b = 0) => Math.sin(t * a + b), next = era === 'next';
  for (const k in WINDOWS) {
    if (era !== 'now') { guests(I, k, next, t, W); continue; }
    if (k === 'gran') inWindow(I, k, 'paper', (cx, b, x, y) => { // still up, washing the last cup
      I.line(x + 4, y + 45, x + 14, y + 45, { w: 1.6 }); person(I, { name: 'gran', x: cx + 4, y: b + 88, h: 178, hide: true, far: null, near: [9, 10, 17, 3 + W(1.2) * .8], f: -1, hair: 'granny', glasses: true, top: 'ink', mouth: 'smile', look: st.look ?? 0 }); I.piece('cup'); I.poly([cx - 26, b - 26, cx - 11, b - 26, cx - 13, b - 12, cx - 24, b - 12], { close: true, fill: 'fig', w: 1.5 }); for (const q of [0, 6]) I.curve([cx - 22 + q, b - 30, cx - 25 + q + W(2, q) * 2, b - 40, cx - 20 + q, b - 50], { w: 1.3 }); });
    else if (k === 'cat') inWindow(I, k, 'paper', (cx, b, x, y) => { I.line(x + 29, y + 2, x + 29, b - 2, { w: 1.6 }); I.line(x + 2, y + 45, x + 56, y + 45, { w: 1.6 }); cat(I, cx, b, 1.12, { look: st.look ?? 0, tail: W(1.6) }); });
    else if (k === 'attic') inWindow(I, k, 'paper', (cx, b, x, y) => { I.line(x + 29, y + 2, x + 29, b - 2, { w: 1.6 }); I.line(x + 2, y + 45, x + 56, y + 45, { w: 1.6 }); I.rect(cx - 13, b - 25, 9, 25, { fill: 'fig', w: 1.5 }); I.line(cx - 8.5, b - 25, cx - 8.5, b - 30, { w: 1.4 }); I.curve([cx - 8, b - 33, cx - 5 + W(2) * 2, b - 41, cx - 9 + W(1.4) * 2, b - 48], { w: 1.2 }); I.poly([cx + 5, b, cx + 3, b - 11, cx + 10, b - 7, cx + 15, b - 14, cx + 19, b - 7, cx + 25, b - 10, cx + 23, b], { close: true, fill: 'fig', w: 1.5 }); });
  }
  // the neighbours have their own evening
  const nb = (x, y, w, h, fn) => { const c = I.ctx; c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.fillStyle = I.paper; c.fillRect(x + 1, y + 1, w - 2, h - 2); fn(x + w / 2, y + h); c.restore(); };
  if (next && town.left) nb(254, 344, 52, 84, (cx, b) => { person(I, { name: 'nb1', x: cx - 13, y: b + 90, h: 172, hide: true, hair: 'short', glasses: true, topTex: 'check', far: null, near: null, mouth: 'laugh', eyes: 'happy', hat: 'stripe', lean: W(3) * 3 }); person(I, { name: 'nb1b', x: cx + 15, y: b + 94, h: 170, f: -1, hide: true, hair: 'curly', top: 'ink', far: null, near: null, mouth: 'grin', hat: 'dots', lean: W(3, 1) * 3 }); });
  else nb(254, 344, 52, 84, (cx, b) => person(I, { name: 'nb1', x: cx - 3, y: b + 90, h: 176, hide: true, hair: 'short', glasses: true, topTex: 'check', far: null, near: [8, 13, 20, 7 - Math.max(0, W(.7)) * 5], mouth: 'smile' }));
  nb(690, 428, 48, 88, (cx, b) => person(I, { name: 'nb2', x: cx, y: b + 92, h: 176, hide: true, f: -1, hair: 'long', topTex: 'stripe', far: null, near: [-8, 1, -12 + W(5) * 3, -13], mouth: 'grin' }));
  nb(254, 206, 52, 84, (cx, b) => { const q = Math.sin(t * .9) * 5; person(I, { name: 'nb3', x: cx - 8 + q, y: b + 92, h: 172, hide: true, side: true, hair: 'bun', top: 'ink', far: null, near: [12, 5, 20, -6], eyes: 'shut', mouth: 'smile', lean: q }); person(I, { name: 'nb4', x: cx + 12 + q, y: b + 88, h: 176, f: -1, hide: true, side: true, hair: 'short', topTex: 'check', far: null, near: [12, 7, 22, 6], eyes: 'shut', mouth: 'smile', lean: -q }); });
  nb(766, 288, 48, 88, (cx, b) => { const q = Math.max(0, Math.sin(t * 2.2)); person(I, { name: 'nb5', x: cx, y: b + 84 + q * 16, h: 168, hide: true, hair: 'pony', topTex: 'stripe', far: [9, 4 - q * 12, 15 - q * 8, 14 - q * 34], near: [-9, 4 - q * 12, -15 + q * 8, 14 - q * 34], mouth: 'o', brow: 1 }); });
  if (next && town.right) nb(718, 144, 32, 68, (cx, b) => { person(I, { name: 'nb6', x: cx - 8, y: b + 36, h: 92, headK: 1.35, hide: true, hair: 'flop', top: 'ink', near: null, far: null, eyes: 'happy', mouth: 'laugh', lean: W(4) * 3 }); person(I, { name: 'nb6b', x: cx + 9, y: b + 46, h: 88, f: -1, headK: 1.35, hide: true, hair: 'spiky', topTex: 'stripe', near: [-8, -8, -12 + W(8) * 3, -20], far: null, mouth: 'grin' }); });
  else nb(718, 144, 32, 68, (cx, b) => { const q = Math.sin(t * .5) * .3; person(I, { name: 'nb6', x: cx - 7, y: b + 34, h: 92, headK: 1.35, hide: true, hair: 'flop', top: 'ink', near: null, far: null, eyes: 'peek', mouth: 'grin' }); const c = I.ctx; c.save(); c.translate(cx + 2, b - 28); c.rotate(-.5 + q); I.piece('scope'); I.rect(-6, -4, 15, 8, { fill: 'fig', w: 1.5 }); I.rect(7, -5.5, 11, 11, { fill: 'fig', w: 1.5 }); c.restore(); });
  if (era !== 'now') {
    // carol singers on the pavement. Next year there is one more.
    const sing = [['flop', 'ink', , 122], ['long', 'fig', 'check', 116], ['short', 'fig', 'stripe', 126], ...(next ? [['bob', 'fig', 'dots', 80]] : [])]; sing.forEach(([hair, top, topTex, h], i) => { const m = Math.sin(t * 5 + i * 1.7); person(I, { name: 'carol' + i, x: 252 + i * 27, y: 606, h, headK: h < 100 ? 1.4 : 1.05, hair, top, topTex, bot: top === 'ink' ? 'fig' : 'ink', near: [8, 9, 15, 5], far: [8, 9, 17, 5], lean: Math.sin(t * 1.6 + i * .3) * 4, mouth: m > .2 ? 'o' : m > -.5 ? 'laugh' : 'smile', eyes: Math.sin(t * .8 + i) > .3 ? 'shut' : 'open', glasses: i === 2 }); });
    for (let i = 0; i < 3; i++) { const u = (t * .3 + i / 3) % 1, x = 268 + i * 26 + Math.sin(u * 7 + i) * 6, y = 476 - u * 50; I.piece('note' + i); I.oval(x, y, 3.4, 2.7, { fill: 'ink', w: 1 }); I.line(x + 3, y - 1, x + 4, y - 14, { w: 1.6 }); I.curve([x + 4, y - 14, x + 9, y - 11, x + 9, y - 6], { w: 1.6 }); }
    const c = I.ctx, D = DOORWAY; streetDoor(I, .9, era); c.save(); c.beginPath(); c.rect(D.x + 7, D.y, D.w - 14, D.h); c.clip();
    person(I, { name: 'wave', x: 500, y: D.y + D.h, h: 118, hair: 'curly', glasses: true, top: 'ink', bot: 'fig', near: [-8, -5, -11 + W(7) * 4, -19], far: [8, 9, 11, 18], mouth: 'laugh', eyes: 'happy' }); c.restore();
    clockFace(I, CLOCK.x, CLOCK.y, CLOCK.r, next ? 9.7 : 9.55);
  }
}

// Which part of the street is at this point? Drawn once more out of sight, with a number for every colour.
let map; export function partAt(x, y) {
  if (!map) { const L = Object.keys(PARTS.street), c = Object.assign(document.createElement('canvas'), { width: STREET.w, height: STREET.h }), g = c.getContext('2d', { willReadFrequently: true }); g.translate(-STREET.x, -STREET.y); streetBack(new Ink(g, { rich: true, pick: k => `rgb(${(L.indexOf(k) + 1) * 12},0,0)` }), 'now'); const q = g.getImageData(0, 0, STREET.w, STREET.h).data, d = new Uint8Array(STREET.w * STREET.h), dry = new Uint8Array(d.length); for (let i = 0; i < d.length; i++) { const v = q[i * 4], n = Math.round(v / 12); if (q[i * 4 + 3] > 200 && Math.abs(v - n * 12) < 3) d[i] = n; dry[i] = q[i * 4 + 1] > 99; } for (const o of Object.values(WINDOWS)) for (let y = o.y - STREET.y | 0; y < o.y - STREET.y + o.h; y++) for (let x = o.x - STREET.x | 0; x < o.x - STREET.x + o.w; x++) if (L[d[y * STREET.w + x] - 1] !== 'curtain') dry[y * STREET.w + x] = 1; map = { L, d, dry }; } // 0 is nothing you can colour
  const a = Math.round(x - STREET.x), b = Math.round(y - STREET.y); for (const [u, v] of [[0, 0], [2, 2], [-2, -2], [3, -3], [-3, 3]]) { const p = a + u, q = b + v; if (p >= 0 && q >= 0 && p < STREET.w && q < STREET.h && map.d[q * STREET.w + p]) return map.L[map.d[q * STREET.w + p] - 1] ?? null; } return null;
}
// Just that part, in one colour, to show what you're about to fill.
export function partMask(k, colour) { partAt(0, 0); const c = Object.assign(document.createElement('canvas'), { width: STREET.w, height: STREET.h }), g = c.getContext('2d'), o = g.createImageData(STREET.w, STREET.h), v = map.L.indexOf(k) + 1; for (let i = 0; i < map.d.length; i++) if (map.d[i] === v && !map.dry[i]) o.data[i * 4 + 3] = 255; g.putImageData(o, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, STREET.w, STREET.h); return c; }
export function partSpot(k) { partAt(0, 0); const v = map.L.indexOf(k) + 1; let n = 0, X = 0, Y = 0; for (let q = 0; q < map.d.length; q++) if (map.d[q] === v) { n++; X += q % STREET.w; Y += q / STREET.w | 0; } return n ? [X / n + STREET.x, Y / n + STREET.y] : null; }
