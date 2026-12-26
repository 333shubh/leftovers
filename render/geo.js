// Builds every object out of plain maths. No models, no photos.
// Units are centimetres: x right, y up from the floor, z towards you.
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V = { add, sub, mul, cross, len, norm };
export function rng(seed) { let s = seed >>> 0; return (a = 0, b = 1) => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + (b - a) * ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 ^ 73856093); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296 * 2 - 1; };
export function noise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t; return L(L(L(h3(X, Y, Z), h3(X + 1, Y, Z), u), L(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v), L(L(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), L(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w); }
export const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);

export class Mesh {
  constructor() { this.tri = []; this.lights = []; this.glows = []; this.M = [p => p]; this.mat = 0; this.col = [1, 1, 1]; }
  use(mat, col) { this.mat = mat; if (col) this.col = typeof col === 'string' ? hex(col) : col; return this; }
  // Name what's drawn inside fn, so it can be painted a different colour later.
  as(name, fn) { const q = this.part; this.part = name; fn(); this.part = q; return this; }
  // Move, turn (degrees) and scale everything drawn inside fn.
  at([x, y, z], [rx = 0, ry = 0, rz = 0], fn, s = 1) {
    const R = [rx, ry, rz].map(a => a * Math.PI / 180), [a, b, c] = R, up = this.M[this.M.length - 1];
    this.M.push(p => { let [X, Y, Z] = mul(p, s), t; t = Y * Math.cos(a) - Z * Math.sin(a); Z = Y * Math.sin(a) + Z * Math.cos(a); Y = t; t = X * Math.cos(b) + Z * Math.sin(b); Z = -X * Math.sin(b) + Z * Math.cos(b); X = t; t = X * Math.cos(c) - Y * Math.sin(c); Y = X * Math.sin(c) + Y * Math.cos(c); X = t; return up([X + x, Y + y, Z + z]); }); fn(this); this.M.pop(); return this;
  }
  where(p) { return this.M[this.M.length - 1](p); }
  light(p, r, color, group = 'all', disc = 0) { this.lights.push({ p: this.where(p), r, color, group, disc }); return this; }
  // Shared vertices give soft shading, so weld by position.
  emit(vs, fs, weld = true, colorOf) {
    const m = this.M[this.M.length - 1], P = vs.map(m), N = P.map(() => [0, 0, 0]), key = new Map(), id = P.map((p, i) => { if (!weld) return i; const k = p.map(v => Math.round(v * 200)).join(); if (!key.has(k)) key.set(k, i); return key.get(k); });
    const F = []; for (const [a, b, c] of fs) { const n = cross(sub(P[b], P[a]), sub(P[c], P[a])); if (len(n) < 1e-7) continue; F.push([a, b, c]); for (const i of [a, b, c]) N[id[i]] = add(N[id[i]], n); }
    for (const [a, b, c] of F) this.tri.push({ v: [P[a], P[b], P[c]], n: [a, b, c].map(i => norm(N[id[i]])), mat: this.mat, part: this.part, col: colorOf ? colorOf(a) : this.col });
    return this;
  }
  quad(a, b, c, d) { return this.emit([a, b, c, d], [[0, 1, 2], [0, 2, 3]], false); }
  box(x0, y0, z0, x1, y1, z1) { const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]; for (const [a, b, d, e] of [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]]) this.quad(c[a], c[b], c[d], c[e]); return this; }
  // A soft box: rounded edges, plump faces, a little rumple. Most furniture is this.
  soft(x0, y0, z0, x1, y1, z1, r = 2, { puff = 0, rumple = 0, freq = .08, n = 5, sag } = {}) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; r = Math.min(r, ...h);
    const line = q => { const o = []; for (const a of [0, .2, .45, .72]) o.push(-q + r * a); const inner = q - r, m = puff || rumple || sag ? Math.max(n, Math.ceil(inner / (rumple ? 2.6 : 5))) : 1; for (let i = 0; i <= m; i++) o.push(-inner + 2 * inner * i / m); for (const a of [.72, .45, .2, 0]) o.push(q - r * a); return o; }, G = h.map(line), vs = [], fs = [];
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, U = G[u], W = G[v], o = vs.length;
      for (const a of U) for (const b of W) { const p = [0, 0, 0]; p[ax] = s * h[ax]; p[u] = a; p[v] = b; const q = p.map((t, i) => Math.max(-(h[i] - r), Math.min(h[i] - r, t))), d = norm(sub(p, q)); let w = add(q, mul(d, r)); const e = w.map((t, i) => t / h[i]);
        if (puff) w = w.map((t, i) => t + Math.sign(e[i]) * puff * Math.abs(e[i]) ** 3 * Math.max(0, 1 - e[(i + 1) % 3] ** 2) ** .7 * Math.max(0, 1 - e[(i + 2) % 3] ** 2) ** .7);
        if (rumple) { const k = rumple * (noise((w[0] + c[0]) * freq, (w[1] + c[1]) * freq, (w[2] + c[2]) * freq) + .5 * noise((w[0] + c[0]) * freq * 2.7, (w[1] + c[1]) * freq * 2.7 + 9, (w[2] + c[2]) * freq * 2.7)); w = add(w, mul(d, k)); }
        if (sag) w[1] += sag(w[0] + c[0], w[1] + c[1], w[2] + c[2]); vs.push(add(w, c)); }
      const m = W.length; for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = o + i * m + j, q = [a, a + m, a + m + 1, a + 1]; if (s < 0) q.reverse(); fs.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); } }
    return this.emit(vs, fs);
  }
  sheet(f, nu, nv, colorOf) { const vs = [], fs = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) vs.push(f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; fs.push([a, a + nv + 1, a + nv + 2], [a, a + nv + 2, a + 1]); } return this.emit(vs, fs, true, colorOf); }
  lathe(prof, x = 0, y = 0, z = 0, seg = 28, wob) { return this.sheet((u, v) => { const k = Math.min(prof.length - 1.0001, v * (prof.length - 1)), i = Math.floor(k), t = k - i, r = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * t, h = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * t, a = -u * Math.PI * 2, q = wob ? wob(a, h) : 1; return [x + Math.cos(a) * r * q, y + h, z + Math.sin(a) * r * q]; }, seg, prof.length - 1); }
  ball(x, y, z, r, sy = 1, seg = 16) { const p = []; for (let i = 0; i <= seg / 2; i++) { const a = -Math.PI / 2 + i / (seg / 2) * Math.PI; p.push([Math.cos(a) * r, Math.sin(a) * r * sy]); } return this.lathe(p, x, y, z, seg); }
  cyl(x, y0, z, r, y1, seg = 24, r2 = r) { return this.lathe([[0, 0], [r, 0]], x, y0, z, seg).lathe([[r, 0], [r2, y1 - y0]], x, y0, z, seg).lathe([[r2, 0], [0, 0]], x, y1, z, seg); }
  tube(pts, r, seg = 8, sub_ = 6) {
    const P = []; const g = i => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sub_; k++) { const t = k / sub_, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; P.push([0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t))); } P.push(pts[pts.length - 1]);
    const R = typeof r === 'function' ? r : () => r; let up = [.13, .97, .2]; const fr = P.map((p, i) => { const d = norm(sub(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)])), s = norm(cross(d, up)); up = norm(cross(s, d)); return [p, s, up]; });
    return this.sheet((u, v) => { const [p, s, w] = fr[Math.round(u * (P.length - 1))], a = v * Math.PI * 2, q = R(u); return add(p, add(mul(s, Math.cos(a) * q), mul(w, Math.sin(a) * q))); }, P.length - 1, seg);
  }
}

