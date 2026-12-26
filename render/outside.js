// The street outside the windows, built at about a quarter of life size so a
// whole terrace fits in one pane. Same bricks, same light, a colder lamp.
import { noise, rng } from './geo.js';
import { MATS as T } from './tracer.js';
import { WARM, k } from './things.js';
const { sin, cos, PI, max, min, abs } = Math, EYE = [0, 125, 700];
const BRICK = ['#8f3f28', '#a35c3a', '#783022', '#9c7f5c'], STONE = '#cdbfa6', SNOW = '#eef2fb';

function pane(m, x, y, z, w, h, lit, r) {
  m.use(T.paint, STONE).soft(x - 3, y + h, z, x + w + 3, y + h + 5, z + 3, .6).soft(x - 4, y - 3, z, x + w + 4, y, z + 4, .6);
  if (lit) {
    const b = r(.34, .62), c = [1, r(.5, .62), r(.2, .3)].map(v => v * b), s = r(.16, .3); m.use(T.window, c).quad([x, y, z + .4], [x + w, y, z + .4], [x + w, y + h, z + .4], [x, y + h, z + .4]);
    m.use(T.drape, [c[0] * .5, c[1] * .3, c[2] * .22]); for (const q of [0, 1]) m.quad(...[[0, 0], [s, 0], [s * .8, 1], [0, 1]].map(([u, v]) => [x + w * (q ? 1 - u : u), y + h * v, z + .7]));
    m.light([x + w / 2, y + h * .4, z + 12], 6, k(WARM, 260 * b), 'out');
  } else m.use(T.gloss, '#10151d').quad([x, y, z + .4], [x + w, y, z + .4], [x + w, y + h, z + .4], [x, y + h, z + .4]);
  m.use(T.paint, '#d8cdb8'); for (const u of [0, .5, 1]) m.box(x + w * u - .5, y, z + .5, x + w * u + .5, y + h, z + 1.4); for (const v of [0, .5, 1]) m.box(x, y + h * v - (v === .5 ? .8 : .5), z + .5, x + w, y + h * v + .8, z + 1.6);
  m.use(T.snow, SNOW).soft(x - 4, y - .6, z + .6, x + w + 4, y + r(1.4, 2.6), z + 4.8, 1.2, { rumple: .5, freq: .3 });
}

