import { COLOR, LIGHT, SNOW, GOODBYE as G, FLY, MIDNIGHT as M, SECOND_LOOK as S2, clamp, lerp, ramp, easeInOut, easeOut } from './tokens.js';
import { Ink, noise } from './ink.js';
import { Scene, Room, loadRoom, lightPath } from './scene.js';
import { streetBack, streetLive, STREET, WINDOWS, DOORWAY, CLOCK, NEXTDOOR, NEIGHBOURS, curtain, curtained, leaves, streetDoor, partAt, partMask, partSpot } from './street.js';
import { ROOMS, STAGE, HAT, TOLD, town, romp } from './rooms.js';
import { clockFace, paperHat } from './props.js';
import { Sound } from './sound.js';
import { Outdoors, wind } from './outdoors.js';
import { gift, TAGS, write, read, openSend, openPicture, reply, another, arrive, busy, found } from './cards.js';
import { ITEMS, ALL, has, count, dressed, spotOf, record, ready, paint as paintGift, mark } from './gift.js';
import { clipOf } from './covers.js';
import { ACTS, drawAct, later } from './acts.js';
import { NOTICED } from './people.js';
import { decorate, shine } from './deco.js';
import { dressing } from './dressing.js';
import { Sky, Embers, sparkler, trail } from './sparks.js';

const $ = id => document.getElementById(id), cv = $('stage'), paper = cv.getContext('2d', { alpha: false });
let g = paper; // whatever is being drawn on right now
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const snd = new Sound(), KEYS = Object.keys(WINDOWS);
const UNCLE = { x: 575, y: 756 };

// phase: party → goodbye → street ⇄ fly ⇄ room, and street → midnight → street
const S = { phase: 'party', at: 0, era: 'then', turned: false, hours: 1.2, visited: new Set(), hat: 0, hatAt: 0, look: 0, lookAt: -1, seen: {}, snow: 0, hover: null, done: new Set() };
const EVENING = () => ({ era: 'then', turned: false, hours: 1.2, visited: new Set(), hat: 0, look: 0, lookAt: -1, seen: {}, done: new Set(), react: null }); // the first night again, nothing touched
const light = { x: 0, y: 0, tx: 0, ty: 0, r: 0, still: 0 }; // CSS pixels: the same light indoors and out
const FONT = getComputedStyle(document.body).fontFamily;
const mouse = { on: false, ui: false, pts: [] }, embers = new Embers(), sky = new Sky((k, n) => snd.play(k, n));
let out, W, H, D, V, T = 0, last = 0, shake = 0, street, near = null, room = null;

// ---------- cameras ----------
function resize() {
  W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 2);
  layout(); cv.width = W * D; cv.height = H * D;
  const s = clamp(V.v * D, 1, 3.2); if (!street || Math.abs(street.scale - s) > .05) street = new Scene({ box: STREET, scale: s, back: streetBack, live: streetLive });
  if (!out || Math.abs(out.scale - s) > .05) out = Object.assign(new Outdoors(s, calm), { jolt: [0, 0] }); sky.size(W, H); for (const k in nears) delete nears[k];
  if (room) room = openRoom(room.k); if (dress.lift) layout(dress.lift); place();
}
function layout(up = 0) { // up: the house moves over to make room for the crayons
  const tall = W < H, top = tall ? H * .2 : 84, foot = lerp(tall ? 118 : 80, dress.height() + 14, up), v = Math.min((H - top - foot) / 632, tall ? W / 640 : (W - 330) / 1000);
  V = { v, x: W / 2 - 500 * v, y: tall ? top + (H - top - foot - 632 * v) * .4 + 22 * v : top + 18 * v, tall };
}
const nears = {};
const cam = v => g.setTransform(D * v.v, 0, 0, D * v.v, D * v.x, D * v.y);
const flat = () => g.setTransform(D, 0, 0, D, 0, 0);
const wide = k => k === 'bed' ? 690 : 580; // how far you can look around
function roomCam(k) { // fills the screen by height; on narrow screens the view follows your light
  const h = H - dress.lift * dress.height(), v = Math.max(h / 306, W / STAGE.w), { cx, floor } = ROOMS[k], spare = Math.max(0, wide(k) - W / v) / 2;
  if (room && S.phase === 'room') room.pan = lerp(room.pan ?? 0, clamp((light.x / W - .5) * 2.6, -1, 1), .05); const pan = room?.pan ?? 0;
  return { v, x: W / 2 - (cx + pan * spare) * v, y: h - (floor + 26) * v };
}
const openRoom = k => ({ k, pan: room?.pan, scene: new Room(k, clamp(Math.max(H / 306, W / STAGE.w) * D, 1.5, 2.3)) });
const spot = k => k === 'hall' ? DOORWAY : NEIGHBOURS[k] || WINDOWS[k];
const toWorld = (v, x, y) => [(x - v.x) / v.v, (y - v.y) / v.v], toScreen = (v, x, y) => [x * v.v + v.x, y * v.v + v.y];

// ---------- page furniture ----------
const spots = {};
for (const k of Object.keys(ROOMS)) { const b = document.createElement('button'); b.className = 'spot'; b.innerHTML = `<span class="sr">${ROOMS[k].name}: ${k === 'hall' ? 'open the door' : 'open this window'}</span>`; b.onclick = () => enter(k); b.onpointerenter = () => { S.hover = k; prepare(k); }; b.onpointerleave = () => S.hover = null; b.onfocus = () => { if (b.matches(':focus-visible')) { S.hover = k; aimAt(k); prepare(k); } }; b.onblur = () => S.hover = null; $('spots').append(b); spots[k] = b; }
const box = (el, v, x, y, w, h) => { const [a, b] = toScreen(v, x, y), m = Math.max(0, 44 - w * v.v) / 2, n = Math.max(0, 44 - h * v.v) / 2; Object.assign(el.style, { left: a - m + 'px', top: b - n + 'px', width: w * v.v + m * 2 + 'px', height: h * v.v + n * 2 + 'px' }); };
function place() {
  for (const k in spots) { const o = spot(k); box(spots[k], V, o.x - 4, o.y - 6, o.w + 8, o.h + 14); }
  box($('knock'), V, DOORWAY.x - 14, DOORWAY.y - 8, DOORWAY.w + 28, DOORWAY.h + 40); box($('clock'), V, CLOCK.x - 24, CLOCK.y - 24, 48, 48);
}
const say = t => { $('say').textContent = t; };
const hint = t => { if ($('hint').textContent !== t) $('hint').textContent = t; };
const go = (p, back = 0) => { S.phase = p; S.at = T - back; S.fired = new Set(); ui(); };
const once = (k, when, fn) => { if (T - S.at >= when && !S.fired.has(k)) { S.fired.add(k); fn(); } };
function ui() {
  const p = S.phase, on = dress.on; document.body.dataset.phase = p; document.body.classList.toggle('dressing', on);
  $('knock').hidden = p !== 'party'; $('spots').hidden = $('clock').hidden = p !== 'street' || on; $('back').hidden = p !== 'room' || on; $('again').hidden = $('picture').hidden = p !== 'street' || on; $('skip').hidden = p !== 'midnight';
  $('hat').hidden = on || !(p === 'room' && room?.k === 'living' && !S.hat); $('sofa').hidden = on || !(p === 'room' && room?.k === 'living');
  $('clock').firstElementChild.textContent = !S.turned ? 'Wind the clock on to midnight, New Year’s Eve' : S.era === 'next' ? 'Turn the clock back to last night' : 'Turn the clock on to next year';
  const n = S.done.size, tip = giftUi(), a = p === 'room' && ACTS[room.k], did = a && S.done.has(room.k); $('act').hidden = on || !a || did || room.k === 'living'; if (a) $('act').firstElementChild.textContent = a.did || '';
  $('dress').hidden = on || !gift.own || (p !== 'street' && p !== 'room'); hint(on ? '' : tip ?? (p === 'party' ? 'It’s loud in there. Knock.' : a ? (did ? (S.turned && S.era === 'next' ? a.next : a.after) : a.before)
    : p !== 'street' ? '' : S.turned ? (S.era === 'next' ? (n ? `Next year. You changed ${n === 1 ? 'one thing' : n + ' things'}. Go and see.` : 'Next year. Open a window, or turn the clock back.') : 'Last night. Open a window, or turn the clock on.')
    : n > 2 || S.visited.size > 3 ? 'Whatever you put right tonight shows up next year. Wind the clock.' : n ? 'It’ll still be there next year. Try another window.' : 'Everyone’s gone. Open a window.'));
}

