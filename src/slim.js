// Links are normally short (see house.js). If the cupboard can't be reached, everything travels inside the link instead,
// so it's made as small as it can be first. The full-size version stays on their own device.
const done = new Map(), once = (u, room, f) => { const k = room + u; if (!done.has(k)) done.set(k, f().catch(() => u).then(v => v && v.length < u.length ? v : u)); return done.get(k); };
const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });

// Browsers tuck a colour profile into every picture, half as big as the picture itself. These don't need one.
function bare(u) {
  if (!u.startsWith('data:image/webp')) return u; const b = Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0)), v = new DataView(b.buffer), four = i => String.fromCharCode(...b.slice(i, i + 4)); if (four(12) !== 'VP8X' || b[20] & 0x12) return u;
  for (let i = 12; i + 8 <= b.length; i += 8 + v.getUint32(i + 4, true) + (b[i + 4] & 1)) if (four(i) === 'VP8 ') { const n = 8 + v.getUint32(i + 4, true) + (b[i + 4] & 1), o = new Uint8Array(12 + n); o.set(b.slice(0, 12)); new DataView(o.buffer).setUint32(4, 4 + n, true); o.set(b.slice(i, i + n), 12); return 'data:image/webp;base64,' + btoa(String.fromCharCode(...o)); } return u;
}

// ---------- photos ----------
// Three photos share this many characters, so one photo on its own can stay nearly perfect.
// Fewer, cleaner pixels often look better than many bad ones: try a few sizes and keep whichever is closest to the original.
const SHARE = 3900, SIZES = [128, 108, 90, 74, 62];
const photo = (u, room) => u.length <= room * 1.15 ? u : once(u, room, async () => {
  const im = await load(u), W = 128, H = 160, make = (src, w, h) => { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, w, h); return c; }, look = c => c.getContext('2d').getImageData(0, 0, W, H).data;
  const want = look(make(im, W, H)), type = document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'; let best, least = Infinity, tiny;
  for (const w of SIZES) {
    const c = make(im, w, w * 1.25 | 0); let a = 0, b = .9, fit = null; for (let i = 0; i < 6; i++) { const q = (a + b) / 2, v = bare(c.toDataURL(type, q)); if (v.length <= room) { fit = v; a = q; } else { b = q; tiny = v; } } if (!fit) continue;
    const got = look(make(await load(fit), W, H)); let off = 0; for (let i = 0; i < got.length; i += 4) off += (got[i] - want[i]) ** 2 * .3 + (got[i + 1] - want[i + 1]) ** 2 * .59 + (got[i + 2] - want[i + 2]) ** 2 * .11; if (off < least) { least = off; best = fit; }
  } return best || tiny;
});

// ---------- drawings ----------
// Drop the points a line doesn't need. [x, y, x, y, ...] on a page of 100 by 100.
export function simple(s, slack = .8) {
  const n = s.length >> 1; if (n < 3) return s; const keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const todo = [[0, n - 1]];
  while (todo.length) { const [a, b] = todo.pop(), ax = s[a * 2], ay = s[a * 2 + 1], dx = s[b * 2] - ax, dy = s[b * 2 + 1] - ay, L = dx * dx + dy * dy; let far = slack, at = 0; for (let i = a + 1; i < b; i++) { const px = s[i * 2] - ax, py = s[i * 2 + 1] - ay, t = L ? Math.min(1, Math.max(0, (px * dx + py * dy) / L)) : 0, d = Math.hypot(px - t * dx, py - t * dy); if (d > far) { far = d; at = i; } } if (at) { keep[at] = 1; todo.push([a, at], [at, b]); } }
  return s.filter((_, i) => keep[i >> 1]);
}

