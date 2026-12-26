import { drawHat } from './props.js';
// The family. One rig, many relatives. They face right by default (f: 1).
// The look: long egg faces, tall oval eyes, one long nose line, small black
// mouths, eyebrows that act, hair as solid black clouds, hands with fingers.
const cloud = (I, M, r, list, fill = 'ink') => {
  const w = I.weight * .9 * I.ws, put = (d, c) => { for (const [x, y, q] of list) { const [a, b] = M([x, y]); I.dot(a, b, q * r + d, c); } };
  if (fill === 'ink') put(0, 'ink'); else { put(w / 2, 'ink'); put(-w / 2, fill); }
};

export function head(I, cx, cy, r, { f = 1, rot = 0, hair = 'short', eyes = 'open', mouth = 'smile', hat, glasses, beard, tash, side = false, brow = 0, look = 0 } = {}) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const M = p => { const o = []; for (let i = 0; i < p.length; i += 2) { const x = p[i] * r * f, y = p[i + 1] * r; o.push(cx + x * c - y * s, cy + x * s + y * c); } return o; };
  const thin = Math.max(1.25, I.weight * .86), L = (p, w = thin) => I.curve(M(p), { w }), black = p => I.blob(M(p), { fill: 'ink', w: 1 });
  const K = list => cloud(I, M, r, list), white = list => cloud(I, M, r, list, 'fig');

  // hair behind the face
  if (hair === 'curly') K([[-.95, 0, .5], [-1.12, -.62, .6], [-.66, -1.22, .66], [.1, -1.42, .62], [.8, -1.12, .55], [1.02, -.55, .36], [-.86, .46, .4]]);
  if (hair === 'long') { black([-.5, -1.1, -1.2, -.5, -1.12, .4, -1.42, 1.4, -.95, 2.15, -.2, 1.9, .1, 1.1, .2, -.4]); black([.5, -.9, 1.02, -.3, .92, .5, 1.12, 1.3, .7, 1.45, .5, .8]); }
  if (hair === 'bob') black([-.5, -1.1, -1.25, -.5, -1.2, .4, -1.05, 1.02, -.35, .98, .2, .3, .6, -.6]);
  if (hair === 'pony') { black([-.7, -.95, -1.5, -1.25, -2.05, -.5, -1.9, .5, -1.5, 1, -1.5, .1, -1.05, -.35]); }
  if (hair === 'bun') K([[-.42, -1.62, .46], [-.1, -1.72, .36]]);
  if (hair === 'granny') white([[-.88, -.25, .42], [-.95, -.75, .46], [-.5, -1.2, .5], [.1, -1.32, .46], [.62, -1.05, .4], [-.3, -1.68, .36]]);

  // face
  if (side) I.blob(M([-.62, -.55, -.62, .2, -.3, .82, .1, 1.18, .5, 1.12, .56, .86, .5, .74, .6, .62, .56, .48, .98, .42, 1.12, .2, .9, -.02, .62, -.3, .6, -.7, .1, -.95]), { fill: 'fig', w: thin * 1.05 });
  else I.blob(M([-.76, -.5, -.76, .12, -.55, .7, -.05, 1.14, .38, 1.14, .72, .62, .82, 0, .7, -.55, 0, -.9]), { fill: 'fig', w: thin * 1.05 });

  // hair in front
  if (hair === 'curly') K([[-.62, -.72, .42], [-.08, -.9, .42], [.46, -.86, .36], [-.78, -.3, .26]]);
  if (hair === 'short') black([-.72, .28, -1, -.2, -1.06, -.85, -.6, -1.36, .02, -1.34, .5, -1.62, 1.08, -1.42, 1.12, -.98, .8, -.62, .3, -.72, -.22, -.66, -.5, -.32, -.52, .1]);
  if (hair === 'flop') black([-.74, .2, -1.04, -.4, -.86, -1.1, -.2, -1.42, .55, -1.3, 1.05, -.8, .98, -.22, .72, -.5, .3, -.3, .1, -.62, -.3, -.3, -.5, -.36, -.55, .1]);
  if (hair === 'spiky') black([-.72, .2, -1.05, -.35, -.98, -.9, -.62, -1.02, -.6, -1.5, -.16, -1.16, .12, -1.68, .42, -1.14, .92, -1.4, .92, -.86, .7, -.6, .28, -.76, -.24, -.6, -.52, -.1]);
  if (hair === 'bun' || hair === 'pony') black([-.7, .16, -1, -.3, -.92, -.95, -.35, -1.32, .35, -1.28, .86, -.86, .84, -.34, .5, -.7, .1, -.86, -.35, -.6, -.56, -.2]);
  if (hair === 'long' || hair === 'bob') black([-.84, .5, -1.12, -.2, -.95, -.95, -.35, -1.34, .4, -1.3, .92, -.86, .98, -.1, .76, .1, .7, -.42, .32, -.82, -.08, -.6, -.5, -.3, -.62, .3]);
  if (hair === 'bald') K([[-.76, -.02, .26], [-.84, -.36, .24], [-.7, .22, .16]]);
  if (hair === 'granny') white([[-.5, -.74, .32], [0, -.92, .32], [.46, -.82, .28]]);
  if (hair === 'baby') L([.02, -.86, -.12, -1.25, .22, -1.42, .3, -1.18, .1, -1.12]);
  // ear
  if (!['long', 'bob', 'curly'].includes(hair)) { const [a, b] = M([side ? -.2 : -.68, .1]); I.oval(a, b, r * .19, r * .22, { fill: 'fig', w: thin }); }

  // features
  const ex = side ? [.32] : [.02, .52], ey = -.02, kx = look * .06;
  const eye = (x, how) => {
    if (how === 'shut') return L([x - .13, ey - .02, x, ey + .1, x + .14, ey - .01]);
    if (how === 'happy') return L([x - .13, ey + .07, x, ey - .09, x + .14, ey + .06]);
    if (glasses) { const [a, b] = M([x + kx, ey + .02]); return I.dot(a, b, r * .085); }
    const [a, b] = M([x + kx, ey]); I.oval(a, b, r * .06, r * .14, { fill: 'ink', w: 1 });
  };
  ex.forEach((x, i) => eye(x, eyes === 'peek' ? (i === ex.length - 1 ? 'open' : 'shut') : eyes));
  if (glasses) { for (const x of side ? [.36] : [-.04, .58]) { const [a, b] = M([x, ey]); I.oval(a, b, r * .31, r * .33, { fill: null, w: thin }); } }
  const by = -.36 - Math.max(0, brow) * .14 - (glasses ? .1 : 0), tilt = -brow * .08, peek = eyes === 'peek' ? .12 : 0;
  ex.forEach((x, i) => L(i ? [x - .12, by + tilt * -1 - peek, x + .04, by - .07 - peek, x + .22, by + .02 - peek] : [x - .2, by + .03, x - .02, by - .06, x + .14, by + tilt * -1], thin * 1.75));
  if (!side) L([.27, -.2, .33, .08, .46, .34, .36, .44, .2, .4]);
  if (beard) { const p = side ? [-.42, .2, -.4, .8, -.05, 1.36, .5, 1.3, .66, .9, .48, .62, .1, .62] : [-.78, .1, -.72, .7, -.2, 1.42, .4, 1.42, .84, .7, .82, .1, .62, .5, .3, .56, -.1, .52, -.5, .34]; I.blob(M(p), { fill: beard, w: thin }); }
  const mx = side ? .4 : .27, my = side ? .76 : .74, mc = beard === 'ink' ? 'fig' : 'ink';
  if (mouth === 'smile') { I.poly(M([mx - .13, my - .06, mx + .02, my, mx + .16, my - .07, mx + .02, my + .11]), { close: true, fill: mc, w: 1, col: mc }); }
  if (mouth === 'grin') I.curve(M([mx - .28, my - .1, mx, my + .08, mx + .26, my - .12]), { w: thin * 1.2, col: mc });
  if (mouth === 'flat') I.curve(M([mx - .14, my + .02, mx + .14, my - .02]), { w: thin * 1.2, col: mc });
  if (mouth === 'laugh') I.blob(M([mx - .27, my - .16, mx, my - .1, mx + .27, my - .17, mx + .17, my + .14, mx, my + .2, mx - .16, my + .13]), { fill: mc, w: 1, col: mc });
  if (mouth === 'o') { const [a, b] = M([mx, my]); I.oval(a, b, r * .11, r * .16, { fill: mc, w: 1, col: mc }); }
  if (mouth === 'snore') { const [a, b] = M([mx, my + .08]); I.oval(a, b, r * .14, r * .11, { fill: mc, w: 1, col: mc }); }
  if (tash) black([.28, .5, .5, .5, .86, .72, .98, .62, .82, .92, .46, .84, .28, .7, .08, .84, -.3, .88, -.4, .58, -.24, .68, .06, .5]);
  if (hat?.n) drawHat(I, hat, (u, v) => M([u + .02, -.52 - v * 1.34]), Math.max(1, r * .06)); else if (hat) I.poly(M([-.95, -.62, -1.08, -1.5, -.62, -1.16, -.26, -1.8, .1, -1.24, .52, -1.78, .72, -1.14, 1.12, -1.4, .94, -.58, 0, -.5]), { close: true, fill: 'fig', tex: hat === true ? undefined : hat, w: thin });
}

