// The cards you write on, and the ones you find.
import { slim } from './slim.js';
import { putAway, takeOut, isShort } from './house.js';
import { blank, tidy, pack, unpack, bundle, unbundle, shrink, has, count, dressed, layer, mirrorArt, bytesOf, ALL, LIMIT } from './gift.js';
import { KINDS, look, spotify, coverOf, linkOf, appleOf } from './covers.js';
import { HATS, plainHat, tidyHat } from './props.js';
import { head } from './people.js';
import { Ink } from './ink.js';

const KEY = 'leftovers.mine', BACK = 'leftovers.back', $ = id => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const { style, ...p } = props, e = Object.assign(document.createElement(tag), p); if (style) e.style.cssText = style; e.append(...kids.filter(k => k != null)); return e; };
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };

// mine: what I'm leaving. theirs: what someone left for me. base: whatever was in the house before that.
// now: everything you can see in the house at the moment.
export const gift = { dress(d) { this.mine = { ...this.mine, dress: d }; save(); }, get any() { return count(this.mine) > 0 || dressed(this.mine); }, mine: tidy(load(KEY)), theirs: null, base: null, replying: false, found: new Set(), rev: 0, now: null, onchange() {}, sound() {}, begin() {}, turned: () => false, get own() { return !this.theirs || this.replying; }, get left() { return ALL.filter(k => has(this.theirs, k) && !this.found.has(k)); } };
const refresh = () => { gift.rev++; gift.now = layer(gift.base || blank(), gift.own ? gift.mine : gift.theirs); gift.onchange(); }; gift.now = layer(blank(), gift.mine);
const save = () => { try { localStorage.setItem(gift.replying ? BACK : KEY, JSON.stringify(gift.replying ? { ...gift.mine, re: gift.re } : gift.mine)); } catch { /* private window: it just won't be remembered */ } refresh(); };
const them = () => gift.mine.to || 'someone', by = k => gift.now.who[k] || 'Someone';
export const TAGS = { photos: ['Hang photos', 'Change photos'], hat: ['Make a paper hat', 'Change the hat'], note: ['Leave a note', 'Change the note'], letter: ['Write for next year', 'Change the letter'], voice: ['Leave a message', 'Change the message'], keep: ['Leave a book, a film, a song', 'Change these'], mirror: ['Draw on the mirror', 'Draw again'], secret: ['Hide a secret', 'Change the secret'] };