// ---------- things people leave for each other ----------
Room.extra = (c, k, era, t) => { if (era === 'next' && S.done.has(k)) later(c, k, t); paintGift(c, k, gift.now, era, t, { turned: S.turned && S.era === 'next', fresh: !gift.own && has(gift.theirs, 'voice') && !gift.found.has('voice') }); decorate(c, k, gift.now.dress?.deco[k], calm ? 0 : t, 2.4); };
gift.sound = (k, n) => { snd.start(); snd.play(k, n); }; gift.turned = () => S.turned; gift.onchange = () => { out.hat = gift.now.hat; S.tried = null; dye(); ui(); };
gift.quiet = v => { snd.quiet = v; }; gift.hush = () => snd.stopTape(); gift.play = async b => { record.tape = true; try { await snd.tape(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } finally { record.tape = false; } };
// ---------- colouring in and putting things up ----------
const still = document.createElement('canvas'), lit = {}; let worn = '{}';
// Everything that draws the house asks these two what colour it is.
function dye() { const p = gift.now.dress?.paint || {}, s = JSON.stringify(p.street || {}); Room.dye = p; if (s === worn) return; worn = s; Ink.dye = p.street || {}; street?.stale(); near?.stale(); for (const k in nears) delete nears[k]; }
const hung = place => gift.now.dress?.deco[place || 'street'];
const dress = dressing({
  at: (x, y) => toWorld(S.phase === 'room' ? roomCam(room.k) : V, x, y), middle: () => toWorld(S.phase === 'room' ? roomCam(room.k) : V, W / 2, H * .4), scale: () => S.phase === 'room' ? 2.4 : street.scale, say: t => say(t), sound: (k, n) => { snd.start(); snd.play(k, n); }, changed: () => ui(),
  pick: (x, y) => { if (S.phase === 'room') return room.scene.partAt(x, y); const t = out.hit(x, y); return typeof t === 'number' ? 'tree' + t : partAt(x, y); },
  spotOf: (place, k) => place !== 'street' ? null : k === 'tree0' ? [122, 380] : k === 'tree1' ? [886, 390] : partSpot(k),
  snapshot: at => { if (calm) return; const v = S.phase === 'room' ? roomCam(room.k) : V, [x, y] = at ? toScreen(v, ...at) : [W / 2, H / 2]; still.width = cv.width; still.height = cv.height; still.getContext('2d').drawImage(cv, 0, 0); S.pour = { x, y, at: T, v: { ...v } }; },
});
dress.closed = () => { mouse.pts = []; if (S.kb) $('dress').focus({ preventScroll: true }); };
$('dress').onclick = () => { snd.start(); snd.play('paper'); S.hover = null; S.lookAt = -1; dress.open(S.phase === 'room' ? room.k : 'street'); if (S.kb) $('box').firstChild.focus(); };
// The colour soaks outwards from where you put it: what was there before is peeled back in a growing circle.
function pour() { const p = S.pour; if (!p) return; const u = (T - p.at) / .8; const v = S.phase === 'room' ? roomCam(room.k) : V, dx = v.x - p.v.x, dy = v.y - p.v.y; if (u >= 1 || Math.abs(v.v / p.v.v - 1) > .004) return S.pour = null; const far = Math.hypot(Math.max(p.x, W - p.x), Math.max(p.y, H - p.y)); g.save(); flat(); g.translate(dx, dy); lightPath(g, p.x, p.y, Math.max(1, u ** 1.7 * far), T * 3, 2.4); g.rect(0, 0, W, H); g.clip('evenodd'); g.drawImage(still, 0, 0, W, H); g.restore(); }
// A faint wash over whatever you're about to colour.
function preview(place) { const k = dress.hover; if (!k || dress.held || k.startsWith('tree')) return; const c = dress.tool === 'rubber' ? '#ffffff' : dress.colour, id = place + k + c; if (lit.id !== id) { lit.id = id; lit.c = place === 'street' ? partMask(k, c) : room.scene.partMask(k, c); if (!lit.c) lit.id = null; } if (!lit.c) return; const b = place === 'street' ? STREET : room.scene.box; g.globalAlpha = .3 + .06 * Math.sin(T * 5); g.drawImage(lit.c, b.x, b.y, b.w, b.h); g.globalAlpha = 1; return true; }

$('send').onclick = () => gift.own ? openSend() : reply(); $('fresh').onclick = another;
gift.begin = () => { Object.assign(S, { lit: true, ...EVENING() }); town.left = town.right = false; go('street'); say('An empty house. Open a window and leave something in it.'); $('send').focus({ preventScroll: true }); };
// Just words, next to the thing they're about. Two at most in a room.
const slots = [0, 1].map(i => { const tag = $('tags').appendChild(Object.assign(document.createElement('button'), { className: 'word', hidden: true })), thing = $('tags').appendChild(Object.assign(document.createElement('button'), { className: 'spot', hidden: true, tabIndex: -1 })), o = { tag, thing, key: null }; thing.ariaHidden = 'true'; tag.onclick = () => gift.own ? write(o.key) : read(o.key); thing.onclick = () => gift.own && has(gift.mine, o.key) ? write(o.key) : read(o.key); return o; });
// Where the words sit, measured from the middle of the room and up from the floor. The second pair is for when something's there.
const WORDS = { photos: [172, 160], hat: [-119, 142, -119, 158], note: [122, 132, 122, 56], letter: [77, 34], voice: [153, 124], keep: [-272, 188, -291, 130], mirror: [-45, 112], secret: [-192, 222, -192, 192] };
function giftUi() {
  const p = S.phase, keys = p === 'room' && !dress.on && ITEMS[room?.k] || [], th = gift.theirs, own = gift.own, n = count(gift.own ? gift.mine : th), left = gift.left.length, send = $('send');
  send.hidden = dress.on || p !== 'street' || (!own && !gift.found.size && n > 0); send.textContent = !own ? 'Leave something back' : gift.replying ? (gift.any ? 'Send it back' : 'Leave something back') : gift.any ? 'Send the house' : 'Make it for someone'; $('fresh').hidden = dress.on || p !== 'street' || (th ? !(gift.replying || gift.found.size || S.visited.size) : !gift.any); $('fresh').textContent = th ? 'Make one for someone' : 'Start fresh';
  slots.forEach((o, i) => { const k = o.key = keys[i], here = k && has(gift.now, k) && (own || k !== 'secret' || !has(th, k) || gift.found.has(k)); o.thing.hidden = !here; o.tag.hidden = !(k && (own || here)); if (k) o.tag.textContent = own ? TAGS[k][+has(gift.mine, k)] : k === 'letter' && !S.turned ? 'Sealed until next year' : k === 'voice' ? 'Play the message' : 'Look closer'; });
  const song = room?.k === 'bed' && p === 'room' && has(gift.now, 'keep') && gift.now.keep[2]; $('record').hidden = !song; if (song) $('record').firstElementChild.textContent = S.stopped ? 'Play the record' : 'Stop the record';
  if (p === 'party' && th && !n) return `${th.from || 'Someone'} did the house up${th.to ? ` for you, ${th.to}` : ' for you'}. Knock.`; if (p === 'party' && th) return `${th.from || 'Someone'} left ${n === 1 ? 'something' : n + ' things'} ${gift.back ? 'back' : 'in here'}${th.to ? ` for you, ${th.to}` : ' for you'}. Knock.`; if (p === 'party' && gift.broken) return gift.broken; if (p !== 'street') return null;
  if (own) return gift.replying ? (n ? 'It’s in the house. Send it back when you’re done.' : 'Your turn. Open a room and leave something in it.') : null;
  if (!n) return `${th.from || 'Someone'} did the house up for you. Have a look round.`;
  return !left ? `That’s everything${th.from ? ` from ${th.from}` : ''}.` : left === 1 && gift.left[0] === 'letter' && !S.turned ? 'One left, and it’s for next year. Wind the clock.' : `${left} ${left === 1 ? 'thing' : 'things'} left to find. Look for the envelopes.`;
}
function placeGift(R) {
  const { cx, floor } = ROOMS[room.k]; for (const o of slots) { if (!o.key) continue; const a = WORDS[o.key], full = has(gift.now, o.key) && a[2] ? 2 : 0, q = spotOf(o.key), [x, y] = toScreen(R, cx + a[full], floor - a[full + 1]), w = o.tag.offsetWidth / 2 + 10; box(o.thing, R, q.x, q.y, q.w, q.h); o.tag.style.left = clamp(x, w, W - w) + 'px'; const away = o.key === 'keep' ? clamp(-x / 60, 0, 1) : 0; o.tag.style.top = clamp(lerp(y - 22, H * .17, away), 64, H - 118) + 'px'; } // while the corner is still off to the side, wait above everyone's heads
  const [A, B] = slots.map(o => o.tag); if (!A.hidden && !B.hidden) { const [a, b] = [A, B].map(e => [parseFloat(e.style.left), parseFloat(e.style.top), e.offsetWidth / 2, e.offsetHeight]), high = a[1] <= b[1] ? A : B, low = Math.max(a[1], b[1]); if (Math.abs(a[0] - b[0]) < a[2] + b[2] + 8 && low - Math.min(a[1], b[1]) < a[3]) high.style.top = low - a[3] + 'px'; } // on a narrow phone, two words never share a line
  if (!gift.own && gift.theirs.secret && room.k === 'kids' && !gift.found.has('secret')) { const o = spotOf('secret'), [x, y] = toScreen(R, o.x + o.w / 2, o.y + o.h / 2), d = Math.hypot(light.x - x, light.y - y); S.near = d < light.r * .7 ? (S.near || 0) + 1 / 60 : 0; if (S.near > .7) { S.near = 0; found('secret'); say(`On the wall, only in the light: ${gift.theirs.secret}`); } }
}
// ---------- the record player ----------
function spin(R) {
  const e = room.k === 'bed' && gift.now.keep[2]; if (!e) { record.turning = false; return snd.stopRecord(); } const { cx, floor } = ROOMS.bed; box($('record'), R, cx - 322, floor - 114, 62, 56);
  record.turning = !S.stopped && !calm; if (S.stopped) return snd.stopRecord(); if (!snd.ac || S.tried === e) return; S.tried = e; clipOf(e).then(u => { if (S.phase === 'room' && room?.k === 'bed' && S.tried === e && !S.stopped) u ? snd.record(u) : snd.stopRecord(); });
}
$('record').onclick = () => { S.stopped = !S.stopped; S.tried = null; snd.start(); snd.play('latch'); say(S.stopped ? 'The record stops.' : 'The record starts.'); ui(); };
// ---------- a picture to keep ----------
async function picture() {
  await ready(gift.now); await Promise.race([Promise.all(Object.keys(ROOMS).map(k => Promise.all([loadRoom(k).ready, Room.dye[k] && new Room(k, 1).painted()]))), new Promise(r => setTimeout(r, 3000))]).catch(() => {});
  const c = document.createElement('canvas'), p = c.getContext('2d'), w = c.width = 1080, s = 1.46, hx = 540 - 500 * s, hy = 112; c.height = 1350; p.lineCap = p.lineJoin = 'round'; p.fillStyle = COLOR.paper; p.fillRect(0, 0, w, 1350);
  const big = new Scene({ box: STREET, scale: 1.7, back: streetBack, live: streetLive }), house = (era, hrs) => { big.paint(p, era, T, { look: 0, id: 0 }); if (era === 'now') clockFace(new Ink(p), CLOCK.x, CLOCK.y, CLOCK.r, hrs); out.trees(p, era); out.air(p, era); decorate(p, 'street', hung(), T, 1.7); };
  p.save(); p.beginPath(); p.rect(0, 0, w, 990); p.clip(); p.setTransform(s, 0, 0, s, hx, hy); house('now', S.hours); p.save(); lightPath(p, 471, 318, 150, 2.2, 2); p.clip(); p.fillStyle = COLOR[S.era]; p.fillRect(0, -100, 1000, 800); house(S.era); p.restore(); p.restore();
  p.strokeStyle = COLOR.ink; p.fillStyle = COLOR.paper; p.lineWidth = 2.4; for (const f of flakes) { const x = f.x * w, y = f.y * 980, q = lerp(3, 7, f.z); p.beginPath(); p.ellipse(x, y, q, q * .92, .4, 0, 7); p.fill(); p.stroke(); }
  // three of your rooms, with whatever you left in them
  const score = k => (ITEMS[k] || []).filter(i => has(gift.now, i)).length * 4 + S.done.has(k) * 2 + S.visited.has(k), ks = Object.keys(ROOMS).filter(k => loadRoom(k).ok).sort((a, b) => score(b) - score(a)).slice(0, 3), pw = 320, ph = 226;
  ks.forEach((k, i) => { const { cx, floor, start } = ROOMS[k], z = ph / 300, half = pw / z / 2, key = (ITEMS[k] || []).find(i => has(gift.now, i)), o = key && spotOf(key), mid = clamp(o ? o.x + o.w / 2 : start[0], cx - 388 + half, cx + 388 - half), x = 40 + i * 340, y = 1004, sc = openRoom(k).scene, lx = o ? o.x + o.w / 2 + (o.x > cx ? -120 : 130) : start[0]; p.save(); p.beginPath(); p.roundRect(x, y, pw, ph, 5); p.clip(); p.setTransform(z, 0, 0, z, x + pw / 2 - mid * z, y + ph - (floor + 24) * z); sc.paint(p, 'now', T, { hours: S.hours, look: 0, id: 'p' }); p.save(); lightPath(p, lx, start[1] - 22, 112, i, 2); p.clip(); sc.paint(p, S.era, T, { look: -1, hatSaved: gift.now.hat || !!S.hat, door: .82, id: 'p' }); p.restore(); p.restore(); });
  const g = gift.own ? gift.mine : gift.theirs, line = [g.to && `For ${g.to}`, g.from && `from ${g.from}`].filter(Boolean).join(', '); p.fillStyle = COLOR.ink; p.textBaseline = 'alphabetic'; p.font = `700 58px ${FONT}`; p.letterSpacing = '-1.5px'; p.fillText('Leftovers', 38, 1308); p.letterSpacing = '0px'; p.font = `500 25px ${FONT}`; p.textAlign = 'right'; if (line) { p.fillText(line[0].toUpperCase() + line.slice(1), 1040, 1276); } p.fillText('It all comes back, a little different.', 1040, 1308); return c;
}
$('picture').onclick = () => openPicture(picture);
// ---------- putting things right: pick it up, or just click it ----------
const act = $('act'); let grab = null;
act.onpointerdown = e => { grab = { x: e.clientX, y: e.clientY }; act.setPointerCapture(e.pointerId); snd.start(); snd.play('paper'); };
act.onpointerup = act.onpointercancel = e => { if (!grab) return; const k = room?.k, a = ACTS[k], moved = Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 12; grab = null; if (!a?.to) return; const [x, y] = toWorld(roomCam(k), light.tx, light.ty), near = Math.hypot(x - a.to[0], y - a.to[1]) < 75; S.act = { k, x: moved ? x : a.from[0], y: moved ? y : a.from[1], at: T, home: !moved || near }; if (S.act.home) settle(k); };
act.onclick = e => { if (e.detail === 0 && room) { S.act = { k: room.k, x: ACTS[room.k].from[0], y: ACTS[room.k].from[1], at: T, home: true }; settle(room.k); } }; // keyboard
function settle(k) { S.done.add(k); if (k in town) town[k] = true; say(ACTS[k].after); ui(); }
// Where a fallen thing really is on the page: draw it once out of sight and measure it. [x, y, how far it reaches]
const seat = {}; function seatOf(k) {
  if (seat[k]) return seat[k]; const n = 160, c = document.createElement('canvas'), [x, y] = ACTS[k].from; c.width = c.height = n; const q = c.getContext('2d', { willReadFrequently: true }); q.translate(n / 2 - x, n / 2 - y); drawAct(q, k, x, y, 0);
  const d = q.getImageData(0, 0, n, n).data; let a = n, b = n, e = 0, f = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const px = (i >> 2) % n, py = (i >> 2) / n | 0; a = Math.min(a, px); e = Math.max(e, px); b = Math.min(b, py); f = Math.max(f, py); }
  return seat[k] = e ? [x + (a + e - n) / 2, y + (b + f - n) / 2, Math.max(e - a, f - b) / 2] : [x, y, 16];
}
function doActs(R) {
  const k = room.k, a = ACTS[k]; if (!a.to) return; const m = S.act?.k === k ? S.act : null, u = m ? easeInOut(ramp(T, m.at, calm ? .01 : .75)) : 1; let x, y, v = S.done.has(k) ? 1 : 0;
  if (grab) [x, y] = toWorld(R, light.tx, light.ty); else if (m) { const to = m.home ? a.to : a.from; x = lerp(m.x, to[0], u); y = lerp(m.y, to[1], u) - Math.sin(u * Math.PI) * (m.home ? 46 : 0); v = m.home ? u : 0; if (u >= 1 && !m.rung) { m.rung = true; snd.play(m.home ? 'drop' : 'thud', 5); if (m.home) embers.add(...toScreen(R, a.to[0], a.to[1]), 8, 160, COLOR.then); } } else [x, y] = v ? a.to : a.from;
  cam(R); if (grab) { g.globalAlpha = .4 + .2 * Math.sin(T * 6); drawAct(g, k, a.to[0], a.to[1], 1); g.globalAlpha = 1; }
  if (!v && !grab) { const q = calm ? .5 : (T * .7) % 1; g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.globalAlpha = 1 - q; g.beginPath(); const [sx, sy, sr] = seatOf(k); g.arc(sx, sy, sr + 3 + q * 9, 0, 7); g.stroke(); g.globalAlpha = 1; }
  drawAct(g, k, x, y, v); { const [sx, sy, sr] = seatOf(k), h = Math.max(20, sr + 4); box(act, R, sx - h, sy - h, h * 2, h * 2); }
}
// ---------- rest the light on someone and they notice ----------
const CUE = { kidA: 'paper', kidB: 'giggle', kidC: 'giggle', kidD: 'giggle', grandad: 'snore', jar: 'gasp', jump1: 'gasp', jump2: 'gasp', queue: 'gasp', q3: 'giggle', waiting: 'giggle', spy2: 'giggle', fort1: 'gasp', fort3: 'giggle', rider: 'giggle', hug1: 'giggle', hug2: 'giggle' };
function notice(dt, R, lx, ly, mag, wx, wy) {
  const q = S.react, who = room.scene.cast.who?.[S.era] || []; let best = null, bd = Math.max(44, 27 * R.v); if (!busy() && !grab) for (const c of who) { if (c.name.startsWith('run')) continue; const d = Math.hypot(lx + (c.x - wx) * R.v * mag - light.x, (ly + (c.y - wy) * R.v * mag + c.r * R.v * .8 - light.y) * .75); if (d < bd) { bd = d; best = c.name; } }
  S.wait = best && best === S.waitId ? S.wait + dt : 0; S.waitId = best; if (q && T - q.at > NOTICED && (best !== q.name || T - q.at > NOTICED + 3)) S.react = null;
  if (best && S.wait > .3 && !S.react) { S.react = { name: best, at: T }; if (CUE[best]) snd.play(CUE[best]); } else if (best && q && best !== q.name && S.wait > .3) { S.react = { name: best, at: T }; if (CUE[best]) snd.play(CUE[best]); }
}
const marks = () => { cam(V); for (const k in ITEMS) { const all = ITEMS[k].filter(i => has(gift.now, i)); if (all.length) mark(g, spot(k), k, calm ? 0 : T, gift.own ? all.some(i => has(gift.mine, i)) : all.some(i => gift.left.includes(i))); } };