// A hand: palm, thumb and finger lines, pointing along angle a.
export function hand(I, x, y, a, L, flip = 1) {
  const c = Math.cos(a), s = Math.sin(a), M = p => { const o = []; for (let i = 0; i < p.length; i += 2) { const u = p[i] * L, v = p[i + 1] * L * flip; o.push(x + u * c - v * s, y + u * s + v * c); } return o; };
  const w = Math.max(1.1, I.weight * .78);
  I.blob(M([-.25, -.36, .3, -.5, .62, -.98, .86, -.86, .72, -.42, 1.4, -.34, 1.66, -.08, 1.54, .26, 1.16, .5, .4, .5, -.25, .36]), { fill: 'fig', w });
  I.line(...M([.92, -.1, 1.5, -.1]), { w: w * .85 }); I.line(...M([.88, .16, 1.38, .22]), { w: w * .85 });
}

// Who's in the picture right now, and where the commotion is, if there is one.
export const cast = { list: null, at: null, react: null };
// Rest your light on someone and they notice. No words, just what they'd do. t = seconds since they saw you.
const S = Math.sin, MOVES = {
  wave: t => ({ near: [9, -9, 15 + S(t * 13) * 5, -25], mouth: 'grin', eyes: 'open', brow: 1 }),
  hush: t => ({ near: [11, 1, 11, -12], mouth: 'flat', eyes: 'open', brow: 1, look: t % 1.2 < .6 ? 2 : -2, lean: 5 }),
  jump: t => ({ near: [-9, -10, -14, -27], far: [10, -10, 16, -27], mouth: 'laugh', eyes: 'happy', up: Math.abs(S(t * 7.5)) * 17 }),
  freeze: t => t < 1.5 ? { mouth: 'o', eyes: 'open', brow: 1, look: 0, step: 0 } : { near: [-4, 14, -6, 25], far: [6, 14, 8, 25], mouth: 'smile', eyes: 'open', look: t % .8 < .4 ? 2 : -2 },
  hide: t => t < 1.7 ? { near: [10, -5, 8, -17], far: [11, -5, 14, -17], mouth: 'flat', eyes: 'shut', lean: 5 } : { near: [10, 1, 13, -9], far: [11, 1, 17, -9], mouth: 'grin', eyes: 'peek' },
  hug: t => ({ mouth: 'laugh', eyes: 'happy', rot: S(t * 6) * .1, lean: 9 + S(t * 6) * 3 }),
  dance: t => ({ near: [-9, -4 + S(t * 9) * 7, -20, -10 + S(t * 9) * 11], far: [10, -4 - S(t * 9) * 7, 20, -10 - S(t * 9) * 11], mouth: 'laugh', eyes: 'happy', step: S(t * 9) * 8, up: Math.abs(S(t * 9)) * 5 }),
  nod: t => ({ mouth: t < .7 ? 'o' : 'grin', eyes: t < .7 ? 'open' : 'happy', look: 0, brow: 1, rot: t < .7 ? 0 : S(t * 10) * .12 }), // hands full
  doze: t => t < 1.6 ? { eyes: 'open', mouth: 'o', brow: 1, rot: -.1, look: 0 } : { eyes: 'peek', mouth: 'smile', rot: .22 },
};
const DOES = { kidA: 'hush', kidB: 'jump', kidC: 'wave', kidD: 'dance', laugh2: 'nod', grandad: 'doze', granny: 'nod', cook: 'nod', jar: 'freeze', jar2: 'dance', cards1: 'nod', cards2: 'hide', cookie: 'nod', hug1: 'hug', hug2: 'hug', waiting: 'jump', spy1: 'hush', spy2: 'hide', spy3: 'wave', coat: 'dance', jump1: 'freeze', jump2: 'freeze', tired: 'doze', sitter: 'wave', folder: 'nod', teeth: 'nod', queue: 'freeze', q2: 'dance', q3: 'jump', q4: 'nod', laundry: 'wave', teller: 'jump', fort1: 'hide', fort2: 'hush', fort3: 'wave', bunk: 'nod', rider: 'nod', alone: 'wave', guest: 'dance', gazer: 'jump', friend: 'wave', cocoa: 'hush' };
export const NOTICED = 2.7;
export function person(I, { name = 'someone', x, y, h = 168, f = 1, headK = 1, top = 'fig', topTex, bot = 'ink', near = [-3, 15, 2, 28], far = [4, 15, 6, 28], sit = false, skirt = false, lean = 0, step = 0, hide, collar, ...face }) {
  if (cast.at !== null && !name.startsWith('run') && Math.abs(x - cast.at) < 150) Object.assign(face, { eyes: 'open', mouth: 'o', brow: 1, look: Math.sign((cast.at - x) * f) });
  if (cast.react?.name === name) { const { near: n, far: a, step: s, lean: l, up = 0, ...m } = MOVES[DOES[name] || 'wave'](cast.react.t); if (n && near) near = n; if (a && far) far = a; step = s ?? step; lean = l ?? lean; y -= up; Object.assign(face, m); }
  I.piece(name); const k = h / 100, r = 11 * headK, thin = Math.max(1.2, I.weight * .86);
  const hip = sit ? -26 : -43 + (headK - 1) * 9, sh = hip - 32 + (headK - 1) * 11;
  const M = p => p.map((v, i) => i % 2 ? y + v * k : x + (v + lean * Math.max(0, -p[i + 1] + hip) / 60) * f * k);
  const arm = (sx, a, z) => {
    const sy = sh + 6, e = M([sx, sy, sx + a[0], sy + a[1], sx + a[2], sy + a[3]]), an = Math.atan2(e[5] - e[3], e[4] - e[2]);
    hand(I, e[4], e[5], an, 5.4 * k, z * f); if (top === 'ink' && z < 0) { const n = I.ink; I.ink = I.fig; I.tube(e, 8.4 * k + 2.4, 'fig'); I.ink = n; } I.tube(e, 8.4 * k, top, { tex: topTex === 'stripe' });
    if (top !== 'ink') { const c = Math.cos(an), s = Math.sin(an), q = 3.9 * k, m = 1.2 * k; I.line(e[4] - c * m - s * q, e[5] - s * m + c * q, e[4] - c * m + s * q, e[5] - s * m - c * q, { w: thin }); }
  };
  if (far) arm(7, far, 1);
  if (!hide) {
    const legs = sit ? [[4, hip + 1, 20, hip, 21, -4], [-3, hip + 2, 14, hip + 2, 15, -4]] : [[5.5, hip, 6 + step, hip / 2, 6.5 + step * 1.4, -4], [-5, hip, -5.5 - step, hip / 2, -5 - step * 1.4, -4]];
    for (const l of legs) { I.blob(M([l[4] - 4, l[5] + 4, l[4] - 4.4, l[5] - 2, l[4] + 2, l[5] - 3, l[4] + 10, l[5] + 1, l[4] + 11, l[5] + 4]), { fill: bot === 'ink' && !skirt ? 'fig' : 'ink', w: thin }); I.tube(M(l), (skirt ? 5.4 : 10) * k, skirt ? 'fig' : bot); }
  }
  const [hx, hy] = M([2.5, sh - r * 1.02]);
  I.tube(M([1, sh + 2, 2, sh - r * .3]), 6.6 * k, 'fig');
  const body = skirt ? [-5, sh - 1, 5, sh - 1, 11, sh + 5, 11, hip - 4, 19, hip + 23, 0, hip + 26, -18, hip + 23, -11, hip - 4, -11, sh + 5] : [-5, sh - 1, 5, sh - 1, 11.5, sh + 5, 14, hip - 6, 12.5, hip + 4, 0, hip + 6, -13, hip + 4, -14, hip - 6, -11.5, sh + 5];
  I.blob(M(body), { fill: top, tex: topTex });
  const kind = collar ?? (top === 'ink' || topTex === 'check' || (!topTex && !hide) ? 'shirt' : 'crew');
  if (kind === 'shirt') { const P = p => I.poly(M(p), { close: true, fill: 'fig', w: thin }); P([1.5, sh + 1.5, -5.5, sh - 2, -4, sh + 9]); P([1.5, sh + 1.5, 7, sh - 2, 7, sh + 8.5]); if (!topTex) for (const d of [12, 19, 26]) if (sh + d < hip) { const [a, b] = M([2, sh + d]); I.dot(a, b, .95 * k, top === 'ink' ? 'fig' : 'ink'); } }
  else I.curve(M([-6, sh + 1, 1, sh + 4.5, 7, sh + 1]), { w: thin });
  if (!topTex && top !== 'ink') I.curve(M([-9, hip - 4, -4, hip - 1.5, -6, hip + 3]), { w: thin * .9 });
  cast.list?.push({ name, x: hx, y: hy, r: r * k }); head(I, hx, hy, r * k, { f, ...face });
  if (near) arm(-6, near, -1);
}