function house(m, x0, x1, eaves, base, z, r, { door = false, lights = 3 } = {}) {
  const w = x1 - x0, col = BRICK[Math.floor(r(0, 4))], n = max(2, Math.round(w / 40)), g = w / n, W = 19, Hh = 35; let left = lights;
  m.use(T.brickFar, col).box(x0, base, z - 90, x1, eaves, z); m.use(T.paint, STONE).soft(x0, eaves - 5, z, x1, eaves, z + 7, .8).soft(x0, eaves - 9, z, x1, eaves - 7, z + 3, .5); for (let x = x0 + 3; x < x1 - 2; x += 5) m.box(x, eaves - 7, z, x + 2.2, eaves - 5, z + 5);
  for (let j = 0, y = eaves - 18 - Hh; y > base + 16; y -= 62, j++) { for (let i = 0; i < n; i++) { const x = x0 + g * (i + .5) - W / 2; if (door && y - 62 <= base + 16 && i === 0) continue; const lit = left > 0 && r() < .62; if (lit) left--; pane(m, x, y, z, W, Hh, lit, r); } if (y - 62 > base + 16) m.use(T.paint, STONE).box(x0, y - 15, z, x1, y - 12.5, z + 1.6); }
  if (door) { const x = x0 + g / 2; m.use(T.paint, STONE).soft(x - 14, base, z, x - 10, base + 62, z + 6, .6).soft(x + 10, base, z, x + 14, base + 62, z + 6, .6).soft(x - 17, base + 62, z, x + 17, base + 67, z + 10, .8); m.use(T.gloss, '#23453a').soft(x - 10, base + 5, z, x + 10, base + 50, z + 2, .4); m.use(T.window, [.6, .34, .14]).quad([x - 10, base + 51, z + 1], [x + 10, base + 51, z + 1], [x + 10, base + 61, z + 1], [x - 10, base + 61, z + 1]); m.use(T.needle, '#2c4a24').tube(Array.from({ length: 13 }, (_, i) => [x + cos(i / 6 * PI) * 5, base + 36 + sin(i / 6 * PI) * 5, z + 3]), 1.4, 6, 1); m.use(T.snow, SNOW).soft(x - 17, base, z, x + 17, base + 5, z + 16, 1.6, { rumple: .6 }).soft(x - 17, base + 66, z, x + 17, base + 70, z + 10.5, 1.8, { rumple: .6 }); m.light([x, base + 56, z + 14], 5, k(WARM, 420), 'out'); }
  // a heavy night's snow on the slates, thinner where the house is warm
  const top = r(44, 54), q = r(0, 40); m.use(T.snow, SNOW).sheet((u, v) => { const lip = v < .08 ? 1 - v / .08 : 0, X = x0 + w * u; return [X, eaves + 1 + v * top + 3.6 * (1 - lip * lip) + noise(X * .06, v * 5, q) * 1.5, z + 9.5 - v * 60 + 1.6 * (1 - lip) + noise(X * .15, 3, q) * 1.1]; }, 40, 24);
  m.use(T.brickFar, col); for (const x of [x0, x1]) m.quad([x, eaves, z + 5], [x, eaves, z - 52], [x, eaves + top + 1, z - 52], [x, eaves + top + 1, z - 50]);
  m.use(T.ceramic, '#cfdcea'); for (let i = 0; i < w / 9; i++) { const x = r(x0 + 2, x1 - 2), l = r(2, 7); m.lathe([[0, -l], [.55, 0]], x, eaves + 1.5, z + 9.4, 6); }
  const cx = r() < .5 ? x0 + 13 : x1 - 13, cy = eaves + top + r(18, 28); m.use(T.brickFar, col).box(cx - 13, eaves + 8, z - 62, cx + 13, cy, z - 42); m.use(T.paint, '#a5967e').soft(cx - 15, cy - 4, z - 64, cx + 15, cy, z - 40, .8); for (const d of [-8, 0, 8]) m.use(T.paint, '#a85a3a').lathe([[0, 0], [3, 0], [2.4, 9], [3, 10], [2.2, 10], [2, 4]], cx + d, cy, z - 52, 12); m.use(T.snow, SNOW).soft(cx - 15, cy - .5, z - 64, cx + 15, cy + 2.6, z - 40, 1.6, { rumple: .7 });
  if (w > 95 && r() < .75) { const x = (x0 + x1) / 2, y = eaves + 5; m.use(T.paint, '#b9ab92').box(x - 13, y, z - 50, x + 13, y + 33, z - 8); pane(m, x - 8, y + 6, z - 8, 16, 22, left > 0, r); m.use(T.snow, SNOW).soft(x - 17, y + 32, z - 54, x + 17, y + 39, z - 4, 3, { rumple: 1 }); }
  m.use(T.iron, '#20242a').tube([[x1 - 2, eaves - 4, z + 3], [x1 - 2, base, z + 3]], 1, 6, 1);
}

function branch(m, p, a, tilt, len, rad, r, deep) {
  const e = [p[0] + sin(a) * len, p[1] + cos(a) * len, p[2] + tilt * len], mid = [(p[0] + e[0]) / 2 + r(-.09, .09) * len, (p[1] + e[1]) / 2 + r(-.03, .06) * len, (p[2] + e[2]) / 2]; m.use(T.woodY, '#33261d').tube([p, mid, e], t => rad * (1 - .4 * t), 7, 4);
  if (abs(sin(a)) > .3) { const s = rad * .75, up = q => [q[0], q[1] + rad * .55 + .15, q[2]]; m.use(T.snow, SNOW).tube([up(p), up(mid), up(e)], t => (s + .22) * (1 - .4 * t), 6, 4); }
  if (deep > 0) for (let i = 0, n = deep > 3 ? 3 : r() < .5 ? 3 : 2; i < n; i++) branch(m, i ? e : mid, a + (i % 2 ? 1 : -1) * r(.25, .8) + r(-.12, .12), r(-.35, .35), len * r(.62, .82), rad * .58, r, deep - 1);
}

function lamp(m, [x, y, z], base) {
  m.use(T.paint, '#14171b').tube([[x, base, z], [x, y - 9, z]], 1.5, 10, 1).lathe([[0, -11], [4, -10], [1.6, -8], [2, -7], [5, -6.4], [5, -5.6], [0, -5.6]], x, y, z, 14).lathe([[7.4, 8], [7.6, 9], [3, 13], [1.2, 14], [1, 17], [0, 18]], x, y, z, 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; m.tube([[x + cos(a) * 4.4, y - 6, z + sin(a) * 4.4], [x + cos(a) * 7, y + 8.4, z + sin(a) * 7]], .32, 5, 1); } m.use(T.flame2, [3.4, 1.9, .8]).ball(x, y, z, 2.6, 1.6, 14); m.use(T.snow, SNOW).lathe([[7.8, 8.8], [7.6, 10.4], [3.6, 14.4], [1.6, 15.4]], x, y, z, 14);
  m.light([x, y, z], 3.5, k([1, .56, .24], 12000), 'out', -1);
}

