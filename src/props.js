// Things that turn up in more than one place.
export const GROUND = 600;
// Snow on a ledge from x0 to x1: soft puffs with crisp cusps.
export const lobes = (I, x0, x1, y, h, n, o = {}) => { const p = [], w = (x1 - x0) / n; for (let i = 0; i <= n; i++) p.push(x0 + i * w, y - (i && i < n ? h * (.25 + .2 * Math.sin(i * 3 + x0)) : 0), h / w * (.62 + .22 * Math.sin(i * 2.3 + x0))); I.plain(() => I.puffs(p, o)); };
// Snow melting over an edge.
export const drips = (I, x, y, list) => { const p = [x, y, 0]; let q = x; list.forEach(([w, d], i) => { p[p.length - 1] = -d / w; q += w; p.push(q, y, 0); }); I.plain(() => I.puffs(p)); };
export const brick = (I, x, y, w = 26, h = 11) => I.rect(x, y, w, h, { w: 1.4 });
export const sill = (I, x, y, w) => I.poly([x - 8, y, x + w + 8, y, x + w + 5, y + 10, x - 5, y + 10], { close: true, fill: 'paper', w: 1.7 });
// A window seen from inside. Snow falls past it, always.
export const bauble = (I, x, y, r = 7, fill = 'ink') => { I.line(x, y - r, x, y - r - 7, { w: 1.5 }); I.oval(x, y, r, r, { fill, w: 1.8 }); I.dot(x - r * .3, y - r * .3, r * .22, fill === 'ink' ? 'fig' : 'ink'); };
// Clock face, used on the gable and in the living room.
export const clockFace = (I, x, y, r, hours) => { I.oval(x, y, r, r, { w: 2.6, fill: 'paper' }); for (let i = 0; i < 12; i++) { const a = i * .5236; I.dot(x + Math.cos(a) * r * .78, y + Math.sin(a) * r * .78, (i % 3 ? .04 : .08) * r); } const m = hours % 1 * 6.283 - 1.571, h = hours / 12 * 6.283 - 1.571; I.line(x, y, x + Math.cos(h) * r * .44, y + Math.sin(h) * r * .44, { w: 3, amp: 0 }); I.line(x, y, x + Math.cos(m) * r * .68, y + Math.sin(m) * r * .68, { w: 2, amp: 0 }); I.dot(x, y, r * .1); };
// A hat somebody designed. n: points, c: colour, x: pattern, d: what they drew on it.
export const HATS = { colours: ['#ffffff', '#ffd23f', '#ff9478', '#000000'], names: ['White', 'Yellow', 'Coral', 'Black'], patterns: [undefined, 'stripe', 'dots', 'check'], called: ['Plain', 'Stripes', 'Dots', 'Checks'] };
export const plainHat = () => ({ n: 3, c: 0, x: 1, d: [] });
export function tidyHat(o) { if (!o || typeof o !== 'object') return null; const q = (v, a, b) => Math.min(b, Math.max(a, Math.round(+v) || 0)); let left = 500; return { n: q(o.n, 2, 7), c: q(o.c, 0, 3), x: q(o.x, 0, 3), d: (Array.isArray(o.d) ? o.d : []).slice(0, 24).map(s => (Array.isArray(s) ? s : []).slice(0, 160).map(v => q(v, 0, 100))).filter(s => s.length > 1 && (left -= s.length) > 0) }; }
// at(u, v) says where a spot on the hat lands: u from -1 to 1 across, v from 0 at the brim to 1 at the tips.
export function drawHat(I, hat, at, pen = 1.8) {
  const c = I.ctx, black = hat.c === 3, p = [...at(-.92, 0)], N = hat.n * 2; for (let i = 0; i <= N; i++) p.push(...at(-1.12 + 2.24 * i / N, i % 2 ? 1 : i && i < N ? .5 : .66)); p.push(...at(.92, 0)); I.piece('hat'); const P = I.poly(p, { close: true, fill: HATS.colours[hat.c], stroke: false });
  const ink = I.ink; if (black) I.ink = '#fff'; const s = I.s; if (hat.x) { I.piece('hat'); I.poly(p, { close: true, tex: HATS.patterns[hat.x], stroke: false }); } c.save(); c.clip(P); c.strokeStyle = I.ink; c.lineWidth = pen; c.lineCap = c.lineJoin = 'round'; for (const d of hat.d) { c.beginPath(); for (let i = 0; i + 1 < d.length; i += 2) c.lineTo(...at(d[i] / 50 * 1.12 - 1.12, 1 - d[i + 1] / 100)); if (d.length === 2) { const [a, b] = at(d[0] / 50 * 1.12 - 1.12, 1 - d[1] / 100); c.lineTo(a + .1, b); } c.stroke(); } c.restore(); I.ink = ink; I.piece('hat'); I.poly(p, { close: true, w: 1.9 }); I.s = s;
}
export const paperHat = (I, x, y, crumpled, rot = 0) => { const c = I.ctx; c.save(); c.translate(x, y); c.rotate(rot); I.piece('hat'); I.poly(crumpled ? [-15, 0, -19, -9, -9, -8, -10, -17, 0, -9, 6, -18, 9, -8, 18, -11, 13, 0] : [-17, 0, -19, -17, -11, -10, -5, -21, 2, -11, 9, -21, 12, -10, 20, -15, 17, 0], { close: true, fill: 'fig', tex: 'stripe', w: 2 }); c.restore(); };
