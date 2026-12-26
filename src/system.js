import * as K from './tokens.js';
import { Ink } from './ink.js';
import { ACTS } from './outdoors.js';
import { sparkler } from './sparks.js';
import { head, person, cat } from './people.js';
import { Scene, Room, lightPath } from './scene.js';
import { streetBack, streetLive, curtain, leaves, STREET, WINDOWS } from './street.js';
import { ROOMS } from './rooms.js';
import { Sound, CUES } from './sound.js';
const { COLOR, LIGHT, SECOND_LOOK: S2, GOODBYE: G, MIDNIGHT: M, FLY } = K, $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- live specimens ----------
const room = new Room('living', 2.4), street = new Scene({ box: STREET, scale: 3, back: streetBack, live: streetLive }), pt = { x: 470, y: 775, tx: 470, ty: 775 }, w = (t, a, b = 0) => Math.sin(t * a + b);
const text = (g, s, x, y, bold) => { g.fillStyle = '#000'; g.font = `${bold ? 700 : 500} 15px ${getComputedStyle(document.body).fontFamily}`; g.fillText(s, x, y); };
const DRAW = {
  passing(I, t) { ['dog', 'tree', 'sled', 'gifts', 'jog', 'fox'].forEach((k, i) => { const c = I.ctx; c.save(); c.translate([60, 400, 600, 760, 940, 1110][i], 178); ACTS[k].draw(I, t, k === 'dog' && t % 8 > 4.5); c.restore(); }); I.piece('pv'); I.line(4, 180, 1176, 180, { w: 2 }); },
  line(I, t, g) {
    const W = [[K.LINE.hair, 'Hair: folds, bricks'], [K.LINE.pen, 'Pen: almost everything'], [K.LINE.bold, 'Bold: ground, door frame']];
    W.forEach(([v, n], i) => { I.piece('w' + i); I.line(4, 26 + i * 58, 330, 26 + i * 58, { w: v }); text(g, n, 4, 54 + i * 58); });
    I.piece('sq'); I.rect(420, 24, 150, 130, { w: 2 }); text(g, 'Corners don’t quite meet', 420, 190); I.piece('puff'); I.puffs([640, 150, .5, 660, 90, .5, 720, 50, .5, 790, 80, .5, 810, 150, .16, 720, 160, .16, 640, 150, 0], { close: true, w: 2 }); text(g, 'Snow is made of cusps', 640, 190);
    ['stripe', 'check', 'dots', 'stipple', 'hatch'].forEach((x, i) => { I.piece('tx' + x); I.blob([890 + (i % 3) * 96, 20 + (i / 3 | 0) * 92, 966 + (i % 3) * 96, 24 + (i / 3 | 0) * 92, 962 + (i % 3) * 96, 92 + (i / 3 | 0) * 92, 886 + (i % 3) * 96, 90 + (i / 3 | 0) * 92], { tex: x, w: 1.9 }); }); text(g, 'Five patterns, one per person', 884, 222);
  },
  cast(I, t) {
    const y = 218, P = [
      { hair: 'granny', glasses: true, top: 'ink', skirt: true, h: 156, near: [9, 4, 17, -8 + w(t, 3) * 3], mouth: 'laugh' }, { hair: 'bald', tash: true, topTex: 'check', h: 172, mouth: 'grin', hat: 'stripe' }, { hair: 'pony', top: 'ink', bot: 'fig', skirt: true, h: 112, headK: 1.3, near: [10, -6, 17, -20 + w(t, 6) * 3], mouth: 'smile' }, { hair: 'curly', glasses: true, top: 'ink', bot: 'fig', h: 168, mouth: 'smile', near: [8, 12, 4, 5] }, { hair: 'long', topTex: 'dots', h: 166, mouth: 'o', near: [10, 4, 18, -10] },
      { hair: 'short', beard: 'ink', topTex: 'stripe', h: 184, mouth: 'laugh' }, { hair: 'spiky', topTex: 'stripe', h: 104, headK: 1.3, mouth: 'flat', eyes: 'shut', near: [-2, 13, 6, 22] }, { hair: 'bun', top: 'ink', bot: 'fig', h: 162, mouth: 'grin' }, { hair: 'bald', glasses: true, beard: 'fig', top: 'ink', h: 164, mouth: 'smile', hat: true }, { hair: 'bob', h: 82, headK: 1.42, mouth: 'grin', near: [8, -8, 13, -22 + w(t, 5) * 3] }];
    P.forEach((p, i) => person(I, { name: 'c' + i, x: 64 + i * 117, y, f: i % 3 === 1 ? -1 : 1, look: w(t, .7, i) * .8, ...p })); I.piece('gl'); I.line(4, y + 1, 1176, y + 1, { w: 2 });
  },
  hair(I) { ['short', 'curly', 'long', 'bob', 'bun', 'pony', 'spiky', 'flop', 'bald', 'granny', 'baby'].forEach((hair, i) => { I.piece('h' + hair); head(I, 48 + i * 107, 58, hair === 'baby' ? 22 : 29, { hair }); }); },
  faces(I) { [['open', 'smile'], ['happy', 'laugh'], ['open', 'grin'], ['shut', 'flat', 1], ['open', 'o', 1], ['shut', 'snore'], ['peek', 'grin'], ['open', 'flat', -1], ['happy', 'smile']].forEach(([eyes, mouth, brow = 0], i) => { I.piece('f' + i); head(I, 48 + i * 133, 58, 30, { hair: ['short', 'curly', 'bob', 'bun', 'flop', 'bald', 'bald', 'long', 'granny'][i], tash: i === 5 || i === 6, eyes, mouth, brow }); }); },
  cat(I, t) { cat(I, 90, 112, 1.6, { look: -.6, tail: w(t, 1.4) }); cat(I, 330, 112, 1.6, { look: w(t, .8), tail: w(t, 1.1) }); cat(I, 590, 112, 1.6, { loaf: true, look: .5 }); cat(I, 860, 112, 1.1, { look: 0, tail: w(t, 2) }); cat(I, 1080, 112, 1.6, { loaf: true, f: -1, look: -.4 }); I.piece('cg'); I.line(4, 113, 1176, 113, { w: 2 }); },
};
const BIG = {
  now(g, t) { room.paint(g, 'now', t, { hours: 1.2, look: 0 }); }, then(g, t) { room.paint(g, 'then', t, { look: -1 }); }, next(g, t) { room.paint(g, 'next', t, { look: -1, hatSaved: true, id: 'n' }); },
  window(g, t) {
    street.paint(g, 'now', t, { look: 0, id: 0 }); const v = +$('part').value, a = K.clamp(v / .55), o = K.clamp((v - .3) / .7) * 2;
    for (const k of ['bed', 'bath', 'kids']) { const q = WINDOWS[k], I = new Ink(g); if (o > .02) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); street.paint(g, 'then', t); g.restore(); } else { I.rect(q.x, q.y, q.w, q.h, { stroke: false }); } I.piece('cw' + k); I.rect(q.x, q.y, q.w, q.h, { fill: null, w: 1.8 }); curtain(I, q.x, q.y, q.w, q.h, o, t); I.piece('leaf' + k); leaves(I, q, a); }
  },
  try(g, t) { room.paint(g, 'now', t, { hours: 1.2, look: 0 }); pt.x += (pt.tx - pt.x) * .16; pt.y += (pt.ty - pt.y) * .16; const { x, y } = pt, r = LIGHT.room; g.save(); lightPath(g, x, y, r, t); g.clip(); room.paint(g, 'then', t, { look: -1 }); g.restore(); g.save(); g.translate(pt.tx, pt.ty); g.scale(.6, .6); sparkler(g, 0, 0, t, { mode: 'room' }); g.restore(); },
};