// ---------- input ----------
const aim = (e, lift) => { if (dress.on) lift = false; light.tx = e.clientX; light.ty = e.clientY - (e.pointerType === 'touch' && lift ? 64 : 0); };
const aimAt = k => { const o = spot(k); [light.tx, light.ty] = toScreen(V, o.x + o.w / 2, o.y + o.h / 2); };
const track = e => { mouse.on = e.pointerType === 'mouse'; mouse.ui = busy() || !!e.target.closest?.('.ui'); };
addEventListener('pointermove', e => { track(e); if (dress.on) { if (e.target === cv || dress.held) dress.move(e); else { dress.seen = false; dress.hover = null; } } if (!busy()) aim(e, S.phase === 'room'); }); document.documentElement.addEventListener('pointerleave', () => mouse.on = false);
addEventListener('pointerup', () => dress.on && dress.up()); addEventListener('pointercancel', () => dress.on && dress.up(true));
addEventListener('pointerdown', e => { track(e); if (dress.on) { if (e.pointerType !== 'touch') aim(e); return e.target === cv && dress.down(e); } aim(e, S.phase === 'room'); if (e.target !== cv) return; // loose clicks still do something
  const p = S.phase; if (p === 'midnight') { const t = T - S.at; if (t > M.show && t < M.dawn) sky.launch(e.clientX, Math.min(e.clientY, H * .7), 100, .6); return; }
  if (p === 'street') { const h = out.hit(...toWorld(V, e.clientX, e.clientY)); if (h === 'bird') { out.scare(); snd.play('flap'); } else if (h !== null) { out.shake(h); snd.play('thud'); } }
  if (S.lit) { embers.add(e.clientX, e.clientY, 9, 210, COLOR[S.era]); snd.play('crackle'); } });