// win: the opening in the wall. eaves: how far up the pane the roofs across the road begin.
export function outside(m, [a, b, c, d], { seed = 1, eaves = .42, post = [.24, .34, -560], tree = .92, base: ground, lights = 5 } = {}) {
  const r = rng(seed * 977), at = (u, v, z) => { const s = (EYE[2] - z) / (EYE[2] + 147), x = a + (b - a) * u, y = c + (d - c) * v; return [x * s, EYE[1] + (y - EYE[1]) * s, z]; };
  const Z = -1020, E = at(0, eaves, Z)[1], base = ground ?? E - 262, x0 = at(-.5, 0, Z)[0], x1 = at(1.5, 0, Z)[0];
  m.use(T.sky, '#ffffff').quad([-9000, -3000, -3600], [9000, -3000, -3600], [9000, 6000, -3600], [-9000, 6000, -3600]);
  for (let x = x0 - r(0, 50), i = 0; x < x1; i++) { const w = r(88, 128); house(m, x, x + w, E + r(-9, 14), base, Z + r(-3, 3), r, { door: ground !== undefined, lights }); x += w; }
  // the next street over, and a steeple
  const F = -1750, y1 = at(0, eaves + .1, F)[1], f0 = at(-.5, 0, F)[0], f1 = at(1.5, 0, F)[0]; for (let x = f0; x < f1;) { const w = r(110, 190), y = y1 + r(-30, 26); m.use(T.brickFar, BRICK[Math.floor(r(0, 4))]).box(x, y - 500, F - 100, x + w, y, F); m.use(T.snow, SNOW).sheet((u, v) => [x + w * u, y + v * 70 + noise(u * 9, v * 4, x) * 3, F + 8 - v * 80], 14, 8); m.use(T.brickFar, BRICK[2]).box(x + 12, y + 20, F - 70, x + 44, y + 104, F - 46); m.use(T.snow, SNOW).soft(x + 10, y + 103, F - 72, x + 46, y + 108, F - 44, 2); for (let q = x + 14; q < x + w - 20; q += 34) if (r() < .35) m.use(T.window, [.5, .29, .12]).quad([q, y - 60, F + 1], [q + 17, y - 60, F + 1], [q + 17, y - 26, F + 1], [q, y - 26, F + 1]); x += w; }
  { const [sx] = at(.66, 0, -2300), sy = at(0, eaves + .3, -2300)[1], z = -2300; m.use(T.brickFar, '#a89272').box(sx - 48, sy - 600, z - 96, sx + 48, sy, z); m.use(T.snow, '#c4cede').lathe([[62, 0], [0, 230]], sx, sy, z - 48, 8); m.use(T.window, [.42, .25, .1]).quad([sx - 11, sy - 74, z + 1], [sx + 11, sy - 74, z + 1], [sx + 11, sy - 24, z + 1], [sx - 11, sy - 24, z + 1]); }
  m.use(T.snow, SNOW).sheet((u, v) => { const zz = -176 + (Z + 176) * v, X = (u - .5) * 1600, rut = abs(abs(v - .48) - .06) < .022 ? -3 : 0; return [X, base + noise(X * .012, zz * .02, seed) * 3 + noise(X * .07, zz * .07, 2) * .8 + rut, zz]; }, 90, 110);
  if (post) lamp(m, at(post[0], post[1], post[2]), base); lamp(m, [at(.8, 0, -930)[0], base + 128, -930], base); lamp(m, [at(-.2, 0, -930)[0], base + 128, -930], base);
  if (tree !== null) { const p = at(tree, 0, -640); branch(m, [p[0], base, -640], -.05, 0, at(0, .12, -640)[1] - base, 6, r, 0); branch(m, [p[0] - .05 * (at(0, .12, -640)[1] - base), at(0, .12, -640)[1] - 1, -640], -.12, 0, 40, 4.4, r, 6); }
  m.light([x0 - 1500, E + 1500, -380], 60, k([.52, .68, 1], 5e6), 'out');
}