export function cat(I, x, y, k = 1, { f = 1, look = 0, tail = 0, loaf = false } = {}) {
  I.piece('cat'); const M = p => p.map((v, i) => i % 2 ? y + v * k : x + v * f * k);
  I.curve(M([-14, -5, -32, -3, -39, -15 - tail * 6, -31, -26 - tail * 8]), { w: 6 * k });
  I.blob(M(loaf ? [-20, 0, -22, -14, -8, -20, 12, -17, 18, 0] : [-17, 0, -21, -14, -10, -34, 2, -44, 12, -30, 11, -12, 15, 0]), { fill: 'ink', w: 1 });
  const hx = 6 + look * 3, hy = loaf ? -24 : -47;
  I.blob(M([hx - 13, hy + 1, hx - 13, hy - 17, hx - 5, hy - 10, hx + 5, hy - 10, hx + 13, hy - 17, hx + 13, hy + 1, hx + 6, hy + 9, hx - 6, hy + 9]), { fill: 'ink', w: 1 });
  for (const s of [-1, 1]) { const [a, b] = M([hx + s * 5 + look * 3, hy - 1]); I.oval(a, b, 2.3 * k, 3 * k, { fill: 'fig', stroke: false }); I.dot(a + look * f * k * .9, b, 1.25 * k); }
  const [a, b] = M([hx + look * 4, hy + 4]); I.dot(a, b, 1 * k, 'fig');
}
