// The music and noises are made here, live. The one exception is a song somebody leaves: that plays a 30 second clip from Apple.
// Two old carols, long out of copyright, arranged for this house:
// What Child Is This (the tune is Greensleeves) and Silent Night (Gruber, 1818).
const N = n => 440 * 2 ** ((n - 69) / 12);
// [note, length], in sixteenths. Twelve to a bar of 6/8.
const CHILD = [[0, 10], [64, 2],
  [67, 4], [69, 2], [71, 3], [72, 1], [71, 2], [69, 4], [66, 2], [62, 3], [64, 1], [66, 2], [67, 4], [64, 2], [64, 3], [63, 1], [64, 2], [66, 4], [63, 2], [59, 4], [64, 2],
  [67, 4], [69, 2], [71, 3], [72, 1], [71, 2], [69, 4], [66, 2], [62, 3], [64, 1], [66, 2], [67, 3], [66, 1], [64, 2], [63, 3], [61, 1], [63, 2], [64, 6], [64, 6],
  [74, 6], [74, 3], [73, 1], [71, 2], [69, 4], [66, 2], [62, 3], [64, 1], [66, 2], [67, 4], [64, 2], [64, 3], [63, 1], [64, 2], [66, 4], [63, 2], [59, 6],
  [74, 6], [74, 3], [73, 1], [71, 2], [69, 4], [66, 2], [62, 3], [64, 1], [66, 2], [67, 3], [66, 1], [64, 2], [63, 3], [61, 1], [63, 2], [64, 12]];
const HOLY = [[62, 3], [64, 1], [62, 2], [59, 6]], ROUND = [[64, 4], [64, 2], [67, 3], [66, 1], [64, 2], [62, 3], [64, 1], [62, 2], [59, 6]];
const NIGHT = [...HOLY, ...HOLY, [69, 4], [69, 2], [66, 6], [67, 4], [67, 2], [62, 6], ...ROUND, ...ROUND, [69, 4], [69, 2], [72, 3], [69, 1], [66, 2], [67, 6], [71, 6], [67, 3], [62, 1], [59, 2], [62, 3], [60, 1], [57, 2], [55, 12]];
// name: [bass, ...voicing]. Two chords to a bar.
const Q = { Em9: [40, 55, 59, 62, 66], Em7: [40, 55, 59, 62, 64], D69: [38, 54, 57, 59, 64], D9: [38, 54, 57, 60, 64], CM7: [36, 52, 55, 59, 64], CM9: [36, 52, 55, 59, 62], B7: [35, 57, 59, 63, 66], Am6: [45, 57, 60, 64, 66], Am9: [45, 55, 59, 60, 64], GM9: [43, 54, 57, 59, 62], G6: [43, 52, 55, 59, 62], Bm7: [35, 54, 57, 62, 66] };
const CH1 = 'Em9 Em9 Em9 Em9 D69 D69 CM7 CM7 B7 B7 Em9 GM9 D69 Bm7 Am9 B7 Em9 Em9 GM9 GM9 D69 D69 Em7 CM7 B7 B7 GM9 GM9 D69 Bm7 Am9 B7 Em9 Em9';
const CH2 = 'GM9 Em9 GM9 Em9 D9 D9 G6 G6 CM9 Am9 Bm7 Em7 CM9 Am9 Bm7 Em7 D9 D9 G6 Em9 G6 D9 G6 G6';
export const SCORE = (() => { const at = {}; let n = 0; for (const [m, l] of [...CHILD, ...NIGHT]) { if (m) at[n] = [m, l]; n += l; } const chords = `${CH1} ${CH2}`.split(' ').map(c => Q[c]); return { at, chords, length: n }; })();