const specs = [...document.querySelectorAll('canvas[data-spec]')].map(c => { const [x, y, w, h] = c.dataset.box.split(' ').map(Number); c.style.aspectRatio = w / h; c.setAttribute('aria-hidden', 'true'); return { c, g: c.getContext('2d'), k: c.dataset.spec, x, y, w, h, on: false, tick: -1 }; });
const see = new IntersectionObserver(es => es.forEach(e => specs.find(s => s.c === e.target).on = e.isIntersecting), { rootMargin: '120px' }); specs.forEach(s => see.observe(s.c));
function frame(ms) {
  const t = calm ? 1.3 : ms / 1000, q = Math.floor(t * K.FPS);
  for (const s of specs) { if (!s.on) continue; const live = s.k === 'try' || s.k === 'window'; if (!live && s.tick === q) continue; s.tick = q; const W = Math.round(s.c.clientWidth * Math.min(2, devicePixelRatio)), H = Math.round(W * s.h / s.w); if (s.c.width !== W || s.c.height !== H) { s.c.width = W; s.c.height = H; } const z = W / s.w, g = s.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(z, 0, 0, z, -s.x * z, -s.y * z); g.lineCap = g.lineJoin = 'round'; if (BIG[s.k]) BIG[s.k](g, t); else DRAW[s.k](new Ink(g, { boil: calm ? 0 : q % 3, rich: true }), q / K.FPS, g); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
$('try').onpointermove = e => { const b = $('try').getBoundingClientRect(); pt.tx = 172 + (e.clientX - b.left) / b.width * 780; pt.ty = 574 + (e.clientY - b.top) / b.height * 312; };

// ---------- facts, straight from the tokens ----------
document.querySelectorAll('[data-t]').forEach(e => e.textContent = e.dataset.t.split('.').reduce((o, k) => o[k], K));
const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
document.querySelectorAll('[data-contrast]').forEach(e => e.textContent = ((lum(COLOR[e.dataset.contrast]) + .05) / .05).toFixed(1) + ' to 1');
$('mats').innerHTML = [['Walnut', '#4a2a18', 1], ['Oak', '#a87443', 0], ['Cream', '#e6d6b8', 0], ['Cognac', '#8a5326', 1], ['Rust', '#a4431f', 1], ['Moss', '#3f4a2a', 1], ['Bottle', '#3b6350', 1], ['Night', '#2f4a70', 1], ['Brass', '#d9a14a', 0]].map(([n, c, l]) => `<span style="background:${c};color:${l ? '#fff' : '#000'}">${n}</span>`).join('');
$('roomlist').innerHTML = Object.entries(ROOMS).map(([k, r]) => `<button aria-pressed="false"><img src="/rooms/${k}-now.webp" alt="${r.name}, tonight" loading="lazy"><img class="lit" src="/rooms/${k}-lit.webp" alt="" loading="lazy"><span>${r.name}</span></button>`).join(''); $('roomlist').onclick = e => { const b = e.target.closest('button'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); };
const bars = (id, list, max, col) => $(id).innerHTML = list.map(([n, a, len]) => `<div><span>${n}</span><span class="bar"><i style="left:${a / max * 100}%;width:${Math.max(0, len / max * 100)}%;background:${col}"></i></span><span>${a.toFixed(1)} s</span></div>`).join('');
bars('t1', [['The door opens, all noise', G.open, G.slam - G.open], ['It shuts', G.slam, .1], ['Silence', G.slam + .1, G.hush - G.slam - .1], ['Rooms go dark, one by one', G.hush, G.stagger * 7 + G.fly]], 8, COLOR.then);
bars('t2', [['Lean in', 0, FLY.in * .5], ['The window opens', FLY.in * FLY.sash[0], FLY.in * FLY.sash[1]], ['The curtains go', FLY.in * FLY.curtain[0], FLY.in * FLY.curtain[1]], ['Through', FLY.in * .4, FLY.in * .6]], 8, COLOR.paper);
bars('t3', [['Everyone freezes', S2.freeze, S2.shut - S2.freeze], ['He opens one eye', S2.eye, S2.shut - S2.eye], ['He smiles', S2.smile, 2.2], ['Pretends to sleep again', S2.shut, .5], ['They giggle', S2.giggle, .9]], 8, COLOR.then);
bars('t4', [['The week runs past', 0, M.spin], ['Five strikes push the night out', M.count, M.countStep * 5], ['Quiet', M.black, M.buzz[0] - M.black], ['Texts arrive, each lights a window', M.buzz[0], M.buzz[7] - M.buzz[0]], ['Four fireworks', M.show, 5.5], ['Next year opens up', M.dawn, M.dawnLen], ['It settles into your hand', M.gather, M.stagger * 7 + M.fly]], 21, COLOR.next);
const snd = new Sound(); let band = null; const MIX = [['The empty house', { dream: .9 }], ['The full house', { party: .7, dream: .4, chat: .5 }], ['Next year', { party: .8, dream: .8, chat: .3, key: 2 }]];
$('music').append(...MIX.map(([n, m], i) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = n; b.setAttribute('aria-pressed', false); b.onclick = () => { snd.start(); band = band === i ? null : i; snd.mix(band === null ? {} : m); [...$('music').children].forEach((c, j) => { c.setAttribute('aria-pressed', j === band); c.style.background = j === band ? COLOR.then : ''; }); }; return b; }));
 $('sounds').append(...CUES.map(([k, n]) => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = n; b.onclick = () => { snd.start(); snd.play(k); }; return b; }));
const links = [...document.querySelectorAll('nav a[href^="#"]')], spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.getAttribute('href') === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-20% 0px -70% 0px' }); document.querySelectorAll('section').forEach(s => spy.observe(s));