// Bounding volume tree, so a ray meets a handful of triangles and not all of them.
export function pack(mesh, parts = []) {
  const T = mesh.tri, n = T.length, C = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3), order = new Uint32Array(n);
  T.forEach((t, i) => { order[i] = i; for (let k = 0; k < 3; k++) { const a = t.v[0][k], b = t.v[1][k], c = t.v[2][k]; lo[i * 3 + k] = Math.min(a, b, c); hi[i * 3 + k] = Math.max(a, b, c); C[i * 3 + k] = (a + b + c) / 3; } });
  const nodes = [null], area = b => { const x = b[3] - b[0], y = b[4] - b[1], z = b[5] - b[2]; return x * y + y * z + z * x; }, empty = () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], grow = (b, i) => { for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], lo[i * 3 + k]); b[k + 3] = Math.max(b[k + 3], hi[i * 3 + k]); } }, join = (a, b) => { for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], b[k]); a[k + 3] = Math.max(a[k + 3], b[k + 3]); } };
  const jobs = [[0, 0, n, 0]]; let deep = 0;
  while (jobs.length) {
    const [id, s, e, d] = jobs.pop(), b = empty(), cb = empty(); deep = Math.max(deep, d); for (let i = s; i < e; i++) { const t = order[i]; grow(b, t); for (let k = 0; k < 3; k++) { cb[k] = Math.min(cb[k], C[t * 3 + k]); cb[k + 3] = Math.max(cb[k + 3], C[t * 3 + k]); } }
    let best = Infinity, ax = -1, cut = 0; const B = 16;
    if (e - s > 3) for (let k = 0; k < 3; k++) { const w = cb[k + 3] - cb[k]; if (w < 1e-5) continue; const bins = Array.from({ length: B }, () => ({ n: 0, b: empty() })); for (let i = s; i < e; i++) { const t = order[i], q = Math.min(B - 1, Math.floor((C[t * 3 + k] - cb[k]) / w * B)); bins[q].n++; grow(bins[q].b, t); } const L = [], l = empty(); let c = 0; for (let i = 0; i < B - 1; i++) { join(l, bins[i].b); c += bins[i].n; L.push(c ? area(l) * c : 0); } const r = empty(); c = 0; for (let i = B - 1; i > 0; i--) { join(r, bins[i].b); c += bins[i].n; const cost = L[i - 1] + (c ? area(r) * c : 0); if (c && c < e - s && cost < best) { best = cost; ax = k; cut = i; } } }
    if (ax < 0 || (e - s <= 6 && best >= area(b) * (e - s))) { nodes[id] = [b, s, e - s]; continue; }
    const w = cb[ax + 3] - cb[ax]; let i = s, j = e - 1; while (i <= j) { const t = order[i], q = Math.min(B - 1, Math.floor((C[t * 3 + ax] - cb[ax]) / w * B)); if (q < cut) i++; else { order[i] = order[j]; order[j] = t; j--; } }
    const l = nodes.length; nodes.push(null, null); nodes[id] = [b, l, 0]; jobs.push([l, s, i, d + 1], [l + 1, i, e, d + 1]);
  }
  const W = 2048, tex = c => { const h = Math.max(1, Math.ceil(c / W)); return { w: W, h, d: new Float32Array(W * h * 4) }; }, tt = tex(n * 6), bt = tex(nodes.length * 2);
  order.forEach((o, i) => { const t = T[o], q = i * 24, c = t.col.map(v => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255)); tt.d.set([...t.v[0], t.mat, ...sub(t.v[1], t.v[0]), c[0] + c[1] * 256 + c[2] * 65536, ...sub(t.v[2], t.v[0]), parts.indexOf(t.part) + 1, ...t.n[0], 0, ...t.n[1], 0, ...t.n[2], 0], q); });
  nodes.forEach(([b, a, c], i) => bt.d.set([b[0], b[1], b[2], a, b[3], b[4], b[5], c], i * 8));
  return { tt, bt, n, nodes: nodes.length, deep };
}