export class Sound {
  constructor(ctx) { this.on = true; this.given = ctx; }
  start() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const A = this.ac = this.given || new (window.AudioContext || window.webkitAudioContext)();
    const g = (v, to) => { const n = A.createGain(); n.gain.value = v; n.connect(to); return n; }, lp = (f, to) => { const n = A.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = f; n.Q.value = .4; n.connect(to); return n; };
    const lim = A.createDynamicsCompressor(); lim.threshold.value = -16; lim.ratio.value = 5; lim.attack.value = .006; lim.release.value = .3; lim.connect(A.destination);
    this.master = g(this.on ? .85 : 0, lim);
    // a big soft room, so everything sounds like it's remembered
    const len = A.sampleRate * 3.2 | 0, ir = A.createBuffer(2, len, A.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < len; i++) { const u = i / len, k = .5 - .42 * u; y += k * ((Math.random() * 2 - 1) - y); d[i] = y * (1 - u) ** 2.6 * Math.min(1, i / 500); } }
    const hall = A.createConvolver(); hall.buffer = ir; hall.connect(g(1.5, this.master)); this.hall = hall;
    this.lp = lp(9000, this.master); this.trio = g(0, this.lp); this.trio.connect(g(.16, hall)); this.chat = g(0, this.lp);
    this.dream = g(0, this.master); this.dream.connect(g(.75, hall)); this.now = g(0, this.master); this.fire = g(0, this.master); this.fx = g(.8, this.master); this.fx.connect(g(.3, hall)); this.pads = lp(850, this.dream);
    const nl = A.sampleRate * 2, b = this.noise = A.createBuffer(1, nl, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < nl; i++) d[i] = Math.random() * 2 - 1;
    const w = this._noise(this.now, .028, 240, .7), l = A.createOscillator(), lg = g(.014, w.gain); l.frequency.value = .11; l.connect(lg); l.start(); // wind in the chimney
    this._noise(this.fire, .05, 190, .5);
    this.voices = [98, 124, 150, 205, 236].map((f, i) => { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; const v = g(0, this.chat); for (const q of [500 + i * 70, 1150 + i * 130]) { const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = q; bp.Q.value = 5; o.connect(bp); bp.connect(v); } o.start(); return { o, v, f, next: 0 }; });
    this.rec = g(0, this.master); this.rec.connect(g(.12, hall)); const warm = A.createBiquadFilter(); warm.type = 'highpass'; warm.frequency.value = 130; warm.connect(lp(6800, this.rec)); this.recIn = warm; this.duck = 0;
    this.level = 0; this.dreamLevel = 0; this.unit = .17; this.tempo = .17; this.key = this.want = 0; this.step = 0; this.at = A.currentTime + .08; this.tickAt = this.crackAt = A.currentTime;
    if (!this.given) this.timer = setInterval(() => this._run(), 50);
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? .85 : 0, this.ac.currentTime, .12); }
  _noise(to, vol, freq, q = 1, type = 'bandpass') { const A = this.ac, s = A.createBufferSource(), f = A.createBiquadFilter(), n = A.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; n.gain.value = vol; s.connect(f); f.connect(n); n.connect(to); s.start(0, Math.random() * 1.5); return Object.assign(n, { src: s, f }); }
  _tone(to, f, t, len, vol, type = 'sine', slide, att = .006) { const A = this.ac, o = A.createOscillator(), n = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(vol, t + att); n.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(n); n.connect(to); o.start(t); o.stop(t + len + .02); return o; }
  _burst(t, len, vol, freq, q = 1, type = 'bandpass', to = this.fx) { const n = this._noise(to, 0, freq, q, type); n.gain.setValueAtTime(vol, t); n.gain.exponentialRampToValueAtTime(.0001, t + len); n.src.stop(t + len + .02); }

  // ---------- the band ----------
  celesta(m, t, v) { const f = N(m); this._tone(this.dream, f, t, 2.3, v); this._tone(this.dream, f * 4, t, .55, v * .16); this._tone(this.dream, f * 2, t, 1.1, v * .14); }
  harp(m, t, v) { this._tone(this.dream, N(m), t, 1.5, v, 'triangle'); }
  pad(m, t, len, v) { const A = this.ac; for (const d of [-5, 6]) { const o = A.createOscillator(), n = A.createGain(); o.type = 'sawtooth'; o.frequency.value = N(m); o.detune.value = d; n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + len * .55); n.gain.linearRampToValueAtTime(0, t + len * 1.5); o.connect(n); n.connect(this.pads); o.start(t); o.stop(t + len * 1.5 + .05); } }
  bass(m, t, len, v) { this._tone(this.trio, N(m), t, len, v, 'sine', 0, .015); this._tone(this.trio, N(m + 12), t, len * .6, v * .34, 'triangle', 0, .012); this._burst(t, .03, v * .12, 700, 1, 'bandpass', this.trio); }
  // a warm electric piano: one sine leaning on another
  keys(m, t, len, v) { const A = this.ac, f = N(m), c = A.createOscillator(), o = A.createOscillator(), i = A.createGain(), n = A.createGain(); o.frequency.value = f; c.frequency.value = f; i.gain.setValueAtTime(f * 1.1 * Math.min(1, v * 9), t); i.gain.exponentialRampToValueAtTime(f * .05, t + len * .5); o.connect(i); i.connect(c.frequency); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + .008); n.gain.exponentialRampToValueAtTime(.0001, t + len); c.connect(n); n.connect(this.trio); o.start(t); c.start(t); o.stop(t + len + .02); c.stop(t + len + .02); }
  brush(t, len, v, f = 5200) { const n = this._noise(this.trio, 0, f, .5); n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + len * .4); n.gain.linearRampToValueAtTime(0, t + len); n.src.stop(t + len + .02); }
  _beat(s, t, u) {
    const at = SCORE.at[s], h = s % 6, c = SCORE.chords[s / 6 | 0], k = this.key, dream = this.dreamLevel > .02, trio = this.level > .02, swing = h % 2 ? u * .22 : 0, soft = () => .85 + Math.random() * .3; t += swing;
    if (dream) { if (at) this.celesta(at[0] + 12 + k, t, .2 * soft()); if (h % 2 === 0) this.harp(c[1 + (h / 2 + (s / 6 | 0) % 2) % 4] + 12 + k, t + .012, .055 * soft()); if (!h) for (const m of c.slice(1)) this.pad(m + k, t, u * 6, .021); }
    if (trio) {
      if (!h) this.bass(c[0] + k, t, u * 5, .4); if (h === 4 && s % 12 > 6) this.bass(c[0] + 7 + k, t, u * 2.4, .26);
      if (h === 2 || (h === 5 && s % 12 < 6)) c.slice(1).forEach((m, i) => this.keys(m + k, t + i * .007, u * (h === 2 ? 4 : 2.2), .05 * soft()));
      if (at) { this.keys(at[0] + 12 + k, t, Math.max(.5, at[1] * u * 1.4), .12 * soft()); if (at[1] > 3) this.keys(at[0] + k, t + .004, at[1] * u, .04); }
      if (h % 2 === 0) this.brush(t, u * 1.7, h === 2 ? .05 : .028); if (h === 3) this._burst(t, .05, .035, 8200, 1, 'highpass', this.trio);
    }
  }
  // How much of each world we hear, 0..1. dream: the empty house. party: the full one.
  // Put a record on. The band goes quiet while it plays.
  record(url) {
    if (!this.ac || this.spinning === url) return; this.stopRecord(); this.spinning = url; const a = this.disc = new Audio(); a.crossOrigin = 'anonymous'; a.preload = 'auto'; a.src = url; const src = this.ac.createMediaElementSource(a); src.connect(this.recIn); const t = this.ac.currentTime; this.rec.gain.cancelScheduledValues(t); this.rec.gain.setTargetAtTime(.8, t, .5);
    this._burst(t + .02, .12, .5, 500, .8); a.onended = () => { this.lift = setTimeout(() => { a.currentTime = 0; a.play().catch(() => {}); }, 2200); }; a.onerror = () => { if (this.disc === a) this.stopRecord(); }; a.play().catch(() => { if (this.disc === a) this.stopRecord(); });
  }
  stopRecord() { const a = this.disc; if (!a) return; clearTimeout(this.lift); this.disc = this.spinning = null; a.onended = a.onerror = null; const t = this.ac.currentTime; this.rec.gain.cancelScheduledValues(t); this.rec.gain.setTargetAtTime(0, t, .18); setTimeout(() => { a.pause(); a.removeAttribute('src'); a.load(); }, 900); }
  // Play a message the way an old answering machine would. Resolves when it's over.
  async tape(bytes) {
    this.start(); const A = this.ac, b = await A.decodeAudioData(bytes); this.stopTape(); const s = A.createBufferSource(), hp = A.createBiquadFilter(), lo = A.createBiquadFilter(), v = A.createGain(), hiss = this._noise(this.master, .012, 3400, .5), t = A.currentTime + .1; s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 340; lo.type = 'lowpass'; lo.frequency.value = 3000;
    let peak = .05; for (const x of b.getChannelData(0)) peak = Math.max(peak, Math.abs(x)); v.gain.value = Math.min(6, .8 / peak); const w = A.createOscillator(), wg = A.createGain(); w.frequency.value = 5.1; wg.gain.value = .0035; w.connect(wg); wg.connect(s.playbackRate); w.start(); s.connect(hp); hp.connect(lo); lo.connect(v); v.connect(this.master);
    this._burst(t, .05, .6, 1900, 1.5); this._tone(this.fx, 1000, t + .25, .5, .16); s.start(t + 1); const end = t + 1 + b.duration; this._tone(this.fx, 1000, end + .15, .18, .13); this._tone(this.fx, 1000, end + .42, .18, .13); this._burst(end + .75, .05, .6, 1500, 1.5);
    return new Promise(r => { const stop = () => { if (this.tapeStop !== stop) return; this.tapeStop = null; clearTimeout(id); for (const n of [s, w, hiss.src]) try { n.stop(); } catch { /* already stopped */ } r(); }, id = setTimeout(stop, (b.duration + 2) * 1000); this.tapeStop = stop; });
  }
  stopTape() { this.tapeStop?.(); }
  mix({ party = 0, now = 0, box = 0, close = 1, key = 0, tick = true, dream = 0, fire = 0, tempo = .2, chat = 1 }) {
    if (!this.ac) return; const t = this.ac.currentTime, q = this.duck = this.quiet || this.disc || this.tapeStop ? Math.min(1, this.duck + .04) : Math.max(0, this.duck - .01), z = 1 - q * .96; this.want = key; this.level = party; this.dreamLevel = Math.max(dream, box); this.ticking = tick && now > .05; this.tempo = tempo; this.fireLevel = fire;
    this.trio.gain.setTargetAtTime(party * .85 * z, t, .18); this.chat.gain.setTargetAtTime(party * .14 * chat * (1 - q * .7), t, .1); this.now.gain.setTargetAtTime(now, t, .2); this.fire.gain.setTargetAtTime(fire, t, .4); this.dream.gain.setTargetAtTime(Math.max(dream, box) * .8 * z, t, .3);
    this.lp.frequency.setTargetAtTime(420 + 8600 * close * close, t, .15);
  }
  _run(ahead = .3) {
    const A = this.ac, t = A.currentTime; if (A.state !== 'running' && !this.given) return;
    if (this.at < t - .4) this.at = t + .05; if (this.tickAt < t - .5) this.tickAt = t + .02; if (this.crackAt < t) this.crackAt = t;
    while (this.at < t + ahead) {
      if (this.step % 12 === 0) this.key = this.want; this.unit += (this.tempo - this.unit) * .08; const quiet = this.level <= .02 && this.dreamLevel <= .02;
      if (quiet) this.rest = (this.rest || 0) + 1; else { if (this.rest > 12) this.step = 9; this.rest = 0; this._beat(this.step, this.at, this.unit); } // after a silence, begin again from the first note
      this.at += this.unit; if (!quiet) this.step = (this.step + 1) % SCORE.length;
    }
    while (this.tickAt < t + ahead) { if (this.ticking) this._tone(this.now, (this.tock = !this.tock) ? 1900 : 1500, this.tickAt, .03, .035, 'triangle'); this.tickAt += 1; }
    while (this.crackAt < t + ahead) { if (this.fireLevel > .05) this._burst(this.crackAt, .02 + Math.random() * .04, .05 + Math.random() ** 4 * .4, 1400 + Math.random() * 3200, 2, 'bandpass', this.fire); this.crackAt += .04 + Math.random() ** 2 * .5; }
    if (this.disc && !this.disc.paused && Math.random() < .3) this._burst(t + Math.random() * .05, .006 + Math.random() * .01, .02 + Math.random() ** 5 * .16, 2200 + Math.random() * 3500, 1.5, 'bandpass', this.rec);
    if (this.level > .01) for (const v of this.voices) if (t > v.next) { const talk = Math.random() > .3, len = talk ? .08 + Math.random() * .14 : .3 + Math.random() * .8; v.v.gain.setTargetAtTime(talk ? .14 + Math.random() * .14 : 0, t, .025); v.o.frequency.setTargetAtTime(v.f * (.86 + Math.random() * .42), t, .04); v.next = t + len; }
  }
  play(name, n = 0) {
    if (!this.ac) return; const A = this.ac, t = A.currentTime + .005, X = this.fx, T = (...a) => this._tone(X, ...a), B = (...a) => this._burst(...a), swish = (f0, f1, len, v) => { const s = this._noise(X, 0, f0, .8); s.gain.linearRampToValueAtTime(v, t + len * .45); s.gain.linearRampToValueAtTime(0, t + len); s.f.frequency.exponentialRampToValueAtTime(f1, t + len * .8); s.src.stop(t + len + .05); };
    ({
      knock: () => [0, .17, .32].forEach(d => { T(170, t + d, .09, .7, 'sine', 80); B(t + d, .04, .5, 900); }),
      open: () => { T(180, t, .45, .04, 'sawtooth', 420); B(t, .3, .2, 700); },
      slam: () => { T(95, t, .5, 1, 'sine', 34); B(t, .22, 1.4, 300, .6, 'lowpass'); B(t + .09, .03, .7, 2600); },
      drop: () => { const m = [74, 76, 79, 81, 83, 86, 88, 91][n % 8]; T(N(m), t, 1.4, .24); T(N(m + 24), t, .4, .035); },
      light: () => { swish(3000, 7500, .5, .12); for (let i = 0; i < 10; i++) B(t + .1 + Math.random() * .7, .02, .12, 4000 + Math.random() * 4000, 2); },
      whoosh: () => { swish(260, 1100, 1.5, .16); [79, 83, 86, 91].forEach((m, i) => T(N(m), t + .12 + i * .11, 1.2, .045)); },
      latch: () => { B(t, .03, .4, 2400, 2); B(t + .07, .04, .3, 1200, 2); T(310, t + .16, .5, .018, 'sawtooth', 470); },
      thud: () => { T(120, t, .16, .4, 'sine', 60); for (let i = 0; i < 5; i++) B(t + .12 + i * .07, .1, .14, 700, .7, 'lowpass'); },
      flap: () => { for (let i = 0; i < 7; i++) B(t + i * .085, .05, .16, 900 + i * 60, 1); T(2300, t, .09, .05, 'sine', 3000); T(2600, t + .13, .09, .05, 'sine', 3200); },
      gasp: () => { for (let i = 0; i < 3; i++) B(t + i * .03, .16, .24, 1500 + i * 500, 3); },
      giggle: () => { for (let i = 0; i < 9; i++) T(620 + (i % 3) * 130 + Math.random() * 60, t + i * .085 + Math.random() * .02, .07, .11, 'triangle', 480); },
      snore: () => { B(t, .7, .2, 160, 3); },
      paper: () => { for (let i = 0; i < 9; i++) B(t + i * .045 + Math.random() * .02, .05, .3, 2600 + Math.random() * 3000, 1.4); },
      scribble: () => { for (let i = 0; i < 7; i++) B(t + i * .055 + Math.random() * .012, .05, .17 + .06 * (i % 2), (i % 2 ? 1500 : 2300) + Math.random() * 500, 1.2); },
      wind: () => { for (let i = 0; i < 26; i++) T(1500 + i * 30, t + 2.2 * Math.sqrt(i / 26), .025, .1, 'triangle'); },
      count: () => { const v = [196, 185, 174, 165, 147][n] || 200, f = A.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420; f.connect(X); for (let i = 0; i < 5; i++) this._tone(f, v * (.97 + i * .02), t + i * .012, .34, .3, 'sawtooth', v * .86); },
      dark: () => { T(62, t, 1.6, .8, 'sine', 28); },
      buzz: () => { for (const d of [0, .16]) { T(158, t + d, .13, .16, 'square'); B(t + d, .12, .2, 240, 2); } T(N([76, 79, 81, 83, 86, 88, 91, 93][n % 8] + 2), t + .05, 1.4, .1); },
      launch: () => { const s = T(420, t, .85, .035, 'sine', 1500); s.detune.value = Math.random() * 300; swish(700, 2400, .85, .05); },
      boom: () => { const k = Math.min(1.5, n || 1); T(88, t, .7 * k, .6 * k, 'sine', 30); B(t, .5 * k, .5 * k, 260, .5, 'lowpass'); B(t + .03, .3, .1, 1800, .7); },
      crackle: () => { for (let i = 0; i < 9; i++) B(t + Math.random() * .4, .018, .16, 3200 + Math.random() * 3800, 2); },
      bell: () => { [[.5, 3.4, .2], [1, 2.8, .26], [1.19, 2, .12], [1.5, 1.6, .09], [2, 1.2, .1], [2.66, .7, .05]].forEach(([m, l, v]) => T(196 * m, t, l, v)); },
      bloom: () => [57, 64, 69, 73, 76, 81, 85, 88].forEach((m, i) => T(N(m), t + i * .08, 2.6, .12)),
      toggle: () => { T(N(n ? 86 : 79), t, .9, .16); T(N(n ? 91 : 74), t + .09, 1.1, .12); },
    })[name]?.();
  }
}
export const CUES = [
  ['knock', 'Knock'], ['slam', 'Door shuts'], ['drop', 'A room goes quiet'], ['light', 'Sparkler catches'], ['whoosh', 'Through the window'], ['snore', 'Snore'], ['gasp', 'Caught'], ['giggle', 'Giggle'],
  ['paper', 'Paper hat'], ['wind', 'Clock runs'], ['bell', 'Clock strikes'], ['count', 'Neighbours counting'], ['buzz', 'Someone texts'], ['launch', 'Rocket'], ['boom', 'Firework'], ['bloom', 'Next year arrives'],
];