// ---------- a voice ----------
// The answering machine only plays what an old phone line could carry, so that's all that needs to be sent.
const RATE = 48000, FRAME = 2880, VOICE = { codec: 'opus', sampleRate: RATE, numberOfChannels: 1, bitrate: 6000, opus: { application: 'voip', signal: 'voice', frameDuration: 60000, complexity: 10 } };
const CRC = Uint32Array.from({ length: 256 }, (_, i) => { let r = i << 24; for (let k = 0; k < 8; k++) r = r & 0x80000000 ? r << 1 ^ 0x04c11db7 : r << 1; return r >>> 0; });
function page(packets, kind, at, n) {
  const lace = packets.flatMap(p => [...Array(p.length / 255 | 0).fill(255), p.length % 255]), b = new Uint8Array(27 + lace.length + packets.reduce((t, p) => t + p.length, 0)), v = new DataView(b.buffer);
  b.set([0x4f, 0x67, 0x67, 0x53, 0, kind]); v.setUint32(6, at, true); v.setUint32(14, 1, true); v.setUint32(18, n, true); b[26] = lace.length; b.set(lace, 27); let o = 27 + lace.length; for (const p of packets) { b.set(p, o); o += p.length; }
  let c = 0; for (const x of b) c = (c << 8 ^ CRC[c >>> 24 ^ x]) >>> 0; v.setUint32(22, c, true); return b;
}
export function ogg(packets, samples, skip) {
  const word = s => [...s].map(c => c.charCodeAt(0)), out = [page([Uint8Array.from([...word('OpusHead'), 1, 1, skip & 255, skip >> 8, 0x80, 0xbb, 0, 0, 0, 0, 0])], 2, 0, 0), page([Uint8Array.from([...word('OpusTags'), 0, 0, 0, 0, 0, 0, 0, 0])], 0, 0, 1)];
  for (let i = 0; i < packets.length;) { let j = i, room = 255; while (j < packets.length && (room -= (packets[j].length / 255 | 0) + 1) >= 0) j++; const last = j === packets.length; out.push(page(packets.slice(i, j), last ? 4 : 0, last ? skip + samples : j * FRAME, out.length)); i = j; } return out;
}
const voice = u => u.startsWith('data:audio/ogg') && u.length < 11000 ? u : once(u, 0, async () => { // already small: a reply carries it on as it is
  if (!window.AudioEncoder || !(await AudioEncoder.isConfigSupported(VOICE)).supported) return u;
  const raw = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await (await fetch(u)).arrayBuffer()), O = new OfflineAudioContext(1, raw.length, RATE), s = O.createBufferSource(), lo = O.createBiquadFilter(), hi = O.createBiquadFilter(); s.buffer = raw; hi.type = 'highpass'; hi.frequency.value = 180; lo.type = 'lowpass'; lo.frequency.value = 3800; s.connect(hi); hi.connect(lo); lo.connect(O.destination); s.start();
  let d = (await O.startRendering()).getChannelData(0), top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); if (top < .002) return u;
  // leave out the quiet at either end
  const loud = top * .06, air = RATE * .18 | 0; let a = 0, b = d.length - 1; while (a < b && Math.abs(d[a]) < loud) a++; while (b > a && Math.abs(d[b]) < loud) b--; d = d.slice(Math.max(0, a - air), Math.min(d.length, b + air)); const up = Math.min(8, .8 / top), samples = d.length;
  const packets = []; let skip = 312, bad; const e = new AudioEncoder({ output(c, m) { const h = m?.decoderConfig?.description; if (h) { const v = ArrayBuffer.isView(h) ? new DataView(h.buffer, h.byteOffset, h.byteLength) : new DataView(h); if (v.byteLength > 11) skip = v.getUint16(10, true); } const p = new Uint8Array(c.byteLength); c.copyTo(p); packets.push(p); }, error: x => bad = x }); e.configure(VOICE);
  const whole = Math.ceil((samples + skip) / FRAME) * FRAME, pcm = new Float32Array(whole); for (let i = 0; i < samples; i++) pcm[i] = d[i] * up; for (let i = 0; i < whole; i += FRAME) { const f = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: FRAME, numberOfChannels: 1, timestamp: i / RATE * 1e6, data: pcm.subarray(i, i + FRAME) }); e.encode(f); f.close(); }
  await e.flush(); e.close(); if (bad || !packets.length) return u; const bytes = ogg(packets, samples, skip).flatMap(p => [...p]);
  const small = 'data:audio/ogg;base64,' + btoa(Array.from(bytes, x => String.fromCharCode(x)).join('')); await new OfflineAudioContext(1, 1, RATE).decodeAudioData(Uint8Array.from(bytes).buffer); return small; // only if it still plays
});

// The same things, ready to travel.
export async function slim(g) {
  if (!g) return g; const [photos, v] = await Promise.all([Promise.all(g.photos.map(u => u && photo(u, SHARE / g.photos.filter(Boolean).length | 0))), g.voice && voice(g.voice)]);
  return { ...g, photos, voice: v || null, mirror: g.mirror.map(s => simple(s)), hat: g.hat && { ...g.hat, d: g.hat.d.map(s => simple(s)) } };
}