const dlg = $('card'), show = (cls, ...kids) => { dlg.className = cls; dlg.replaceChildren(el('button', { className: 'x', type: 'button', ariaLabel: 'Close', innerHTML: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15"/></svg>', onclick: () => dlg.close() }), ...kids.filter(k => k != null && k !== false)); if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; dlg.querySelector('textarea, input:not([type=file])')?.focus({ preventScroll: true }); gift.sound('paper'); };
dlg.addEventListener('close', () => { gift.closing?.(); gift.closing = null; });
dlg.addEventListener('click', e => { if (e.target === dlg) { const r = dlg.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close(); } });
const h = t => { const e = el('h2', { textContent: t, id: 'cardname' }); return e; }, p = (t, c = '') => el('p', { textContent: t, className: c });
const area = (k, ph, rows) => { const n = el('span', { className: 'n' }), a = el('textarea', { value: gift.mine[k], maxLength: LIMIT[k], placeholder: ph, rows }); a.setAttribute('aria-labelledby', 'cardname'); const c = () => { a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px'; const l = LIMIT[k] - a.value.length; n.textContent = l < 30 ? `${l} left` : ''; }; a.oninput = c; c(); return [a, n]; };
function finish(k, label, get, empty) { // the buttons under every card
  const go = el('button', { className: 'do', type: 'button', textContent: label, onclick: () => { gift.mine = tidy({ ...gift.mine, [k]: get() }); save(); dlg.close(); if (has(gift.mine, k)) gift.sound('drop', 3); } });
  return el('div', { className: 'row' }, go, has(gift.mine, k) ? el('button', { className: 'quiet', type: 'button', textContent: 'Take it away', onclick: () => { gift.mine = { ...gift.mine, [k]: empty }; save(); dlg.close(); } }) : null);
}
const field = (label, value, max, ph = '') => { const i = el('input', { type: 'text', value, maxLength: max, placeholder: ph, autocomplete: 'off' }); return [el('label', {}, el('span', { textContent: label }), i), i]; };

// The front of it, or a plain cloth cover with the title on if there's no picture.
function sleeve(e, i, small) { const box = el('span', { className: 'sleeve k' + i }), u = coverOf(e, i)?.replace(...(small ? ['-L.jpg', '-M.jpg'] : ['', ''])).replace(...(small ? ['400x600bb', '160x240bb'] : ['', ''])), plain = () => box.replaceChildren(el('b', { textContent: e.t })); plain(); if (u) box.append(el('img', { alt: '', referrerPolicy: 'no-referrer', onerror: plain, src: u })); return box; }
// Type a few letters and it suggests the rest.
const DOODLE = ['<path d="M5 6c5-2 9-1 13 2 4-3 8-4 13-2v21c-5-2-9-1-13 2-4-3-8-4-13-2zM18 8v21"/>', '<path d="M5 14h26v15H5zM5 14l-1-6 25-4 1 6zM11 7l3 6M18 6l3 6"/>', '<circle cx="18" cy="18" r="13"/><circle cx="18" cy="18" r="4"/><path d="M18 9a9 9 0 0 1 8 5"/>'];
function finder(i) {
  const K = KINDS[i], id = 'find' + i, out = el('ul', { className: 'finds', id }), msg = p('', 'n'), wrap = el('div', { className: 'finder' }), art = el('span', { className: 'doodle', innerHTML: `<svg viewBox="0 0 36 36" aria-hidden="true">${DOODLE[i]}</svg>` }), box = el('input', { type: 'text', maxLength: 200, placeholder: K.label, autocomplete: 'off', spellcheck: false, enterKeyHint: 'search' }); let pick = gift.mine.keep[i], wait, ask, list = [], on = -1;
  msg.setAttribute('role', 'status'); out.setAttribute('role', 'listbox'); out.setAttribute('aria-label', 'Suggestions'); for (const [k, v] of [['role', 'combobox'], ['aria-label', K.label], ['aria-autocomplete', 'list'], ['aria-controls', id], ['aria-expanded', 'false']]) box.setAttribute(k, v);
  const take = e => { pick = e; list = []; gift.sound('paper'); draw(true); }, mark = n => { on = n; [...out.children].forEach((o, j) => o.setAttribute('aria-selected', j === n)); n < 0 ? box.removeAttribute('aria-activedescendant') : box.setAttribute('aria-activedescendant', `${id}-${n}`); out.children[n]?.scrollIntoView({ block: 'nearest' }); };
  const draw = focus => { if (pick) { const b = el('button', { type: 'button', className: 'quiet', textContent: 'Change', onclick: () => { box.value = pick.t; pick = null; offer([]); draw(); box.focus(); box.select(); find(); } }); b.setAttribute('aria-label', `Change ${K.label.toLowerCase()}`); wrap.replaceChildren(el('div', { className: 'picked' }, sleeve(pick, i), el('div', {}, el('strong', { textContent: pick.t }), pick.b ? el('span', { textContent: pick.b }) : null), b)); if (focus) (dlg.querySelector('.finder input') || b).focus(); } else wrap.replaceChildren(el('div', { className: 'line' }, art, box), out, msg); };
  const bold = t => { const q = box.value.trim(), n = t.toLowerCase().indexOf(q.toLowerCase()); return n < 0 || !q ? [t] : [t.slice(0, n), el('b', { textContent: t.slice(n, n + q.length) }), t.slice(n + q.length)]; };
  const offer = (L, same) => { const held = same && list[on]; if (same && L.length && L.length === list.length && L.every((e, n) => e.c === list[n].c)) return; list = L; out.replaceChildren(...L.map((e, n) => { const o = el('li', { id: `${id}-${n}`, onpointerdown: x => x.preventDefault(), onclick: () => take(e), onpointermove: () => on !== n && mark(n) }, sleeve(e, i, true), el('span', { className: 'what' }, el('span', {}, ...bold(e.t)), e.b ? el('small', { textContent: e.b }) : null)); o.setAttribute('role', 'option'); return o; })); box.setAttribute('aria-expanded', L.length > 0); mark(held ? L.indexOf(held) : -1); };
  const find = async () => { ask?.abort(); const q = box.value.trim(), me = ask = new AbortController(); wrap.classList.remove('busy'); if (q.length < 2) { offer([]); msg.textContent = ''; return; } wrap.classList.add('busy');
    try { const L = await look(i, q, me.signal, L => { if (!me.signal.aborted && ask === me && !pick) { msg.textContent = ''; offer(L, true); } }); if (me.signal.aborted) return; if (i === 2 && spotify(q) && L[0]) return take(L[0]); msg.textContent = L.length ? '' : 'Nothing by that name. You can still leave it as just the title.'; offer(L, true); }
    catch { if (!me.signal.aborted) { offer([]); msg.textContent = spotify(q) ? 'Spotify doesn’t know that link. Copy it from the song’s Share menu.' : 'Couldn’t look that up. You can still leave it as just the title.'; } } finally { if (ask === me) wrap.classList.remove('busy'); } };
  box.oninput = () => { clearTimeout(wait); wait = setTimeout(find, 160); }; box.onkeydown = e => { if (!list.length) return; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark((on + (e.key === 'ArrowDown' ? 1 : list.length + (on < 0 ? 0 : -1))) % list.length); } else if (e.key === 'Enter') { e.preventDefault(); take(list[Math.max(0, on)]); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); offer([]); } };
  box.onblur = () => setTimeout(() => document.activeElement !== box && offer([]), 120); box.onfocus = () => { if (box.value.trim().length > 1 && !list.length) find(); }; draw(); return { el: wrap, value: () => pick || (/^https?:|^spotify:/.test(box.value.trim()) ? null : box.value) };
}

const WRITE = {
  note() { const [a, n] = area('note', 'Finish the mince pies. I mean it.', 2); show('sticky', h(`A note for ${them()}`), a, n, finish('note', 'Stick it on the fridge', () => a.value, '')); },
  letter() { const [a, n] = area('letter', 'By the time you read this…', 3); show('letter', h(`For ${them()}, next year`), p('It stays sealed until they wind the clock to midnight.'), a, n, finish('letter', 'Seal it', () => a.value, '')); },
  secret() { const [a, n] = area('secret', 'I kept the voicemail.', 1); show('dark', h('Something you’ve never said'), p('Nobody will see it on the wall until they hold the light there.'), a, n, finish('secret', 'Hide it', () => a.value, '')); },
  keep() { const f = [0, 1, 2].map(finder); show('wide', h(`Three things for ${them()} to keep`), ...f.map(x => x.el), p('Paste a Spotify link for the exact song. Covers are from Open Library, Wikipedia, Apple and Spotify.', 'fine'), finish('keep', 'Leave them by the bed', () => f.map(x => x.value()), [null, null, null])); },
  photos() {
    const now = [...gift.mine.photos], msg = p('', 'n'); msg.setAttribute('role', 'status');
    const slots = now.map((_, i) => { const im = el('img', { alt: '' }), t = el('span'), input = el('input', { type: 'file', accept: 'image/*', className: 'sr' }), rm = el('button', { type: 'button', className: 'quiet', textContent: 'Remove' }), draw = () => { im.hidden = rm.hidden = !now[i]; if (now[i]) im.src = now[i]; t.textContent = now[i] ? '' : 'Add a photo'; input.setAttribute('aria-label', `Photo ${i + 1}`); };
      input.onchange = async () => { const f = input.files[0]; if (!f) return; try { now[i] = await shrink(f); msg.textContent = ''; } catch { msg.textContent = 'That file won’t open as a photo. Try a JPG or PNG.'; } input.value = ''; draw(); }; rm.onclick = () => { now[i] = null; draw(); }; draw(); return el('div', { className: 'slot' }, el('label', { className: 'frame' }, im, t, input), rm); });
    show('wide', h('Hang three photos'), p('Only you and whoever you send the house to will see them.'), el('div', { className: 'frames' }, ...slots), msg, finish('photos', 'Hang them up', () => now, [null, null, null]));
  },
  hat() {
    let hat = tidyHat(gift.mine.hat) || plainHat(), s = null; const c = el('canvas', { width: 560, height: 500 }), g = c.getContext('2d'), X = 280, Y = 318, R = 128; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A paper hat on somebody’s head. Draw on it with a mouse or finger.');
    const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 560, 500); head(new Ink(g, { ws: 1.7 }), X, Y, R, { hair: 'bald', tash: true, eyes: s ? 'peek' : 'happy', mouth: 'grin', hat }); for (const b of box.querySelectorAll('button[data-k]')) b.setAttribute('aria-pressed', hat[b.dataset.k] === +b.dataset.v); n.textContent = hat.n; less.disabled = hat.n < 3; more.disabled = hat.n > 6; };
    const at = e => { const q = c.getBoundingClientRect(), x = ((e.clientX - q.left) / q.width * 560 - X) / R, y = ((e.clientY - q.top) / q.height * 500 - Y) / R; return [(x - .02 + 1.12) / 1.12 * 50, (1 + (y + .52) / 1.34) * 100].map(v => Math.round(Math.min(100, Math.max(0, v)))); };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); hat.d.push(s = at(e)); draw(); }; c.onpointermove = e => { if (!s) return; const [x, y] = at(e); if (Math.hypot(x - s.at(-2), y - s.at(-1)) >= 2 && s.length < 160) { s.push(x, y); draw(); } }; c.onpointerup = c.onpointercancel = () => { s = null; draw(); };
    const pick = (k, v, label, look) => { const b = el('button', { type: 'button', className: k === 'c' ? 'dab' : 'word', textContent: k === 'c' ? '' : label, style: look, onclick: () => { hat[k] = v; draw(); } }); if (k === 'c') b.setAttribute('aria-label', label); b.dataset.k = k; b.dataset.v = v; return b; }, step = (d, t, l) => { const b = el('button', { type: 'button', className: 'step', textContent: t, onclick: () => { hat.n = Math.min(7, Math.max(2, hat.n + d)); draw(); } }); b.setAttribute('aria-label', l); return b; }, n = el('span'), less = step(-1, '−', 'Fewer points'), more = step(1, '+', 'More points');
    const box = el('div', { className: 'making' }, el('div', {}, ...HATS.colours.map((x, i) => pick('c', i, HATS.names[i], `background:${x}`))), el('div', {}, ...HATS.called.map((x, i) => pick('x', i, x))), el('div', {}, less, el('span', {}, n, ' points'), more)); draw();
    const f = finish('hat', 'Leave it on the sofa', () => hat, null); f.append(el('button', { className: 'quiet', type: 'button', textContent: 'Rub out the drawing', onclick: () => { hat.d = []; draw(); } })); show('hat', h('Make a paper hat'), p('Draw on it. Somebody will be wearing it next year.'), c, box, f);
  },
  voice() {
    let voice = gift.mine.voice, rec = null, id = 0, gone = false; const SECS = 10, msg = p('', 'n'), bar = el('i'), reel = el('div', { className: 'reel' }, bar), go = el('button', { type: 'button', className: 'do' }), hear = el('button', { type: 'button', className: 'quiet', textContent: 'Listen' }); msg.setAttribute('role', 'status');
    const f = finish('voice', 'Leave it on the machine', () => voice, null), keep = f.firstChild, off = () => { clearTimeout(id); rec?.stream.getTracks().forEach(t => t.stop()); rec = null; reel.classList.remove('on'); }, draw = () => { go.textContent = rec ? 'Stop' : voice ? 'Record again' : 'Record'; hear.hidden = !voice || !!rec; keep.hidden = !voice || !!rec; go.className = voice && !rec ? 'quiet' : 'do'; };
    go.onclick = async () => {
      if (rec) return rec.stop(); gift.hush(); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { msg.textContent = 'This browser can’t record. Try Chrome, Edge or Safari.'; return; }
      let stream; try { msg.textContent = 'Your browser will ask to use the microphone.'; stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, autoGainControl: true } }); } catch (e) { msg.textContent = e.name === 'NotFoundError' ? 'No microphone found. Plug one in and try again.' : 'The microphone is blocked. Allow it from the address bar, then try again.'; return; }
      if (gone) return stream.getTracks().forEach(t => t.stop()); const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported(t)), bits = [], me = rec = new MediaRecorder(stream, { mimeType: type, audioBitsPerSecond: type?.includes('opus') ? 10000 : 24000 });
      me.ondataavailable = e => bits.push(e.data); me.onstop = async () => { off(); if (gone) return; const b = new Uint8Array(await new Blob(bits).arrayBuffer()), u = `data:${(type || 'audio/webm').split(';')[0]};base64,${btoa(Array.from(b, x => String.fromCharCode(x)).join(''))}`; if (tidy({ voice: u }).voice) { voice = u; msg.textContent = 'Got it.'; } else msg.textContent = b.length < 60 ? 'Nothing was recorded. Try again.' : 'That came out too big to fit in a link. Try a shorter one.'; draw(); };
      me.start(); gift.sound('drop', 6); msg.textContent = `Recording. You have ${SECS} seconds.`; reel.classList.add('on'); id = setTimeout(() => me.state === 'recording' && me.stop(), SECS * 1000); draw();
    };
    hear.onclick = () => gift.play(bytesOf(voice)).catch(() => { msg.textContent = 'Couldn’t play that back. Record it again.'; }); draw(); gift.quiet(true); show('voice', h('Leave a message after the tone'), p('Up to ten seconds. Only whoever you send the house to can play it.'), reel, msg, el('div', { className: 'row' }, go, hear), f); gift.closing = () => { gone = true; if (rec?.state === 'recording') rec.stop(); off(); gift.hush(); gift.quiet(false); };
  },
  mirror() {
    let art = gift.mine.mirror.map(s => [...s]), s = null; const c = el('canvas', { width: 440, height: 570 }), g = c.getContext('2d'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Steamed-up mirror. Draw with a mouse or finger.');
    const draw = () => { steam(g, art, 440, 570); }, at = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100].map(v => Math.round(Math.min(100, Math.max(0, v)))); };
    c.onpointerdown = e => { c.setPointerCapture(e.pointerId); art.push(s = at(e)); draw(); }; c.onpointermove = e => { if (!s) return; const [x, y] = at(e); if (Math.hypot(x - s.at(-2), y - s.at(-1)) >= 2 && s.length < 400) { s.push(x, y); draw(); } }; c.onpointerup = c.onpointercancel = () => s = null; draw();
    const f = finish('mirror', 'Leave it on the mirror', () => art, []); f.append(el('button', { className: 'quiet', type: 'button', textContent: 'Start again', onclick: () => { art = []; draw(); } })); show('mirror', h('Draw in the steam'), c, f);
  },
};
function steam(g, art, w, h) { g.clearRect(0, 0, w, h); const q = g.createRadialGradient(w / 2, h * .55, 30, w / 2, h / 2, h * .62); q.addColorStop(0, '#e9ecea'); q.addColorStop(1, '#b9bfbd'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a4038'; g.lineWidth = 15; mirrorArt(g, art, 0, 0, w, h); }

const READ = {
  note: g => show('sticky', h(`${by('note')} left a note`), p(g.note, 'said')),
  letter: g => gift.turned() ? show('letter', h(`From ${by('letter')}, last year`), p(g.letter, 'said')) : show('letter', h('Not yet'), p(`${by('letter')} sealed this for next year. Go back outside and wind the clock to midnight.`)),
  secret: g => show('dark', h('You found it'), p(g.secret, 'said')),
  hat: g => { const c = el('canvas', { width: 560, height: 500 }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'A paper hat on somebody’s head'); head(new Ink(c.getContext('2d'), { ws: 1.7 }), 280, 318, 128, { hair: 'bald', tash: true, eyes: 'happy', mouth: 'grin', hat: g.hat }); show('hat', h(`${by('hat')} made this`), c, p('See who’s wearing it next year.')); },
  voice: g => gift.play(bytesOf(g.voice)).catch(() => show('', h('The tape won’t play'), p('This browser can’t open the recording. Try the link in Chrome.'))),
  keep: g => show('wide', h(`${by('keep')} thinks you should keep these`), el('div', { className: 'shelf' }, ...g.keep.map((e, i) => e && el('a', { href: linkOf(e, i), target: '_blank', rel: 'noopener noreferrer' }, sleeve(e, i), el('strong', { textContent: e.t }), e.b ? el('span', { textContent: e.b }) : null, el('span', { className: 'go', textContent: i === 2 && !e.u ? 'Find on Spotify' : KINDS[i].verb }))).filter(Boolean)), g.keep[2]?.p ? el('p', { className: 'n' }, 'The record is playing 30 seconds of it, from ', el('a', { href: appleOf(g.keep[2]), target: '_blank', rel: 'noopener noreferrer', textContent: 'Apple Music' }), '.') : null),
  photos: g => show('wide', h(`${by('photos')} hung these up`), el('div', { className: 'frames' }, ...g.photos.filter(Boolean).map((u, i) => el('div', { className: 'frame' }, el('img', { src: u, alt: `Photo ${i + 1} from ${by('photos')}` }))))),
  mirror: g => { const c = el('canvas', { width: 440, height: 570 }); c.setAttribute('role', 'img'); c.setAttribute('aria-label', `A drawing by ${by('mirror')}`); steam(c.getContext('2d'), g.mirror, 440, 570); show('mirror', h(`${by('mirror')} was here`), c); },
};
export const found = k => { if (gift.theirs && !gift.replying && has(gift.theirs, k) && !gift.found.has(k) && (k !== 'letter' || gift.turned())) { gift.found.add(k); gift.sound('light'); gift.onchange(); } };
export const write = k => WRITE[k](), read = k => {
  if (!has(gift.now, k)) return; READ[k](gift.now); found(k); if (!gift.replying || k === 'voice') return; // looking at theirs again on your turn: yours can go here too
  dlg.append(el('div', { className: 'row' }, el('button', { className: 'do', type: 'button', textContent: 'Leave your own', onclick: () => write(k) })));
};

const sent = {};
export function openSend() {
  const g = gift.mine, n = count(g), back = gift.replying, [a, to] = field('Who is it for?', g.to, LIMIT.name, 'Their name'), [b, from] = field('Who is it from?', g.from, LIMIT.name, 'Your name'), keep = () => { gift.mine = tidy({ ...gift.mine, to: to.value, from: from.value }); save(); };
  to.onchange = from.onchange = keep; const done = dressed(g); if (!n && !done) return back ? show('', h('Leave something back'), p('Open any room and leave something in it. Then send the house home, with both your things inside.'), el('div', { className: 'row' }, el('button', { className: 'do', type: 'button', textContent: 'Go in', onclick: () => dlg.close() }))) : show('', h('Make this house for someone'), p('Colour it in, put up some decorations, and leave things around the rooms: photos, a note, your voice on the answering machine, a book, a film and a song, and a letter for next year. Then send them the house, and they go looking.'), a, b, el('div', { className: 'row' }, el('button', { className: 'do', type: 'button', textContent: 'Start leaving things', onclick: () => { keep(); dlg.close(); } })));
  const msg = p('', 'n'), under = () => { if (!back) return null; const u = { ...gift.base }; for (const k of ALL) if (has(gift.mine, k)) { u[k] = blank()[k]; } if (g.dress) u.dress = null; return u; }, link = async () => {
    keep(); const all = [gift.mine, under()], same = JSON.stringify(all), home = location.origin + location.pathname; if (sent.same === same) return sent.url; // asked twice, saved once
    try { sent.url = home + await putAway(await bundle(...all)); sent.same = same; return sent.url; } catch { return home + '#for=' + await pack(...await Promise.all(all.map(slim))); }
  }; msg.setAttribute('role', 'status');
  const copy = el('button', { className: 'do', type: 'button', textContent: 'Copy the link', onclick: async () => {
    msg.textContent = 'Packing it up…'; const coming = link(); let ok = true;
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': coming.then(u => new Blob([u], { type: 'text/plain' })) })]); } catch { try { await navigator.clipboard.writeText(await coming); } catch { ok = false; } }
    const u = await coming; if (ok) msg.textContent = u.length < 200 ? 'Copied. Send it to them.' : 'Copied, but the short link didn’t work just now, so this one is very long. Try again in a minute, or send it by email.'; else { const i = el('input', { value: u, readOnly: true }); i.setAttribute('aria-label', 'Link'); msg.replaceChildren('Copy this: ', i); i.select(); }
  } });
  const look = el('button', { className: 'quiet', type: 'button', textContent: 'See it the way they will', onclick: async () => { const w = open('', '_blank'), u = await link(); if (w) w.location = u; else location.href = u; } });
  show('', h(back ? 'Send it back' : 'Send the house'), p(back ? `You’ve ${n ? `left ${n === 1 ? 'one thing' : n + ' things'}` : 'done the house up'}. ${g.to ? g.to + ' will' : 'They’ll'} see it in the same house, with everything that was already here.` : n === ALL.length ? 'There’s something in every room.' : n ? `You’ve left ${n} of ${ALL.length} things${done ? ', and done the house up' : ''}.` : 'It’s all in your colours. There’s nothing hidden in it yet, if you want to leave a note first.'), a, b, el('div', { className: 'row' }, copy, look), msg, p('Everything is locked before it’s saved. Only the link opens it, for a year.', 'fine'), /^(localhost|127\.)/.test(location.hostname) ? p('This copy only runs on your computer. Send the link from the online version.', 'warn') : null);
}
// Same house, your turn. What they left stays where it is.
export function reply() {
  const t = gift.theirs, old = load(BACK); gift.base = layer(gift.base || blank(), t); gift.replying = true; gift.mine = old.re === gift.re ? tidy(old) : { ...blank(), to: t.from, from: t.to }; save(); openSend();
}
// You've been round their house. Now make one of your own, for somebody else. Nothing of theirs comes with you.
export function another() {
  const old = tidy(load(KEY)), n = count(old), some = n > 0 || dressed(old), mine = gift.own && !gift.replying, me = (gift.replying && gift.mine.from) || gift.theirs?.to || old.from, [a, to] = field('Who is it for?', '', LIMIT.name, 'Their name'), [b, from] = field('Who is it from?', me, LIMIT.name, 'Your name');
  const begin = things => { Object.assign(gift, { theirs: null, base: null, back: false, replying: false, re: null, found: new Set(), mine: tidy({ ...things, to: to.value, from: from.value }) }); history.pushState(null, '', location.pathname); save(); dlg.close(); gift.begin(); }; // the back button still goes to their house
  const button = (className, textContent, onclick) => el('button', { className, type: 'button', textContent, onclick }), what = [n === 1 ? 'the one thing you left' : n ? `the ${n} things you left` : '', dressed(old) ? 'your colours and decorations' : ''].filter(Boolean).join(', and ');
  show('', h(mine ? 'Start fresh' : 'Make one for someone'), p(mine ? `This clears ${what}, so you can do the house up for someone new. Houses you’ve already sent stay just as they were.` : some ? `You already have a house on this device${old.to ? `, for ${old.to}` : ''}, with ${what}. Start fresh and that’s cleared here, or carry on from it.` : 'An empty house, and your turn to do it up and leave things around it. Then send it, and they go looking.'), a, b,
    el('div', { className: 'row' }, button('do', some ? 'Clear it and start fresh' : 'Start leaving things', () => begin({})), mine ? button('quiet', 'Keep it as it is', () => dlg.close()) : some ? button('quiet', 'Keep what I have', () => begin(old)) : null));
}
export async function arrive() {
  const h = location.hash, long = /^#for=(.+)$/.exec(h); if (h.length < 6) return;
  try { if (!long && !isShort(h)) throw Error('cut'); const { top, under } = long ? await unpack(long[1]) : await unbundle(await takeOut(h)); if (count(top) || dressed(top)) { gift.theirs = top; gift.base = under; gift.back = !!under; gift.re = h.slice(-32); gift.found = new Set(); } }
  catch (e) { gift.broken = long || e.message === 'cut' || e.name === 'OperationError' ? 'Part of that link is missing, so here’s an empty house. Knock.' : e.message === 'gone' ? 'Nothing is saved at that link any more, so here’s an empty house. Knock.' : 'Their things didn’t load. Refresh to try again.'; } refresh();
}
// A picture of the house, to post or print.
export function openPicture(make) {
  const im = el('img', { alt: 'A drawing of the house, with your light over it', className: 'print' }), go = el('a', { className: 'do', textContent: 'Save picture', download: 'leftovers.png' }), row = el('div', { className: 'row' }, go, el('button', { className: 'quiet', type: 'button', textContent: 'Print', onclick: () => print() })); show('picture', h('Your house'), im, row);
  go.hidden = true; im.hidden = true; const wait = p('Drawing it…'); wait.setAttribute('role', 'status'); im.before(wait); make().then(c => c.toBlob(b => { if (!b) return; const u = URL.createObjectURL(b), f = new File([b], 'leftovers.png', { type: 'image/png' }); im.src = go.href = u; wait.remove(); go.hidden = im.hidden = false; gift.closing = () => setTimeout(() => URL.revokeObjectURL(u), 30000); if (navigator.canShare?.({ files: [f] })) row.append(el('button', { className: 'quiet', type: 'button', textContent: 'Share', onclick: () => navigator.share({ files: [f] }).catch(() => {}) })); }));
}
export const busy = () => dlg.open;
