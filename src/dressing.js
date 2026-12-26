// Doing the house up: a tin of crayons, a box of decorations, and somewhere to put them.
// main.js lends it the page (where things are, how to draw); everything you do ends up in gift.mine.dress.
import { gift } from './cards.js';
import { Ink } from './ink.js';
import { PARTS } from './parts.js';
import { CRAYONS, KINDS, kindsFor, nameOf, tidyDress, decoAt, sprite, originOf } from './deco.js';
import { lerp } from './tokens.js';

const $ = id => document.getElementById(id), el = (tag, p = {}, ...kids) => { const e = Object.assign(document.createElement(tag), p); e.append(...kids); return e; };
const cap = s => s[0].toUpperCase() + s.slice(1), WAX = 'crayon', RUB = 'rubber';

export function dressing({ at, pick, spotOf, middle, snapshot, sound, say, changed, scale }) {
  const D = { on: false, place: null, tool: WAX, colour: '#d2452f', lift: 0, hover: null, held: null, last: -1, x: 0, y: 0 }, undo = [], tray = $('tray'), hint = $('trayhint');
  const now = () => gift.now.dress || { paint: {}, deco: {} }, list = () => now().deco[D.place] || [], copy = () => structuredClone(now());
  const keep = (d, quiet) => { gift.dress(tidyDress(d)); changed(); if (!quiet) ui(); }, remember = () => { undo.push(copy()); if (undo.length > 80) undo.shift(); };

  // ---------- the tray ----------
  const doodle = i => { const c = el('canvas', { width: 88, height: 88 }), g = c.getContext('2d'), K = KINDS[i], [a, b, x, y] = K.string ? [-4, -6, 50, 34] : K.box, z = Math.min(66 / (x - a), 68 / (y - b)); g.setTransform(z, 0, 0, z, 44 - (a + x) / 2 * z, 44 - (b + y) / 2 * z); K.draw(new Ink(g, { ws: Math.min(1.5, 1.55 / z) }).piece('deco' + i), D.colour, 46, 4, 1); return c; };
  const icon = { [WAX]: c => `<svg viewBox="0 0 44 44" aria-hidden="true"><path d="M13 31 27 9l8 5-14 22-9 4z" fill="${c}"/><path d="m13 31 8 5M24 14l8 5M12 40l2-4"/></svg>`, [RUB]: () => '<svg viewBox="0 0 44 44" aria-hidden="true"><path d="m9 27 14-16 12 10-14 16h-7z" fill="#fff"/><path d="m16 19 12 10M18 38h18"/></svg>' };
  const pen = el('input', { type: 'color', value: '#c96f8f', className: 'sr' }), any = el('label', { className: 'dab any', title: 'Any colour' }, pen); pen.setAttribute('aria-label', 'Any colour'); pen.oninput = () => colour(pen.value); pen.onclick = () => colour(pen.value);
  const dabs = Object.entries(CRAYONS).map(([c, n]) => { const b = el('button', { type: 'button', className: 'dab', title: cap(n), onclick: () => { colour(c); sound('paper'); } }); b.style.background = c; b.setAttribute('aria-label', cap(n)); b.dataset.c = c; return b; }); $('tin').append(...dabs, any);
  function colour(c) { D.colour = c; if (D.tool === RUB) D.tool = WAX; tools(); ui(); }
  function tools() { const at = $('box').scrollLeft; $('box').replaceChildren(...[WAX, RUB, ...kindsFor(D.place)].map(t => { const id = t.i ?? t, b = el('button', { type: 'button', className: 'tool', title: t.name ? cap(t.name) : t === WAX ? 'Crayon' : 'Rubber' }); b.setAttribute('aria-label', t.name ? `Put up ${t.name}` : t === WAX ? 'Colour things in' : 'Rub things out'); b.dataset.t = id; if (t.name) b.append(doodle(id)); else b.innerHTML = icon[t](D.colour); b.onclick = e => { D.tool = id; sound('paper'); ui(); if (e.detail === 0 && t.name) byKey(id); }; return b; })); $('box').scrollLeft = at; }
  function ui() {
    for (const b of dabs) b.setAttribute('aria-pressed', b.dataset.c === D.colour); any.dataset.on = !CRAYONS[D.colour]; any.style.setProperty('--c', D.colour); for (const b of $('box').children) b.setAttribute('aria-pressed', b.dataset.t === String(D.tool)); $('undo').disabled = !undo.length;
    const K = KINDS[D.tool]; hint.textContent = D.tool === WAX ? 'Tap anything to colour it in.' : D.tool === RUB ? 'Tap anything to rub it out.' : K.string ? `Drag to hang ${K.name}.` : `Tap to put up ${K.name}.`;
    if (D.on) $('parts').replaceChildren(...Object.entries(PARTS[D.place]).map(([k, n]) => { const b = el('button', { type: 'button', textContent: `Colour ${n}`, onclick: () => fill(k, spotOf(D.place, k)) }); b.onfocus = () => { D.hover = k; }; b.onblur = () => { D.hover = null; }; return b; }));
  }
  function byKey(i) { const [x, y] = local(...middle()); remember(); const d = copy(), L = d.deco[D.place] ??= []; L.push([i, x, y, KINDS[i].string ? 120 : 0, 0, D.colour]); keep(d); D.last = list().length - 1; say(`${cap(KINDS[i].name)}. Arrow keys move it, Delete takes it down.`); sound('drop', 3); }

  // ---------- doing things ----------
  const local = (x, y) => { const [a, b] = originOf(D.place); return [Math.round(x - a), Math.round(y - b)]; };
  function fill(k, where) {
    const c = D.tool === RUB ? null : D.colour, d = copy(), p = d.paint[D.place] ??= {}; if ((p[k] || null) === c) return; remember(); snapshot(where); if (c) p[k] = c; else delete p[k]; keep(d); sound(c ? 'scribble' : 'paper'); say(c ? `${cap(PARTS[D.place][k])}: ${nameOf(c)}.` : `${cap(PARTS[D.place][k])}: back to how it was.`);
  }
  const put = (n, f) => { const d = copy(); f(d.deco[D.place], d); keep(d, true); };
  D.down = e => {
    const [wx, wy] = at(e.clientX, e.clientY); let [x, y] = local(wx, wy); const n = decoAt(list(), x, y, e.pointerType === 'touch' ? 9 : 5), K = KINDS[D.tool];
    D.held = null; D.moved = false; D.x0 = e.clientX; D.y0 = e.clientY;
    const end = K?.string && list().map(q => KINDS[q[0]].string ? [[q[1], q[2]], [q[1] + q[3], q[2] + q[4]]] : []).flat().find(p => Math.hypot(p[0] - x, p[1] - y) < 13); if (end) [x, y] = end; // carry on from the end of the last string
    if (n >= 0 && !end) { const q = list()[n]; D.held = { n, from: q, dx: q[1] - x, dy: q[2] - y, tap: true }; return; }
    if (K) { remember(); const d = copy(), L = d.deco[D.place] ??= []; if (L.length >= 60) { undo.pop(); say('That’s all the drawing pins used up. Rub something out first.'); hint.textContent = 'That’s all the drawing pins used up. Rub something out first.'; return; } L.push([D.tool, x, y, 0, 0, D.colour]); keep(d, true); D.last = list().length - 1; D.held = { n: D.last, fresh: true, string: !!K.string, x, y, dx: 0, dy: 0 }; if (!K.string) sound('drop', 3); return; }
    D.dab = [wx, wy]; D.hover = pick(wx, wy); // colours when you let go, so a drag can look around instead
  };
  D.move = e => {
    const [wx, wy] = at(e.clientX, e.clientY), [x, y] = local(wx, wy), h = D.held; D.x = wx; D.y = wy; D.seen = e.pointerType !== 'touch' || !!h; if (e.pointerType === 'touch' && !h) { D.hover = null; if (D.dab && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) > 9) D.dab = null; return; } if (D.dab && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) > (e.pointerType === 'touch' ? 9 : 14)) D.dab = null; if (!h) { D.over = decoAt(list(), x, y); D.hover = D.tool === WAX || D.tool === RUB ? D.over < 0 ? pick(wx, wy) : null : null; return; }
    D.hover = null; if (!D.moved && Math.hypot(e.clientX - D.x0, e.clientY - D.y0) < 7) return; if (!D.moved) { D.moved = true; if (!h.fresh) remember(); h.tap = false; }
    put(h.n, L => { const q = L[h.n]; if (!q) return; if (h.string) { q[3] = x - h.x; q[4] = y - h.y; } else { q[1] = x + h.dx; q[2] = y + h.dy; } });
  };
  D.up = cancelled => { if (cancelled) D.dab = null; if (!D.seen || D.held?.touch || cancelled) D.hover = null;
    const h = D.held, q = D.dab; D.held = D.dab = null; if (q) { const k = pick(...q); if (k) fill(k, q); else sound('paper'); if (!D.seen) D.hover = null; return; } if (!h) return; D.last = h.n; if (h.string && !D.moved) put(h.n, L => { L[h.n][1] -= 60; L[h.n][3] = 120; }); if (h.string || D.moved) sound('drop', 3);
    if (h.tap) { const q = list()[h.n]; if (D.tool === RUB) { remember(); const d = copy(); d.deco[D.place].splice(h.n, 1); if (!d.deco[D.place].length) delete d.deco[D.place]; keep(d); sound('paper'); say(`${cap(KINDS[q[0]].name)} taken down.`); D.last = -1; } else if (q[5] !== D.colour) { remember(); put(h.n, L => { L[h.n][5] = D.colour; }); sound('scribble'); } } ui();
  };
  D.key = e => {
    if (!D.on) return false; if (e.key === 'Escape') { D.close(); return true; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); back(); return true; }
    const s = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key], q = list()[D.last]; if (!q) return false; if (s) { e.preventDefault(); put(D.last, L => { L[D.last][1] += s[0]; L[D.last][2] += s[1]; }); return true; } if (e.key === 'Delete' || e.key === 'Backspace') { remember(); put(D.last, (L, d) => { L.splice(D.last, 1); if (!L.length) delete d.deco[D.place]; }); D.last = -1; ui(); return true; } return false;
  };
  function back() { const d = undo.pop(); if (!d) return; snapshot(); keep(d); D.last = -1; sound('paper'); say('Undone.'); }

  // ---------- coming and going ----------
  D.open = place => { Object.assign(D, { on: true, place, tool: WAX, hover: null, held: null, dab: null, last: -1, seen: false }); undo.length = 0; tray.hidden = false; tools(); ui(); $('box').scrollLeft = $('tin').scrollLeft = 0; $('done').textContent = 'Done'; say(place === 'street' ? 'Pick a crayon and colour the house in, or put up some decorations.' : 'Pick a crayon and colour the room in, or put up some decorations.'); changed(); };
  D.close = () => { D.on = false; D.held = D.hover = null; tray.hidden = true; changed(); D.closed?.(); };
  $('undo').onclick = back; $('done').onclick = D.close;
  D.tick = dt => { D.lift = lerp(D.lift, D.on ? 1 : 0, 1 - .0009 ** dt); if (D.lift < .002) D.lift = 0; if (D.lift > .998) D.lift = 1; return D.lift; };
  D.height = () => (D.tall ??= 0, tray.hidden ? D.tall : D.tall = tray.offsetHeight);
  // What's in your hand: the crayon, or the thing you're about to put up.
  D.cursor = (g, x, y, v) => {
    if (D.held || !D.seen) return; const K = KINDS[D.tool]; g.save(); g.translate(x, y);
    if (D.over >= 0 && D.over !== undefined) { g.strokeStyle = '#000'; g.lineWidth = 3.4; g.beginPath(); for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { g.moveTo(a * 3, b * 3); g.lineTo(a * 11, b * 11); } g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.stroke(); }
    else if (K && !K.string) { const z = scale(), c = sprite([D.tool, 0, 0, 0, 0, D.colour], z, 1, D.place !== 'street'); g.globalAlpha = .75; g.drawImage(c, c.ox * v, c.oy * v, c.width / z * v, c.height / z * v); }
    else if (D.tool === RUB) { g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#000'; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-3, 1); g.lineTo(8, -12); g.lineTo(18, -4); g.lineTo(7, 9); g.lineTo(1, 9); g.closePath(); g.fill(); g.stroke(); }
    else { g.lineJoin = 'round'; g.lineWidth = 1.6; g.strokeStyle = '#000'; g.fillStyle = D.colour; g.beginPath(); g.moveTo(0, 0); g.lineTo(3, -9); g.lineTo(15, -27); g.lineTo(23, -22); g.lineTo(11, -4); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(3, -9); g.lineTo(11, -4); g.moveTo(13, -24); g.lineTo(21, -19); g.stroke(); } g.restore();
  };
  D.clear = () => { undo.length = 0; }; return D;
}