$('knock').onclick = () => { snd.start(); snd.play('knock'); say('The door opens. The house is full of people saying goodbye.'); go('goodbye'); };
// Draw a room ahead of time, as soon as someone looks at its window.
function prepare(k) {
  const o = spot(k), m = 190, n = nears[k] ??= { room: openRoom(k), near: new Scene({ box: { x: o.x - m, y: o.y - 100, w: o.w + 2 * m, h: o.h + 200 }, scale: 3.2, back: streetBack, live: streetLive }) };
  n.near.frame('now', 0); n.room.scene.lit(S.era); return n;
}
// One window at a time, in the quiet moments, so nothing has to be drawn mid-flight.
async function warm() { for (const k in ROOMS) { await loadRoom(k).ready.catch(() => {}); await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 })); if (S.phase !== 'fly') prepare(k); await new Promise(r => setTimeout(r, 250)); } }
function enter(k) {
  snd.start(); if (k === 'bed') clipOf(gift.now.keep[2]).then(u => { if (u && !S.stopped && room?.k === k && (S.phase === 'room' || (S.phase === 'fly' && S.dir > 0))) snd.record(u); }); // the record is already playing as the window opens
  S.hover = null; const n = prepare(k); room = n.room; near = n.near; n.room.scene.prepare(S.era, T); room.pan = 0; S.visited.add(k); S.landing = null;
  if (!mouse.on) { aimAt(k); [light.x, light.y] = [light.tx, light.ty]; } // no cursor to follow, so land on whoever is worth seeing first
  const [px, py] = ROOMS[k].start, { v, y } = roomCam(k), spare = Math.max(0, wide(k) - W / v) / 2, q = clamp((px - ROOMS[k].cx) * v / (W + 2.6 * spare * v), -.38, .38); if (!mouse.on) S.landing = [(q + .5) * W, py * v + y]; room.pan = mouse.on ? clamp((light.tx / W - .5) * 2.6, -1, 1) : q * 2.6;
  go('fly'); S.dir = 1; say(`${ROOMS[k].name}. ${NEIGHBOURS[k] ? 'They’re on their own tonight, and the cat got here before you.' : 'It’s empty tonight, apart from the cat.'} Your light shows ${S.era === 'next' ? 'next year' : 'last night'}: ${TOLD[k][S.era === 'next' ? town[k] ? 2 : 1 : 0]}`); $('back').focus?.({ preventScroll: true });
}
function leave() { if (S.phase === 'midnight') return $('skip').click(); if (S.phase !== 'room') return; snd.stopRecord(); snd.stopTape(); S.tried = null; S.stopped = false; snd.play('whoosh'); go('fly'); S.dir = -1; S.lookAt = -1; }
$('back').onclick = leave; addEventListener('keydown', e => { if (busy() || dress.key(e)) return; if (e.key === 'Escape') leave(); if (e.key === 'm' || e.key === 'M') $('mute').click(); });
$('sofa').onclick = $('sofa').onfocus = e => { if (e.type === 'click' || e.target.matches(':focus-visible')) [light.tx, light.ty] = toScreen(roomCam('living'), UNCLE.x, UNCLE.y); };
$('hat').onclick = () => { S.hat = 1; S.done.add('living'); S.hatAt = T; snd.play('paper'); say('You smooth out the paper hat and leave it on the arm of the sofa.'); ui(); };
$('clock').onclick = () => {
  snd.start(); if (!S.turned) { snd.play('wind'); say('The clock runs forward. The week goes by.'); return go('midnight'); }
  S.era = S.era === 'next' ? 'then' : 'next'; S.flip = T; snd.play('toggle', S.era === 'next'); say(S.era === 'next' ? 'Next year.' : 'Last night.'); ui();
};
addEventListener('beforeprint', () => document.body.classList.toggle('keep', $('card').className === 'picture'));
$('mute').onclick = () => { snd.setOn(!snd.on); $('mute').title = snd.on ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', snd.on); };
$('skip').onclick = () => { sky.clear(); Object.assign(S, { era: 'next', turned: true, hours: 9.7, lit: true }); go('street'); say('New Year’s morning. Your light now shows next year.'); };
$('again').onclick = () => { Object.assign(S, { lit: false, ...EVENING() }); town.left = town.right = false; light.r = 0; snd.mix({}); go('party'); };
document.addEventListener('visibilitychange', () => { document.title = document.hidden ? 'still here?' : 'Leftovers'; if (snd.ac) document.hidden ? snd.ac.suspend() : snd.ac.resume(); });

// ---------- drawing ----------
// Snow falls in front of the whole page and never restarts.
const flakes = Array.from({ length: SNOW.count }, (_, i) => ({ x: (noise(i, 1.5) + 1) / 2, y: (noise(i, 9.5) + 1) / 2, z: i / SNOW.count, s: i * 2.4 }));
const stamp = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); draw(c.getContext('2d')); return c; };
const FLAKE = {};
function snow(alpha = 1, line = COLOR.ink, fill = COLOR.paper, zoom = 1, ox = W / 2, oy = H / 2) {
  if (alpha <= 0) return; flat(); g.globalAlpha = alpha; const n = Math.round(SNOW.count * clamp(W / 1300, .45, 1.3));
  const px = 40, img = FLAKE[line] ??= stamp(px, px, c => { c.lineWidth = 5; c.strokeStyle = line; c.fillStyle = fill; c.beginPath(); c.ellipse(20, 20, 16, 15, .4, 0, 7); c.fill(); c.stroke(); });
  for (let i = 0; i < n; i++) { const f = flakes[i % SNOW.count], r = lerp(SNOW.min, SNOW.max, f.z) * zoom * 1.22, h = H + 40;
    let y = (f.y * h + S.snow * SNOW.speed * (.55 + f.z * .75)) % h - 20, x = ((f.x * W * 1.1 + Math.sin(T * .45 + f.s) * 20 + S.snow * 5 + wind(T) * 16) % (W + 40)) - 20;
    x = ox + (x - ox) * zoom; y = oy + (y - oy) * zoom; g.drawImage(img, x - r, y - r, r * 2, r * 2); }
  g.globalAlpha = 1;
}
const GLOW = {};
const wash = c => { flat(); g.fillStyle = c; g.fillRect(0, 0, W, H); };
// The title, and one quiet line on either side of the house. The one that's true right now is black.
function title(a = 1) {
  if (a <= 0) return; flat(); g.save(); g.textBaseline = 'alphabetic'; const next = S.turned && S.era === 'next', say = (s, x, y, z, al, w = 500, k = 1) => { g.globalAlpha = a * k; g.fillStyle = COLOR.ink; g.font = `${w} ${z}px ${FONT}`; g.letterSpacing = `${-z * (w > 600 ? .025 : .008)}px`; g.textAlign = al; g.fillText(s, x, y); }, on = v => v ? 1 : .55;
  if (V.tall) { const z = Math.min(68, W * .155), y = Math.max(104, V.y - 40 * V.v - 58); say('Leftovers', W / 2, y, z, 'center', 700); say('It’s all over.', W / 2, y + 32, 16, 'center', 500, on(!next)); say('It all comes back, a little different.', W / 2, y + 55, 16, 'center', 500, on(next)); }
  else { const z = clamp(W / 84, 15, 19), y = V.y + 330 * V.v, gap = 30 * V.v + 22; say('Leftovers', W / 2, 60, 56, 'center', 700); g.font = `500 ${z}px ${FONT}`; g.letterSpacing = '0px'; const a = V.x + 8 * V.v - gap, x = Math.min(V.x + 992 * V.v + gap, W - 18 - g.measureText('It all comes back,').width); say('It’s all over.', Math.max(a, 18 + g.measureText('It’s all over.').width), y, z, 'right', 500, on(!next)); say('It all comes back,', x, y, z, 'left', 500, on(next)); say('a little different.', x, y + z * 1.4, z, 'left', 500, on(next)); }
  g.restore();
}
const lookX = (x, y) => { const [a] = toWorld(V, light.x, light.y); return clamp((a - x) / 200, -1, 1); };
// Tonight's street: a cached drawing, with whatever is moving drawn on top.
function tonight({ part = {}, door = 0 } = {}) {
  cam(V); const look = Math.round(lookX(500) * 4) / 4; street.paint(g, 'now', calm ? 0 : T, { look, id: look }); const I = new Ink(g);
  for (const k in part) if (part[k] > .02) curtained(I, k, part[k], clamp((part[k] - .22) * .55)); if (door) streetDoor(I, door); clockFace(I, CLOCK.x, CLOCK.y, CLOCK.r, S.hours); out.trees(g, 'now'); out.air(g, 'now'); decorate(g, 'street', hung(), calm ? 0 : T, street.scale);
}
// The same street in another year.
function elsewhen(era) { wash(COLOR[era]); cam(V); street.paint(g, era, calm ? 0 : T); out.trees(g, era); out.air(g, era); decorate(g, 'street', hung(), calm ? 0 : T, street.scale); }
function doorway(era, open) { const d = DOORWAY; g.save(); cam(V); g.beginPath(); g.rect(d.x - 14, d.y - 8, d.w + 28, d.h + 16); g.clip(); street.paint(g, era, calm ? 0 : T); if (open < .9) { g.fillStyle = COLOR[era]; streetDoor(new Ink(g), open, era, true); } g.restore(); }
// A window lit up in colour, showing the people inside.
function litWindow(k, era, t = calm ? 0 : T) { const o = WINDOWS[k], m = 9; g.save(); g.beginPath(); g.rect(o.x - 1, o.y - 1, o.w + 2, o.h + 2); g.clip(); street.paint(g, era, t); g.restore(); }
function disc(x, y, r, paint, wob = 1) { if (r < 1) return; g.save(); flat(); lightPath(g, x, y, r, T, calm ? .5 : wob); g.clip(); paint(); g.restore(); }
// Your light: soft, and never still. Drawn on its own sheet, then faded out towards a wavering edge.
const sheet = document.createElement('canvas'), sg = sheet.getContext('2d'), fade = document.createElement('canvas'), fg = fade.getContext('2d'); fade.width = fade.height = 220;
function glow(x, y, r, paint, soft = .2) {
  if (r < 1) return; if (sheet.width !== cv.width || sheet.height !== cv.height) { sheet.width = cv.width; sheet.height = cv.height; } const m = r * 1.22, x0 = Math.max(0, Math.floor((x - m) * D)), y0 = Math.max(0, Math.floor((y - m) * D)), x1 = Math.min(cv.width, Math.ceil((x + m) * D)), y1 = Math.min(cv.height, Math.ceil((y + m) * D)), w = x1 - x0, h = y1 - y0; if (w < 1 || h < 1) return;
  fg.clearRect(0, 0, 220, 220); fg.fillStyle = '#fff'; const n = 16, t = calm ? 0 : T; for (let i = 0; i <= n; i++) { const u = i / n, q = 90 * (1.07 - soft * 1.35 * u); fg.globalAlpha = i === n ? 1 : .05 + .3 * u * u; fg.beginPath(); for (let j = 0; j < 72; j++) { const a = j / 72 * 6.28319, k = q * (1 + .034 * Math.sin(a * 3 + t * .9 + u * 1.3) + .026 * Math.sin(a * 5 - t * 1.2 + u * 2.1) + .016 * Math.sin(a * 8 + t * 1.7 - u * 2.6)); fg.lineTo(110 + Math.cos(a) * k, 110 + Math.sin(a) * k); } fg.fill(); }
  g = sg; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(x0, y0, w, h); g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); try { paint(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const z = r * D * 110 / 90; g.drawImage(fade, x * D - z, y * D - z, z * 2, z * 2); } finally { g.restore(); g = paper; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(sheet, x0, y0, w, h, x0, y0, w, h);
}
function fly(k, u, era) { // the colour leaves a window and jumps into your hand
  const o = WINDOWS[k], [x0, y0] = toScreen(V, o.x + o.w / 2, o.y + o.h / 2), a = easeOut(ramp(u, 0, .3)), b = easeInOut(ramp(u, .2, .8)), w = o.w / 2 * V.v, h = o.h / 2 * V.v, r = lerp(lerp(w, 17, a), 11, b);
  const x = lerp(x0, light.x, b), y = lerp(y0, light.y, b) - Math.sin(b * Math.PI) * 90; flat(); g.fillStyle = COLOR[era]; g.beginPath();
  for (let i = 0; i <= 36; i++) { const t = i / 36 * 6.2832, c = Math.cos(t), s = Math.sin(t), q = Math.min(w / Math.abs(c || 1e-6), h / Math.abs(s || 1e-6)); const z = lerp(q, r * (1 + .12 * Math.sin(t * 2 + T * 14)), a); g.lineTo(x + c * z, y + s * z); } g.fill(); g.strokeStyle = COLOR.ink; g.lineWidth = 2; g.stroke();
}
function halo(x, y, r) { const img = GLOW[S.era] ??= stamp(256, 256, c => { const q = c.createRadialGradient(128, 128, 64, 128, 128, 128), v = COLOR[S.era]; q.addColorStop(0, v + '70'); q.addColorStop(.3, v + '2c'); q.addColorStop(1, v + '00'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }); flat(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(img, x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
const follow = dt => { const k = 1 - (1 - LIGHT.follow) ** (dt * 60), d = Math.hypot(light.tx - light.x, light.ty - light.y); light.x = lerp(light.x, light.tx, k); light.y = lerp(light.y, light.ty, k); light.still = d < 12 ? light.still + dt : 0; };
const pop = () => light.pop ? Math.exp(-(T - light.pop) * 6) * Math.sin((T - light.pop) * 24) * 9 : 0;
const flip = () => S.flip ? 1 - .4 * Math.sin(clamp((T - S.flip) / .4) * Math.PI) : 1;

// ---------- the phases ----------
function party(dt) {
  follow(dt); tonight(); for (const k of KEYS) litWindow(k, 'then');
  // light under the door, thumping a little
  const b = calm ? .3 : Math.max(0, Math.sin(T * 9)) ** 4, { x, y, w, h } = DOORWAY; g.fillStyle = COLOR.then; g.fillRect(x + 2, y + h - 5 - b * 2, w - 4, 4 + b * 2);
  if (gift.theirs) marks(); title(); cam(V); out.walkers(g); snow(); snd.mix({ party: .5, close: .16, tempo: .165 });
}

function goodbye(dt) {
  const t = T - S.at; follow(dt); const open = t < G.slam ? easeOut(ramp(t, G.open, .35)) : 0, frozen = t > G.slam;
  once('o', G.open, () => snd.play('open')); once('s', G.slam, () => { snd.play('slam'); shake = calm ? 0 : 1; S.freeze = T; say('The door shuts. It’s quiet.'); });
  tonight();
  if (open > .02) doorway('then', open);
  let home = 0; const flying = [];
  KEYS.forEach((k, i) => { const u = (t - G.hush - i * G.stagger) / G.fly; if (u < 0) { cam(V); litWindow(k, 'then', frozen ? S.freeze : undefined); } else if (u < 1) flying.push([k, u]); else { home++; once('h' + k, 0, () => { if (home === 1) { S.lit = true; snd.play('light'); } light.pop = T; embers.add(light.tx, light.ty, 5, 150, COLOR.then); snd.play('drop', i); }); } });
  light.r = lerp(light.r, LIGHT.street * V.v * home / KEYS.length, .16);
  glow(light.x, light.y, light.r + (home ? pop() : 0), () => elsewhen('then'));
  for (const [k, u] of flying) fly(k, u, 'then');
  title(); cam(V); out.walkers(g); snow();
  snd.mix(t < G.slam ? { party: lerp(.5, 1, open), close: lerp(.16, 1, open), tempo: .165 } : { now: ramp(t, G.slam + .3, 1.2) });
  if (home === KEYS.length && t > G.hush + KEYS.length * G.stagger + G.fly + .2) { go('street'); say('Everyone has gone. Your light shows last night. Open a window to go inside.'); }
}

function streetPhase(dt) {
  follow(dt); if (dress.on) { tonight({ part: S.part, door: 0 }); if (preview('street')) { out.trees(g, 'now'); out.air(g, 'now'); decorate(g, 'street', hung(), calm ? 0 : T, street.scale); } light.r = lerp(light.r, 0, .2); if (light.r > 3) glow(light.x, light.y, light.r, () => elsewhen(S.era)); title(); snow(); return snd.mix({ now: .6, dream: .7, key: S.era === 'next' ? 2 : 0 }); } S.part ??= {}; for (const k in ROOMS) if (k !== 'hall') S.part[k] = lerp(S.part[k] ?? 0, S.hover === k ? .55 : S.visited.has(k) ? .2 : 0, .14);
  if (!S.turned) S.hours = (S.visited.size > 1 || S.seen.then) && T % 3 < .4 ? 1.2 + Math.sin(T * 50) * .04 : 1.2;
  tonight({ part: S.part, door: S.hover === 'hall' ? .14 : 0 }); out.walkers(g);
  light.r = lerp(light.r, LIGHT.street * V.v * (S.hover ? 1.12 : 1), .12);
  glow(light.x, light.y, (light.r + pop()) * flip(), () => elsewhen(S.era));
  marks(); title(); snow();
  const [x, y] = toWorld(V, light.x, light.y), inside = x > 346 && x < 654 && y > 90 && y < 600;
  snd.mix({ party: inside ? .4 : .05, close: S.hover ? .62 : .34, now: .6, dream: ramp(T, S.at + 1, 3) * (inside ? .6 : .85), chat: .5, key: S.era === 'next' ? 2 : 0 });
}

// Up to the glass. The window opens, the curtains go, and you're through.
function flyPhase() {
  const len = calm ? .5 : S.dir > 0 ? FLY.in : FLY.out, q = clamp((T - S.at) / len), u = S.dir > 0 ? q : 1 - q, k = room.k, o = spot(k), R = roomCam(k), hall = k === 'hall';
  if (calm) { tonight(); snow(); g.globalAlpha = u; flat(); g.fillStyle = COLOR.paper; g.fillRect(0, 0, W, H); cam(R); room.scene.paint(g, 'now', T, { hours: S.hours }); g.globalAlpha = 1; }
  else {
    // two breaths: lean in close, then go. e is how far along, on a log scale so the speed feels even
    const e = .4 * smooth(u / .5) + .6 * smooth((u - .4) / .6), end = Math.max(W / o.w, H / o.h) * 1.12, v = V.v * (end / V.v) ** e, cx = o.x + o.w / 2, cy = o.y + o.h / 2, [sx, sy] = toScreen(V, cx, cy), pull = 1 - (V.v / v - V.v / end) / (1 - V.v / end);
    const C = { v, x: lerp(sx, W / 2, pull) - cx * v, y: lerp(sy, H / 2, pull) - cy * v }, sash = easeInOut(ramp(u, ...FLY.sash)), part = clamp(easeInOut(ramp(u, ...FLY.curtain)) * 2, S.part?.[k] ?? 0, 2);
    if (S.dir > 0) { once('latch', len * FLY.sash[0], () => snd.play('latch')); once('go', len * .46, () => snd.play('whoosh')); }
    cam(C); if (v < Math.max(W, H) / 150) { street.paint(g, 'now', T, { look: 0, id: 0 }); clockFace(new Ink(g), CLOCK.x, CLOCK.y, CLOCK.r, S.hours); }
    if (v > V.v * 1.6) { g.globalAlpha = ramp(v / V.v, 1.6, 1.2); near.paint(g, 'now', 0); g.globalAlpha = 1; }
    if (v < Math.max(W, H) / 150) { out.trees(g, 'now'); out.air(g, 'now'); decorate(g, 'street', hung(), T, street.scale); }
    // The room comes to rest at exactly the size it will stay, just before you're inside.
    const { cx: rx, floor } = ROOMS[k], x = clamp(e / clamp(Math.log(H / o.h / V.v) / Math.log(end / V.v), .3, 1)), z = 1 - (1 - x) ** 2, y0 = sy + o.h / 2 * V.v, rv = R.v * (V.v * o.h / 306 / R.v) ** (1 - z), rc = { v: rv, x: lerp(C.x + cx * v, R.x + rx * R.v, z) - rx * rv, y: lerp(y0, H, z) - (floor + 26) * rv };
    const spill = sash * (1 - ramp(u, .72, .2)); if (spill > .02) { const r = o.w * v * (1 + sash * .5); flat(); g.globalAlpha = spill * .5; const p = GLOW.warm ??= stamp(256, 256, c => { const q = c.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, '#ffb35c'); q.addColorStop(.45, '#ffc98a88'); q.addColorStop(1, '#ffe2bf00'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }); g.drawImage(p, C.x + cx * v - r * 1.25, C.y + cy * v - r * 1.5, r * 2.5, r * 3); g.globalAlpha = 1; }
    g.save(); cam(C); g.beginPath(); g.rect(o.x + .8, o.y + .8, o.w - 1.6, o.h - 1.6); g.clip(); wash('#2a1a10'); cam(rc); room.scene.apron(g); room.scene.paint(g, 'now', T, { hours: S.hours });
    const ws = clamp(1.7 / v, .14, 1); cam(C); const I = new Ink(g, { ws }); I.piece('cw' + k); if (!hall && !NEIGHBOURS[k]) curtain(I, o.x, o.y, o.w, o.h, part, T);
    g.restore(); cam(C); const F = new Ink(g, { ws }); F.piece('cw' + k); F.rect(o.x, o.y, o.w, o.h, { fill: null, w: 2 }); F.piece('leaf' + k); leaves(F, o, hall ? sash : Math.max(sash, clamp(((S.part?.[k] ?? 0) - .22) * .55)), { door: hall });
    title2(1 - ramp(u, 0, .2)); snow(1 - ramp(u, .78, .22), COLOR.ink, COLOR.paper, 1 + e * 1.6, sx, sy);
  }
  follow(1 / 60); light.r = S.dir > 0 ? LIGHT.street * V.v * (1 - ramp(u, 0, .16)) : 0; if (light.r > 2) glow(light.x, light.y, light.r, () => { wash(COLOR[S.era]); });
  snd.mix({ party: .16 + u * .3, close: .3 + u * .45, now: .6, dream: .7, fire: k === 'living' ? u * .8 : 0, chat: .6, key: S.era === 'next' ? 2 : 0 });
  if (q >= 1) { if (S.dir > 0) { go('room'); light.r = 0; light.still = 0; if (S.landing) [light.x, light.y] = [light.tx, light.ty] = S.landing; if (S.kb) $('back').focus({ preventScroll: true }); } else { const k = room.k; room = near = null; go('street'); if (S.kb) spots[k].focus(); } }
}
const smooth = t => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); };
const title2 = a => { if (a > 0) { g.globalAlpha = a; title(); g.globalAlpha = 1; } };

function roomPhase(dt) {
  follow(dt); const k = room.k, R = roomCam(k), living = k === 'living'; if (dress.on) { cam(R); room.scene.paint(g, 'now', T, { hours: S.hours, look: 0, id: 'dress' }); if (preview(k)) decorate(g, k, hung(k), calm ? 0 : T, 2.4); spin(R); light.r = 0; return snd.mix({ now: .6, dream: .7, fire: living ? .9 : 0, key: S.era === 'next' ? 2 : 0 }); }
  const [ux, uy] = toScreen(R, UNCLE.x, UNCLE.y), [x, y] = toWorld(R, light.x, light.y), [tx, ty] = toWorld(R, light.tx, light.ty);
  const over = living && Math.hypot(x - UNCLE.x, (y - UNCLE.y) * 1.3) < (S.lookAt > 0 ? 125 : 78) && Math.hypot(tx - UNCLE.x, ty - UNCLE.y) < 135, charge = over && S.lookAt < 0 ? clamp((light.still - .3) / LIGHT.holdStill) : 0;
  if (charge >= 1) { S.lookAt = T; S.said = new Set(); } if (!over) S.lookAt = -1;
  const s = S.lookAt > 0 ? T - S.lookAt : -1, cyc = s < 0 ? -1 : s % 9; S.look = lerp(S.look, s >= 0 ? 1 : 0, 1 - .94 ** (dt * 60));
  if (s >= 0) { const n = Math.floor(s / 9), on = (id, at, f) => { if (cyc >= at && !S.said.has(id + n)) { S.said.add(id + n); f(); } }; on('g', S2.freeze, () => snd.play('gasp')); on('l', S2.giggle, () => snd.play('giggle')); on('d', S2.done, () => { S.seen[S.era] = true; if (!n) say(S.era === 'next' ? 'He opens one eye. There’s a baby asleep on him now, so he keeps very still.' : 'He opens one eye. He was awake all along, staying still so they could finish.'); }); }
  else if (over && T > (S.snore || 0)) { snd.play('snore'); S.snore = T + 3; }
  placeGift(R); { const x = romp(k, T); if (x !== null && !S.romping) snd.play('giggle'); S.romping = x !== null; } cam(R); { const lk = Math.round(clamp((light.x - toScreen(R, ROOMS[k].cat[0], 0)[0]) / 260, -1, 1) * 4) / 4; const [cx, cy] = ROOMS[k].cat, dc = Math.hypot(x - cx, y - cy + 30); if (!calm && S.lit && dc < 70 && T > (S.hopAt || 0) + 2.6) S.hopAt = T; const hop = T - (S.hopAt || -9) < .6 ? Math.ceil((T - S.hopAt) / .075) / 8 : 0; room.scene.paint(g, 'now', T, { hours: S.hours, look: lk, id: lk + 'h' + hop, hop }); }
  // Whatever you've put right stays put. Your light goes behind it, unless it's showing what became of it next year.
  const mine = () => { if (living) { cam(R); const p = S.hat ? easeInOut(ramp(T, S.hatAt, .8)) : 0; paperHat(new Ink(g, { ws: .72 }), lerp(HAT.x, 712, p), lerp(HAT.y + 6, 757, p) - Math.sin(p * Math.PI) * 60, p < .5, (1 - p) * .2 + Math.sin(p * 6) * .3); } doActs(R); }, later = S.turned && S.era === 'next' && S.done.has(k) && !(S.act?.k === k && T - S.act.at < 1) && !(living && T - S.hatAt < 1); if (later) mine(); spin(R);
  if (living) { box($('hat'), R, HAT.x - 24, HAT.y - 20, 48, 32); box($('sofa'), R, 450, 700, 278, 80); }
  const e = easeInOut(S.look), base = Math.max(LIGHT.room * R.v * (W < H ? .82 : 1), 96), lx = lerp(light.x, ux, e * .85), ly = lerp(light.y, uy, e * .85); light.r = lerp(light.r, base, .11);
  const r = lerp(light.r, base * LIGHT.lean / LIGHT.room, e), mag = lerp(1, LIGHT.leanMag, e), [wx, wy] = toWorld(R, lx, ly);
  halo(lx, ly, r); glow(lx, ly, r, () => { cam(R); room.scene.paint(g, S.era, calm ? 1.3 : T, { look: cyc, hatSaved: gift.now.hat || !!S.hat, door: .82, id: 'h' + S.hat + '.' + gift.rev + (S.react?.name || ''), react: S.react && T - S.react.at < NOTICED ? { name: S.react.name, t: T - S.react.at } : null }, wx, wy, mag); });
  if (!later) mine(); if (e < .1) notice(dt, R, lx, ly, mag, wx, wy); else S.react = null;
  if (charge > .02 && charge < 1) { flat(); g.strokeStyle = COLOR.paper; g.lineWidth = 5; g.beginPath(); g.arc(lx, ly, r + 10, -Math.PI / 2, -Math.PI / 2 + easeInOut(charge) * Math.PI * 2); g.stroke(); }
  snd.mix({ party: lerp(.62, .08, e), close: lerp(.9, .3, e), box: e, dream: .5, now: .6, fire: living ? .9 : 0, chat: .7, key: S.era === 'next' ? 2 : 0 });
}

function midnight(dt) {
  const t = T - S.at; follow(dt);
  if (t < M.black) {
    const u = ramp(t, 0, M.spin); S.hours = 1.2 + easeInOut(u) * 46.8; S.snow += dt * 16 * Math.sin(u * Math.PI); tonight(); out.walkers(g);
    for (let i = 0; i < 5; i++) once('c' + i, M.count + i * M.countStep, () => { snd.play('bell'); snd.play('count', i); light.pop = T; if (!calm) shake = .12 + i * .05; });
    // the week thins the memory out; the last five seconds take what's left
    const left = clamp(1 - (t - M.count) / (5 * M.countStep)); glow(light.x, light.y, Math.max(0, LIGHT.street * V.v * (.6 + .4 * (1 - u)) * easeOut(left) + (left ? pop() : 0)), () => elsewhen('then'));
    title(); snow();
    // every strike pushes the night a little further out from the clock
    const [cx, cy] = toScreen(V, CLOCK.x, CLOCK.y), far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)); let rr = 0; M.reach.forEach((f, i) => { rr += (f - (M.reach[i - 1] ?? 0)) * easeOut(ramp(t, M.count + i * M.countStep, .75)); }); if (calm) rr = t > M.count + 4 * M.countStep ? 1.03 : 0;
    if (rr > 0) disc(cx, cy, rr * far, () => { night(.62); snow(1, COLOR.paper, COLOR.ink); }, .8); document.body.classList.toggle('black', rr > .7); return snd.mix({ party: .3 * left, close: .4 * (1 - u), now: .8, dream: .5 * left });
  }
  document.body.classList.toggle('black', t < M.dawn + 1.3);
  once('dark', M.black, () => { snd.play('dark'); light.r = 0; S.lit = false; sky.clear(); mouse.pts = []; say('Midnight. The street goes dark.'); });
  const order = ['gran', 'cat', 'living', 'attic', 'bed', 'kitchen', 'kids', 'bath'];
  M.buzz.forEach((b, i) => once('b' + i, b, () => { snd.play('buzz', i); S.buzz = T; if (!i) say('Grandma’s phone lights up. Then another message, and another. It’s the whole family.'); }));
  once('dawn', M.dawn, () => { snd.play('bloom'); S.era = 'next'; S.turned = true; S.hours = 9.7; say('It’s next year. The house is full again.'); });
  once('relight', M.show - .2, () => { S.lit = true; snd.play('light'); embers.add(light.tx, light.ty, 12, 220, COLOR.next); });
  SHOW.forEach(([at, x, y, R], i) => once('r' + i, M.show + at, () => { if (!calm) sky.launch(W * x, H * y, R * clamp(Math.min(W, H) / 700, .6, 1.3)); }));
  if (t < M.gather) {
    const bz = S.buzz ? Math.exp(-(T - S.buzz) * 6) : 0, u = easeInOut(ramp(t, M.dawn, M.dawnLen)), lit = () => order.forEach((k, i) => { if (t < M.buzz[i]) return; const p = calm ? 1 : easeOut(ramp(t, M.buzz[i], .3)), o = WINDOWS[k], fresh = i === M.buzz.filter(b => t >= b).length - 1; g.save(); cam(V); g.translate(o.x + o.w / 2 + (fresh ? Math.sin(T * 80) * bz * 1.6 : 0), o.y + o.h / 2); g.scale(p, p); g.translate(-o.x - o.w / 2, -o.y - o.h / 2); litWindow(k, 'next'); g.restore(); });
    if (u < 1) { night(lerp(.62, .36, ramp(t, M.black, 1.2)) + .4 * sky.light); lit(); if (t > M.show) { g.globalAlpha = ramp(t, M.show, .8); doorway('next', .9); g.globalAlpha = 1; } flat(); sky.draw(g); snow(1, COLOR.paper, COLOR.ink); }
    if (u > 0) { const [x, y] = toScreen(V, CLOCK.x, CLOCK.y); disc(x, y, u * Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) * 1.04, () => { wash(COLOR.paper); tonight(); lit(); doorway('next', .9); title(); snow(); }, .8); }
    const fire = ramp(t, M.show, 2); return snd.mix({ party: Math.max(fire * .5, ramp(t, M.dawn, 1) * .85), dream: fire, close: lerp(.45, 1, ramp(t, M.dawn - .3, 1.2)), key: 2, tick: false, chat: ramp(t, M.dawn, 1) });
  }
  // full again, then it settles gently into your hand. Nobody slams a door this time.
  tonight(); let home = 0; const flying = [];
  KEYS.forEach((k, i) => { const u = (t - M.gather - i * M.stagger) / M.fly; if (u < 0) { cam(V); litWindow(k, 'next'); } else if (u < 1) flying.push([k, u]); else { home++; once('h' + k, 0, () => { light.pop = T; snd.play('drop', i); }); } });
  light.r = lerp(light.r, LIGHT.street * V.v * home / KEYS.length, .16); glow(light.x, light.y, light.r + (home ? pop() : 0), () => elsewhen('next'));
  for (const [k, u] of flying) fly(k, u, 'next'); title(); snow(); const f = ramp(t, M.gather, 2); snd.mix({ party: lerp(.95, .4, f), close: lerp(1, .4, f), key: 2, now: f * .7 });
  if (home === KEYS.length && t > M.gather + KEYS.length * M.stagger + M.fly + .3) { go('street'); say('New Year’s morning. Your light now shows next year. Open a window, or turn the clock back to last night.'); }
}
// [when, across, up, size]. A handful, with room to breathe between them.
const SHOW = [[.1, .17, .34, 95], [1.5, .84, .24, 125], [2.7, .3, .17, 80], [3.4, .5, .15, 190]];
// The same street, white on black.
function night(glow) { wash(COLOR.paper); tonight(); flat(); if (gift.now.dress) { g.globalCompositeOperation = 'saturation'; g.fillStyle = '#888'; g.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; g.globalAlpha = clamp(1 - glow); wash(COLOR.ink); g.globalAlpha = 1; g.save(); cam(V); g.beginPath(); for (const [x, y, w, h] of NEXTDOOR) g.rect(x, y, w, h); g.clip(); g.globalAlpha = Math.min(1, glow * 1.2); const q = Math.round(lookX(500) * 4) / 4; street.paint(g, 'now', calm ? 0 : T, { look: q, id: q }); g.restore(); g.globalAlpha = 1; if (hung()) { cam(V); shine(g, 'street', hung(), calm ? 0 : T, .9); } }

// The sparkler, always last, always on top.
function hand(dt) {
  if (dress.on) { mouse.pts = []; flat(); embers.draw(g, S.phase !== 'room'); return dress.cursor(g, light.tx, light.ty, S.phase === 'room' ? roomCam(room.k).v : V.v); }
  const p = S.phase, night = p === 'midnight' && T - S.at > M.black && T - S.at < M.dawn + .9, mode = p === 'room' || (p === 'fly' && (T - S.at) / FLY[S.dir > 0 ? 'in' : 'out'] > (S.dir > 0 ? .62 : 2)) || (p === 'fly' && S.dir < 0 && (T - S.at) / FLY.out < .38) ? 'room' : night ? 'night' : 'paper', x = light.tx, y = light.ty; flat(); g.globalAlpha = 1;
  const L = mode === 'night' ? .5 : .32, last = mouse.pts.at(-1), show = mouse.on && !mouse.ui; if (S.lit && show && !calm) { if (!last || Math.hypot(last.x - x, last.y - y) > 1.5) { mouse.pts.push({ x, y, t: T, cut: !last || T - last.t > .3 }); if (last && mode === 'paper' && Math.random() < .3) embers.add(x, y, 1, 90, COLOR[S.era]); } } mouse.pts = mouse.pts.filter(q => T - q.t < L); if (mode !== 'paper') trail(g, mouse.pts, T, L, COLOR[S.era === 'next' || night ? 'next' : 'then']);
  embers.draw(g, mode === 'paper'); if (!show || (night && !S.lit)) return; S.hot = lerp(S.hot || 0, S.hover || grab || (p === 'street' && out.hit(...toWorld(V, x, y)) !== null) ? 1 : 0, .15);
  sparkler(g, x, y, calm ? 0 : T, { lit: !!S.lit, mode, col: COLOR[night ? 'next' : S.era], hot: S.hot });
}

const PHASES = { party, goodbye, street: streetPhase, fly: flyPhase, room: roomPhase, midnight };
let held = false; // tests step frames by hand
function loop(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; T += dt; if (!calm) S.snow += dt;
  shake *= .002 ** dt; cv.style.transform = shake > .01 ? `translate(${Math.sin(T * 80) * shake * 6}px,${Math.cos(T * 67) * shake * 6}px)` : '';
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.lineCap = g.lineJoin = 'round'; g.fillStyle = COLOR.paper; g.fillRect(0, 0, cv.width, cv.height);
  if (S.phase !== 'midnight') document.body.classList.remove('black');
  const span = [-V.x / V.v, (W - V.x) / V.v]; out.step(dt, span, S.phase !== 'midnight'); if (sky.busy || S.phase === 'midnight') sky.step(dt); embers.step(dt);
  if (dress.on || dress.lift) { const a = dress.lift; if (dress.tick(dt) !== a) { layout(dress.lift); place(); } }
  PHASES[S.phase](dt); pour(); hand(dt); if (!held) requestAnimationFrame(loop);
}
addEventListener('keydown', () => S.kb = true); addEventListener('pointerdown', () => S.kb = false);

document.fonts?.load(`700 60px ${FONT}`); dye(); resize(); addEventListener('resize', resize); [light.x, light.y] = [light.tx, light.ty] = toScreen(V, 412, 450); go('party'); arrive(); for (const e of ['hashchange', 'popstate']) addEventListener(e, () => location.reload());
// Jump links for reviewing: ?at=street, ?at=living (or any room), ?at=midnight, ?at=next
const at = new URLSearchParams(location.search).get('at');
if (at === 'next') { S.turned = true; S.era = 'next'; S.hours = 9.7; } if (at) S.lit = true; if (at === 'street' || at === 'next') go('street'); if (at === 'midnight') go('midnight'); if (ROOMS[at]) { go('street'); enter(at); }
addEventListener('pointerdown', () => { if (S.phase === 'room' && !snd.disc) S.tried = null; }, true); // if the browser held the song back, any click lets it start
window.leftovers = { snd, dress, gift, cast: () => room?.scene.cast.who?.[S.era], roomK: () => room?.k, S, out, sky, mouse, light, now: () => T, view: () => V, enter, leave, toScreen, roomCam, hold: () => held = true, step: (n = 1) => { while (n--) loop(last + 16.7); } };
requestAnimationFrame(loop);

setTimeout(warm, 700);
