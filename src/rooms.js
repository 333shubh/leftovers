// Everything alive in the six rooms. The rooms themselves are rendered (see /render).
import { head, hand, person, cat, cast } from './people.js';
import { dog } from './outdoors.js';
import { bauble, clockFace, paperHat } from './props.js';
import { ramp, lerp, easeInOut, SECOND_LOOK as S2 } from './tokens.js';

// cx: middle of the room. floor: where feet stand. start: who your light finds first. cat: it got here before you.
export const ROOMS = {
  living:  { name: 'Living room',  cx: 562,  floor: 858, start: [446, 800], cat: [662, 795, .95, 1] },
  kitchen: { name: 'Kitchen',      cx: 938,  floor: 858, start: [880, 770], cat: [764, 788, .9, 0] },
  hall:    { name: 'Hall',         cx: 1178, floor: 858, start: [1184, 762], cat: [1180, 846, 1, 0] },
  bed:     { name: 'Spare room',   cx: 486,  floor: 562, start: [530, 470], cat: [560, 511, .95, 1] },
  bath:    { name: 'Bathroom',     cx: 750,  floor: 562, start: [566, 470], cat: [609, 494, .85, 0] },
  kids:    { name: 'Children’s room', cx: 1078, floor: 562, start: [1152, 520], cat: [1146, 512, .95, 1] },
  // the neighbours. Nobody went home from here: they live alone, and they're still up
  left:    { name: 'Next door, on the left', cx: 2000, floor: 858, start: [1914, 750], cat: [2150, 850, .9, 1] },
  right:   { name: 'Next door, on the right', cx: 3000, floor: 858, start: [3096, 770], cat: [2790, 806, .9, 1] },
};
// What each room is up to, for people who listen instead of look.
// What you did for them tonight. The street reads this too.
export const town = { left: false, right: false };
export const TOLD = {
  left: ['Someone is having Christmas dinner alone at a table laid for two, and pulling a cracker with themselves.', 'The table is still laid for two, and still only one of them is sitting at it.', 'There’s somebody in the other chair.'],
  right: ['A child is looking out at your house through a telescope, and jumps when a cup of cocoa arrives.', 'They’re taller, and still looking across at your house.', 'One of the children from your house is there, taking turns at the telescope.'],
  living: ['Uncle is asleep on the sofa and the children are hanging baubles on him.', 'Uncle is asleep again, with a baby asleep on top. The armchair is empty except for everyone’s paper hats.'],
  kitchen: ['Something is burning. Grandma is fighting the smoke with a tea towel, a card game has turned serious, and a boy is using the smoke as cover to steal a biscuit.', 'Something is burning again. The boy who couldn’t reach the biscuit jar can reach it now.'],
  hall: ['A goodbye hug that keeps starting again. A boy waiting to leave gets his hopes up every time.', 'The same hug, going the other way: hello.'],
  bed: ['Two children bounce on the bed, sit down innocently when someone comes in, then start again. A suitcase will not stay shut.', 'They are still bouncing, only taller.'],
  bath: ['There’s one bathroom, a queue of four, and a boy who keeps pushing in.', 'The queue is exactly as long as last year.'],
  kids: ['A ghost story is getting to the scary part, and two children hide in a blanket fort.', 'The fort is back up, and there are three of them in it.'],
};
export const STAGE = { w: 780, h: 312, up: 284 }; // around cx and floor
export const boxOf = k => ({ x: ROOMS[k].cx - STAGE.w / 2, y: ROOMS[k].floor - STAGE.up, w: STAGE.w, h: STAGE.h });
export const HAT = { x: 712, y: 850 };

// ---------- little stories ----------
// A value that moves between moments: [[second, value], ...]
const seg = (c, K) => { if (c <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (c < K[i][0]) return lerp(K[i - 1][1], K[i][1], easeInOut((c - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K.at(-1)[1]; };
// Walking between places. Gives a person their x, which way they face, and their legs.
const trip = (c, K, f0 = 1, pace = 9) => { let f = f0, go = false; for (let i = 1; i < K.length; i++) { const [a, x] = K[i - 1], [b, y] = K[i]; if (c >= a && x !== y) f = y > x ? 1 : -1; if (c >= a && c < b && x !== y) go = true; if (c >= b && i === K.length - 1 && c > b + .3) f = f0; } return { x: seg(c, K), f, go, step: go ? Math.sin(c * pace) * 7 : 0 }; };
const during = (c, a, b) => c >= a && c < b;

// The sofa: the one spot with a second look. s = seconds since you leaned in (or -1).
export function uncle(I, era, t, s = -1, hatSaved = null) {
  const next = era === 'next', look = s >= 0, br = Math.sin(t * 2.1) * 3;
  const eye = look && s > S2.eye && s < S2.shut, smile = look && s > S2.smile, lift = look ? easeInOut(ramp(s, S2.lift, .5)) * (1 - easeInOut(ramp(s, S2.shut, .4))) : 0;
  const frozen = look && s > S2.freeze && s < S2.shut, kt = frozen ? 0 : t, giggle = look && s > S2.giggle, L = 13, c = t % L, more = Math.floor(t / L) % 5 + (c > 8 ? 1 : 0);
  const A = look ? { x: 452, f: 1, step: 0 } : trip(c, [[0, 452], [1, 452], [3, 398], [4.4, 398], [6.6, 452], [L, 452]], 1, 10), holds = look || during(c, 4, 8);
  I.piece('uncle');
  // someone who has climbed onto the back of the sofa
  const w0 = q => Math.sin(q * 2.4);
  person(I, { name: 'kidC', x: 596, y: 742, h: next ? 122 : 108, headK: 1.3, sit: true, hair: 'curly', top: 'fig', topTex: 'dots', f: -1, mouth: giggle ? 'laugh' : frozen ? 'o' : 'grin', far: null, near: frozen ? [10, 4, 19, 2] : [9, 9, 16, 15 + w0(kt) * 2], brow: frozen ? 1 : 0 });
  I.piece('unclebody');
  I.tube([640, 782, 676, 764, 706, 757], 21, 'ink'); I.tube([640, 774, 678, 750, 712, 744], 20, 'ink');
  I.blob([704, 768, 703, 748, 709, 726, 720, 726, 722, 744, 719, 768], { fill: 'fig', tex: 'stripe' }); I.blob([711, 754, 710, 734, 717, 712, 729, 713, 730, 734, 726, 756], { fill: 'fig' }); I.oval(722, 720, 4, 4, { fill: 'fig', w: 1.4 });
  I.blob([524, 792, 518, 772, 538, 752, 568, 730 - br, 600, 718 - br, 630, 732 - br, 650, 760, 652, 788, 600, 796], { fill: 'fig', tex: 'check' });
  hand(I, 535, 834, 1.6, 9, -1); I.tube([536, 768, 540, 800, 535, 832], 14, 'fig'); I.line(528, 829, 542, 830, { w: 1.6 });
  const hx = 508, hy = 750 - lift * 9;
  head(I, hx, hy, 27, { rot: -.86 + lift * .16, hair: 'bald', tash: true, eyes: eye ? 'peek' : 'shut', mouth: smile ? 'grin' : 'snore', nose: 1.12, hat: next ? hatSaved || undefined : 'stripe' });
  if (next) { // a new person, same nap
    I.piece('baby'); const by = 712 - br;
    I.blob([590, by + 8, 598, by - 10, 622, by - 12, 640, by, 638, by + 12, 612, by + 14], { fill: 'fig', tex: 'stripe' }); I.oval(642, by + 9, 5, 4, { fill: 'fig' });
    head(I, 586, by - 7, 14, { rot: -.5, f: -1, hair: 'baby', eyes: look && s > S2.smile ? 'open' : 'shut', mouth: look && s > S2.smile ? 'laugh' : 'flat', nose: .75 });
    I.tube([600, by, 588, by + 10], 6, 'fig');
  }
  I.piece('hung'); bauble(I, 556, 760); bauble(I, 584 + (next ? -34 : 0), next ? 772 : 748 - br, 6, 'fig'); bauble(I, 626, 762 - br * .5, 7); bauble(I, 728, 772, 6, 'fig'); if (!next) bauble(I, 612, 742 - br, 6); [[540, 776, 6], [598, 778, 5], [644, 778, 6], [570, 750 - br, 5], [526, 786, 5]].slice(0, more).forEach(([x, y, r], i) => bauble(I, x, y, r, i % 2 ? 'fig' : 'ink'));
  I.curve([540, 748, 566, 764, 600, 756, 634, 768, 654, 760], { w: 1.6 });
  if (!look) for (let i = 0; i < 3; i++) { const u = (t * .35 + i / 3) % 1, k = 5 + u * 9, x = 496 - u * 34 + Math.sin(u * 7) * 5, y = 706 - u * 62; I.piece('z' + i); I.poly([x, y, x + k, y, x, y + k, x + k, y + k], { w: 2.4 }); }
  // the decorating committee
  const reach = Math.sin(kt * 2.6) * 5;
  person(I, { name: 'kidA', x: A.x, y: 857, f: A.f, step: A.step, h: next ? 122 : 104, headK: 1.3, hair: 'pony', top: 'ink', bot: 'fig', skirt: true, far: null, near: A.step || A.x < 440 ? [9, 8, 18, 2] : [14, 1 + reach * .2, 29, -5 + reach * .5], mouth: giggle ? 'laugh' : frozen ? 'o' : 'smile', brow: frozen ? 1 : 0, lean: 3 });
  const s1 = next ? 1.17 : 1; I.piece('held'); if (holds) bauble(I, A.x + A.f * (A.step || A.x < 440 ? 19 : 28) * s1, 857 - 104 * s1 * .56 + 14 + reach * .5, 6.5);
  person(I, { name: 'kidB', x: 676, y: 861 - (look ? 0 : Math.abs(Math.sin(t * 6)) * (during(c, 8, 10.5) ? 9 : 0)), h: next ? 104 : 88, f: -1, headK: 1.36, hair: 'spiky', top: 'fig', topTex: 'stripe', bot: 'ink', far: [9, 3, 21, -3 + reach * .4], near: [11, 10, 22, 6 - reach * .4], mouth: giggle ? 'laugh' : frozen ? 'o' : 'grin', brow: frozen ? 1 : 0, look: frozen ? 1 : 0 });
  if (next) person(I, { name: 'kidD', x: 414, y: 857, h: 74, headK: 1.45, hair: 'bob', top: 'fig', bot: 'ink', near: [9, -4, 17, -12 + reach], far: null, mouth: 'grin' });
}

// Next year nobody sits in the armchair. Everyone's hats do.
function hats(I) {
  I.piece('hats');
  const hat = (x, y, s, tex) => I.poly([x - 13 * s, y, x - 15 * s, y - 13 * s, x - 8 * s, y - 8 * s, x - 4 * s, y - 17 * s, x + 2 * s, y - 9 * s, x + 8 * s, y - 17 * s, x + 10 * s, y - 8 * s, x + 16 * s, y - 12 * s, x + 13 * s, y], { close: true, fill: 'fig', tex, w: 1.8 });
  hat(768, 791, 1.1); hat(771, 779, 1, 'stripe'); hat(766, 768, .95); hat(770, 757, .95, 'dots'); hat(768, 747, .85); hat(745, 776, .8, 'check');
}

// Every room is a loop of a few seconds with a beginning, a surprise and a way back.
const A = {
  // One is filming. Grandad is definitely not asleep.
  living(I, era, next, t, w, st) {
    const c = t % 13, duck = seg(c, [[0, 0], [8.6, 0], [9.1, 26], [10.6, 26], [11.2, 0]]);
    person(I, { name: 'laugh2', x: 676, y: 846, h: 178 - duck, f: -1, hair: 'short', top: 'fig', topTex: 'stripe', beard: 'ink', near: [11, -3, 21, -13], far: null, mouth: 'laugh', lean: 3 + w(4) * 2 }); I.piece('phone'); I.poly([626, 706 + duck, 638, 703 + duck, 643, 723 + duck, 631, 726 + duck], { close: true, fill: 'ink', w: 1.5 }); I.dot(632, 709 + duck, 1.4, 'fig');
    if (!next) { const g = t % 15, nap = during(g, 4, 9.2), jolt = during(g, 9.2, 11); person(I, { name: 'grandad', x: 780, y: 857 - (jolt ? 3 : 0), h: 158, f: -1, sit: true, hair: 'bald', glasses: true, beard: 'fig', top: 'ink', bot: 'fig', near: jolt ? [8, 6, 18, -6] : [6, 14, 16, 16], far: [8, 13, 17, 14], mouth: jolt ? 'o' : nap ? 'snore' : 'smile', brow: jolt ? 1 : 0, eyes: nap ? 'shut' : 'open', rot: seg(g, [[3, 0], [8, .42], [9.2, .42], [9.35, -.12], [11, 0]]), hat: true }); }
    clockFace(I, 742, 634, 21, next ? 9.72 : 9.55);
    if (next) hats(I);
    if (next) cat(I, 372, 718, 1.15, { tail: w(2), look: .4 }); else cat(I, 380, 722, .72, { tail: w(3), look: .6 });
    uncle(I, era, t, st.look ?? -1, st.hatSaved);
  },
  // Smoke is excellent cover for a biscuit thief.
  kitchen(I, era, next, t, w) {
    const L = 17, c = t % L, smoke = seg(c, [[0, .25], [3.5, 1], [9, 1], [12, .2], [L, .25]]), panic = during(c, 3, 11.5);
    const J = trip(c, [[0, 1060], [4.6, 1060], [7, 846], [9.6, 846], [11.2, 1060]], -1, 13), jump = during(c, 7.1, 9.4), got = c > 9.2, jh = next ? 0 : jump ? Math.abs(w(6)) * 12 : 0;
    person(I, { name: 'jar', x: J.x, y: 857 - jh, h: next ? 150 : 112, headK: next ? 1.12 : 1.3, f: J.f, step: J.step, hair: 'curly', top: 'fig', bot: 'ink', near: jump ? (next ? [2, -16, 2, -36] : [3, -14, 2, -28]) : got ? [8, 6, 13, -6] : J.go ? [8, 6, 15, 0] : [-3, 15, 2, 28], far: J.go ? [10, 6, 18, 2] : null, mouth: got ? 'grin' : jump ? 'o' : 'flat', eyes: got && !J.go ? 'happy' : 'open', look: J.go ? 0 : -1 }); if (got) { I.piece('stolen'); I.oval(J.x + J.f * 16, 784, 7, 7, { fill: 'fig' }); I.dot(J.x + J.f * 14, 782, 1.3); I.dot(J.x + J.f * 18, 786, 1.3); }
    for (let i = 0; i < 7; i++) { const u = (t * .3 + i / 7) % 1, r = (7 + u * 17) * smoke; if (r < 2.5) continue; I.piece('smoke' + i); I.oval(934 + Math.sin(u * 6 + i) * 16, 734 - u * 128, r, r * .85, { fill: i % 3 ? 'fig' : 'ink' }); }
    const back = panic ? 14 : 0; person(I, { name: 'cook', x: 984 + back, y: 857, f: -1, hair: 'short', top: 'fig', topTex: 'hatch', beard: 'ink', near: panic ? [9, 8, 20, 2 + w(12) * 3] : [9, 8, 19, 6 + w(5) * 2], far: [9, 6, 20, 4 + w(8)], mouth: panic ? 'o' : 'grin', brow: panic ? 1 : 0 }); I.piece('pan'); I.blob([914, 750, 910, 732, 950, 732, 948, 750], { fill: 'ink' }); I.line(948, 738, 966 + back, 732, { w: 6 });
    if (!panic) { const u = (t * .8) % 1; I.piece('pancake'); I.oval(930, 730 - Math.sin(u * Math.PI) * 44, 14, 3 + Math.abs(w(9)) * 3, { fill: 'fig' }); }
    const g = trip(c, [[0, 862], [3.4, 862], [4.2, 884], [11.6, 884], [13, 862]], 1), flap = during(c, 4, 11.6), q = flap ? w(13) : 0; person(I, { name: 'granny', x: g.x, y: 857, step: g.step, h: 144, hair: 'granny', glasses: true, top: 'ink', skirt: true, near: flap ? [9, -10, 14, -27 + q * 4] : [8, 12, 14, 8], far: flap ? [9, -12, 12, -29 - q * 4] : [8, 12, 16, 10], mouth: flap ? 'laugh' : 'smile' }); I.piece('towel'); const tw = q * 16; if (flap) I.blob([904, 716 + q * 5, 922, 692 + tw, 936, 672 + tw, 946, 686 + tw, 926, 716 + tw * .5], { tex: 'stripe' }); else I.blob([g.x + 14, 776, g.x + 30, 776, g.x + 29, 806 + w(1.5) * 2, g.x + 16, 804], { tex: 'stripe' });
    if (next) person(I, { name: 'jar2', x: 1014, y: 857 - Math.abs(w(5)) * 5, h: 78, f: -1, headK: 1.45, hair: 'bun', top: 'fig', topTex: 'dots', near: [4, -10, 3, -22], far: [6, -10, 8, -20], mouth: 'o' });
    // the card game that got serious
    const k = t % 9, slam = during(k, 2.6, 3.1), lost = during(k, 3, 6), hop = lost ? Math.abs(w(9)) * 6 : 0;
    person(I, { name: 'cards1', x: 634, y: 857 - hop, h: 164, sit: true, hair: 'pony', top: 'fig', topTex: 'stripe', bot: 'ink', near: slam ? [12, 10, 26, 8] : lost ? [-6, -10, -9, -28] : [9, 6, 18, -4 + w(4) * 2], far: lost ? [8, -10, 12, -28] : [10, 5, 20, -5], mouth: lost ? 'laugh' : 'grin', eyes: lost ? 'happy' : 'open', brow: 1 }); I.piece('hand1'); if (!lost) for (const a of [-3, 2, 7]) I.poly([672 + a, 770, 676 + a, 756, 684 + a, 758, 680 + a, 772], { close: true, fill: 'fig', w: 1.3 });
    person(I, { name: 'cards2', x: 806, y: 857, f: -1, h: 164, sit: true, side: true, hair: 'short', top: 'ink', bot: 'fig', near: lost ? [2, -12, -4, -26] : [10, -2, 21, -14 + w(6) * 2], far: null, mouth: lost ? 'o' : 'flat', brow: 1, rot: lost ? -.25 : 0 }); if (lost) for (let i = 0; i < 4; i++) { const u = (k - 3) / 3, x = 776 - i * 13 - u * 20, y = 742 - Math.sin(u * 3.14) * (50 + i * 14) + u * 26; I.piece('fly' + i); I.poly([x, y, x + 9, y - 4 + i * 2, x + 13, y + 9, x + 4, y + 13], { close: true, fill: 'fig', w: 1.4 }); }
    const b = t % 7, bite = during(b, 4, 6); person(I, { name: 'cookie', x: 1168, y: 857, h: 172, f: -1, hair: 'flop', glasses: true, beard: 'fig', top: 'ink', near: bite ? [10, 0, 9, -16] : [13, 6, 25, -1 + w(3) * 2], far: null, mouth: bite ? 'o' : 'grin', look: -w(1.4), hat: 'stripe' }); I.piece('biscuit'); const [bx, by] = bite ? [1146, 716] : [1115, 746 + w(3) * 3]; I.oval(bx, by, 8, 8, { fill: 'fig' }); for (const [a, d] of [[-3, -2], [2, 3], [-1, 3]]) I.dot(bx + a, by + d, 1.3);
  },
  // A goodbye that keeps starting again, and the boy who believed it was over.
  hall(I, era, next, t, w) {
    const L = 19, c = t % L, H = trip(c, [[0, 1162], [4, 1162], [5.6, 1118], [7.4, 1118], [8.6, 1162], [13, 1162], [14.4, 1126], [16, 1126], [17.2, 1162]], 1), apart = H.x < 1156, hope = during(c, 4.4, 8) || during(c, 13.4, 16.6);
    person(I, { name: 'waiting', x: 1054 + (hope ? 4 : 0), y: 857, h: (next ? 124 : 108) * (hope ? 1.02 : .985), headK: 1.3, hair: 'spiky', top: 'fig', topTex: 'stripe', near: hope ? [8, 0, 14, -12] : [-2, 13, 6, 22], mouth: hope ? 'laugh' : 'flat', brow: hope ? 1 : -1, eyes: hope ? 'open' : c % 3 > 1.6 ? 'shut' : 'open', look: hope ? 1 : 0, rot: hope ? -.1 : .2, step: hope ? w(9) * 3 : 0 });
    person(I, { name: 'hug1', x: H.x, y: 857, f: apart ? H.f : 1, step: H.step, hair: 'curly', top: 'ink', bot: 'fig', near: apart ? (H.go ? [-3, 15, 2, 28] : [8, -5, 14 + w(8) * 4, -21]) : [13, 6, 24, 2], far: apart ? [4, 15, 6, 28] : [12, 0, 24, -4], mouth: 'smile', eyes: apart ? 'open' : 'shut', lean: apart ? 0 : 6 + w(2) });
    person(I, { name: 'hug2', x: 1202, y: 857, h: 160, f: -1, hair: 'granny', top: 'fig', topTex: 'check', skirt: true, near: apart ? (H.f > 0 || H.go ? [12, 0, 25, -6] : [8, -6, 13 + w(8, 1) * 4, -22]) : [12, 6, 24, 4], far: apart ? [11, 0, 23, -8] : null, mouth: apart ? 'laugh' : 'smile', eyes: apart ? 'open' : 'shut', lean: apart ? 2 : 6 - w(2) });
    // spies on the stairs
    for (const [n, x, y, h, hair, tex] of [['spy1', 984, 795, 104, 'flop', 'dots'], ['spy2', 925, 747, 98, 'curly', 'stripe'], ...(next ? [['spy3', 866, 699, 76, 'baby', undefined]] : [])]) { const b = w(1.6, x), clap = w(11, x) * 2; person(I, { name: n, x, y, h: h * (next && h > 90 ? 1.08 : 1), headK: h < 90 ? 1.45 : 1.3, sit: true, hair, top: tex ? 'fig' : 'ink', topTex: tex, bot: tex ? 'ink' : 'fig', near: apart ? [8, 0, 15 + clap, -6] : [7, 9, 15, 12], far: apart ? [10, 0, 18 - clap, -7] : [9, 8, 17, 11], mouth: apart ? 'laugh' : 'grin', eyes: apart ? 'happy' : 'open', look: 1, lean: apart ? 0 : 4 + b * 2 }); }
    // a coat that is winning, until it isn't
    const k = t % 12, on = during(k, 7.5, 10); person(I, { name: 'coat', x: 1392, y: 857 - (on ? Math.abs(w(7)) * 6 : 0), h: 166, f: -1, hair: 'bob', top: 'ink', bot: 'fig', near: on ? [-9, -10, -14, -28] : [-10, -8 + w(5) * 4, -24, -16 + w(5) * 7], far: on ? [9, -10, 14, -28] : [10, -6, 22, -14 - w(5) * 6], mouth: on ? 'laugh' : 'o', eyes: on ? 'happy' : 'open', brow: 1, rot: on ? 0 : w(5) * .12 }); I.piece('sleeve'); if (!on) I.blob([1352, 742 - w(5) * 9, 1372, 724, 1398, 744, 1430, 716 + w(5) * 10, 1446, 730 + w(5) * 10, 1424, 796, 1390, 806, 1364, 790], { tex: 'check' });
  },
  // They stop when someone comes in. They start when someone leaves.
  bed(I, era, next, t, w) {
    const L = 15, c = t % L, P = trip(c, [[0, 330], [1.6, 412], [5.6, 412], [7.6, 330]], 1), good = during(c, .8, 7.4), tell = during(c, 1.6, 5.6);
    if (good) {
      person(I, { name: 'jump1', x: 500, y: 540, h: next ? 122 : 108, headK: 1.28, sit: true, hair: 'bob', top: 'ink', bot: 'fig', near: [5, 13, 12, 17], far: null, eyes: c % 2 > 1.6 ? 'open' : 'shut', mouth: 'smile', f: -1 });
      person(I, { name: 'jump2', x: 556, y: 540, h: next ? 116 : 98, f: -1, headK: 1.3, sit: true, hair: 'curly', top: 'fig', topTex: 'stripe', near: [5, 13, 12, 17], far: null, eyes: c % 3 > 2.2 ? 'peek' : 'shut', mouth: 'smile' });
    } else {
      const j1 = Math.abs(w(4.6)) * 30, j2 = Math.abs(w(4.6, 1.7)) * 28;
      person(I, { name: 'jump1', x: 496, y: 512 - j1, h: next ? 122 : 108, headK: 1.28, hair: 'bob', top: 'ink', bot: 'fig', near: [-10, -8, -18, -22], far: [10, -10, 18, -24], step: 5, mouth: 'laugh', eyes: 'happy' });
      person(I, { name: 'jump2', x: 566, y: 514 - j2, h: next ? 116 : 98, f: -1, headK: 1.3, hair: 'curly', top: 'fig', topTex: 'stripe', near: [-10, -6, -20, -18], far: [10, -8, 20, -20], step: 6, mouth: 'laugh' });
    }
    person(I, { name: 'tired', x: P.x, y: 562, h: 148, f: P.f, step: P.step, hair: 'short', top: 'fig', bot: 'ink', glasses: true, near: tell ? [9, -4, 17 + w(9) * 2, -17] : [3, 13, 11, 4], far: null, mouth: tell ? 'o' : c > 8 ? 'smile' : 'flat', eyes: c > 8 ? 'shut' : 'open', brow: tell ? 1 : 0 });
    // the suitcase will close. Then it won't.
    const k = t % 10, won = during(k, 5, 6.4), burst = during(k, 6.4, 7.8), p = k < 5 ? Math.abs(w(5)) * 9 : 0, up = burst ? Math.sin((k - 6.4) / 1.4 * Math.PI) * 40 : 0;
    person(I, { name: 'sitter', x: 662, y: 556 + p - 6 - up, h: 152, sit: true, hair: 'long', top: 'fig', topTex: 'dots', bot: 'ink', near: won ? [-8, -10, -12, -28] : burst ? [-10, -4, -20, -14] : [-6, 14, -9, 27], far: won ? [9, -10, 13, -28] : burst ? [11, -4, 22, -14] : [10, 12, 13, 24], mouth: won ? 'laugh' : burst ? 'o' : 'flat', eyes: won ? 'happy' : burst ? 'open' : 'shut', brow: 1 });
    if (burst) for (let i = 0; i < 6; i++) { const u = (k - 6.4) / 1.4, a = -2.6 + i * .42, x = 666 + Math.cos(a) * u * 74, y = 520 + Math.sin(a) * u * 96 + u * u * 74; I.piece('sock' + i); I.blob([x - 4, y - 11, x + 4, y - 11, x + 4, y, x + 12, y + 4, x + 10, y + 9, x - 4, y + 7], { tex: i % 2 ? 'stripe' : 'dots', w: 1.5 }); }
    person(I, { name: 'folder', x: 262, y: 561, h: 160, hair: 'bun', top: 'ink', bot: 'fig', near: [10, 10, 20, 2 + w(2) * 4], far: [11, 9, 22, 1 + w(2) * 4], mouth: burst ? 'o' : 'smile', eyes: burst ? 'open' : 'shut' }); I.piece('jumper'); const f = w(2) * 5; I.blob([284, 478 + f, 318, 474 + f, 322, 512 - f, 304, 516, 286, 514 - f], { tex: 'stripe' });
  },
  // One bathroom. One boy who doesn't believe in queues.
  bath(I, era, next, t, w) {
    const L = 17, c = t % L, B = trip(c, [[0, 792], [7, 792], [8.1, 706], [13.6, 706], [15, 792]], -1, 15), cut = during(c, 7.4, 14), E = trip(c, [[0, 682], [7.3, 682], [8, 638], [14, 638], [15.4, 682]], 1);
    person(I, { name: 'teeth', x: E.x, y: 562, h: 150, step: E.step, hair: 'long', top: 'fig', topTex: 'dots', near: cut ? [9, 6, 19, -4 + w(7) * 3] : [10, 6, 20 + w(12) * 2, -8], far: null, mouth: 'o', eyes: cut ? 'open' : 'shut', brow: cut ? 1 : 0 });
    person(I, { name: 'queue', x: B.x, y: 562, h: next ? 126 : 110, f: -1, headK: 1.25, hair: 'spiky', top: 'fig', topTex: 'stripe', near: cut && !B.go ? [9, 4, 16 + w(22) * 4, -9] : [4, 12, 8, 8], far: [5, 12, 9, 9], step: B.go ? B.step : c < 7 ? w(9) * 2 : 0, mouth: cut ? 'grin' : c > 14 ? 'laugh' : 'flat', eyes: c > 14 ? 'happy' : 'open', brow: 1 });
    // the rest of the queue
    person(I, { name: 'q2', x: 588, y: 562 - (cut ? Math.abs(w(8)) * 4 : 0), h: 164, hair: 'curly', glasses: true, top: 'ink', bot: 'fig', near: cut ? [9, 0, 20, -10 + w(8) * 3] : [8, 12, 4, 5], far: [8, 12, 14, 6], step: cut ? 0 : w(8) * 2, mouth: cut ? 'o' : 'flat', brow: 1 });
    person(I, { name: 'q3', x: 530, y: 562, h: 108, headK: 1.3, hair: 'bun', top: 'fig', topTex: 'stripe', skirt: true, near: [3, 13, 7, 20], far: [5, 13, 9, 20], step: w(cut ? 16 : 11) * 3, mouth: 'o', brow: 1 });
    const pg = t % 6 > 5.2; person(I, { name: 'q4', x: 464, y: 562, h: 170, side: true, hair: 'short', top: 'fig', topTex: 'check', near: [6, 12, 14, pg ? -4 : 2], far: null, mouth: cut ? 'smile' : 'flat', look: cut ? 1 : 0 }); I.piece('paperq'); I.poly([472, 462, pg ? 488 : 500, 456, pg ? 492 : 504, 484, 476, 490], { close: true, fill: 'fig', w: 1.5 }); if (!pg) for (const y of [466, 472, 478]) I.line(478, y, 497, y - 4, { w: 1.1 });
    person(I, { name: 'laundry', x: 1046, y: 562, h: 158, f: -1, hair: 'granny', glasses: true, top: 'ink', skirt: true, near: [12, -4, 23, -20 + w(2) * 4], far: [12, -6, 25, -24 + w(2) * 4], mouth: 'smile', lean: w(2) * 2 });
  },
  // The story gets to the scary part.
  kids(I, era, next, t, w) {
    const L = 14, c = t % L, boo = during(c, 8, 9.6), after = during(c, 9.6, 12.5), near = seg(c, [[0, 0], [7.8, 1], [8, 0]]), hide = seg(c, [[7.9, 0], [8.1, 1], [9.6, 1], [10.2, 0]]);
    I.piece('torch'); if (hide < .5) I.poly([1157, 526, 1132 + w(2) * 4, 486, 1182 + w(2) * 4, 486], { close: true, fill: 'paper', stroke: false });
    const m = after ? 'laugh' : boo ? 'o' : near > .5 ? 'flat' : 'o', e = after ? 'happy' : 'open', q = after ? Math.abs(w(9)) * 3 : 0, eek = [9, -5, 8, -17], sq = 1 - hide * .1; // both flinch at the boo
    person(I, { name: 'fort1', x: 1128 - hide * 3, y: 564 - q, h: (next ? 100 : 90) * sq, headK: 1.32, sit: true, hair: 'bob', top: 'fig', topTex: 'stripe', near: boo ? eek : [9, 6, 20, 1], far: boo ? [11, -5, 14, -17] : null, mouth: m, eyes: e, brow: near > .4 ? 1 : 0, lean: near * 4 });
    person(I, { name: 'fort2', x: 1186 + hide * 3, y: 564 - q, f: -1, h: (next ? 96 : 86) * sq, headK: 1.32, sit: true, hair: 'short', top: 'ink', bot: 'fig', near: boo ? eek : [6, 10, 13, 14], far: boo ? [11, -5, 14, -17] : null, mouth: after ? 'laugh' : boo ? 'o' : 'grin', eyes: e, lean: near * 4 });
    if (hide < .5) { I.piece('torch2'); I.poly([1153, 540, 1161, 540, 1163, 528, 1151, 528], { close: true, fill: 'ink' }); }
    if (next) person(I, { name: 'fort3', x: 1216, y: 570, f: -1, h: 62, headK: 1.5, sit: true, hair: 'baby', top: 'fig', topTex: 'dots', near: [8, 4, 16, -3 + w(6) * 3], far: null, mouth: 'laugh' });
    const jolt = seg(c, [[8, 0], [8.25, 1], [9.4, 0]]); person(I, { name: 'bunk', x: 940, y: 447 - jolt * 8, h: next ? 118 : 100, sit: true, headK: 1.3, hair: 'pony', top: 'fig', topTex: 'stripe', near: jolt > .2 ? [8, -6, 13, -20] : [9, 9, 17, 3], far: jolt > .2 ? [10, -4, 19, -14] : [10, 9, 18, 4], mouth: jolt > .2 ? 'o' : 'smile', eyes: during(c, 3, 8) ? 'shut' : 'open', rot: seg(c, [[2, 0], [7, .35], [8, .35], [8.1, 0]]) }); I.piece('book'); const by = -jolt * 34; I.poly([962, 412 + by, 972, 396 + by, 984, 404 + by, 976, 420 + by], { close: true, fill: 'ink' });
    const gallop = .05 + .09 * seg(c, [[1, 0], [7.5, 1], [9, .3], [L, 0]]); I.ctx.save(); I.ctx.translate(1340, 560); I.ctx.rotate(w(3) * gallop); I.ctx.translate(-1340, -560);
    person(I, { name: 'rider', x: 1328, y: 534, h: next ? 112 : 98, headK: 1.3, sit: true, hair: 'flop', top: 'fig', topTex: 'stripe', bot: 'ink', near: [8, 6, 17, 2], far: [9, -8, 14, -22], mouth: 'laugh', eyes: 'happy', hat: true }); I.ctx.restore();
    person(I, { name: 'teller', x: 832 + near * 26, y: 561 - (boo ? 7 : 0), h: 166 * (1 - near * .06), hair: 'long', glasses: true, top: 'fig', topTex: 'check', near: boo ? [-10, -10, -17 + w(20) * 2, -28] : [10, 2 - near * 4, 20, -8 - near * 4 + w(2) * 3], far: boo ? [11, -10, 18 + w(20) * 2, -28] : [12, 2, 23, -8 + w(2, 1) * 3], mouth: boo ? 'laugh' : after ? 'grin' : 'o', brow: .8, lean: near * 7 });
  },
};
// ---------- next door ----------
const X = u => 2000 + u, Y = 857, bang = (I, x, y, u) => { if (u < 0 || u > 1) return; for (let i = 0; i < 11; i++) { const a = i * .571 + .2, r = 12 + u * 34; I.piece('bang' + i); I.line(x + Math.cos(a) * r, y + Math.sin(a) * r * .8, x + Math.cos(a) * (r + 13 * (1 - u)), y + Math.sin(a) * (r + 13 * (1 - u)) * .8, { w: 2.6 }); } };
const cracker = (I, x, y, L, a = 0) => { const c = I.ctx; c.save(); c.translate(x, y); c.rotate(a); I.piece('cracker'); for (const f of [-1, 1]) I.poly([f * L * .26, -3, f * L * .5, -9, f * L * .46, 0, f * L * .5, 9, f * L * .26, 3], { close: true, fill: 'fig', w: 1.6 }); I.blob([-L * .27, -7, L * .27, -7, L * .27, 7, -L * .27, 7], { fill: 'fig', tex: 'stripe', w: 1.8 }); c.restore(); };
const diner = (I, o) => person(I, { name: 'alone', x: X(-94), y: Y, h: 166, sit: true, hair: 'short', glasses: true, top: 'fig', topTex: 'check', bot: 'ink', near: [9, 9, 19, 1], far: [10, 8, 23, 2], mouth: 'flat', ...o });
const gazer = (I, o) => person(I, { name: 'gazer', x: 3104, y: Y, f: -1, h: 114, headK: 1.3, hair: 'flop', top: 'ink', bot: 'fig', near: [9, 2, 19, -4], far: [11, 4, 21, -1], eyes: 'peek', mouth: 'smile', lean: 4, ...o });
// One cracker takes two people. You can cheat, but it isn't the same.
A.left = (I, era, next, t, w) => {
  const both = next && town.left, c = t % 16, busy = n => cast.react?.name === n;
  if (!both) {
    const offer = during(c, 3.4, 6.6), pull = during(c, 6.6, 9), b = (c - 9) / .55, hat = c > 9.7, joy = during(c, 9, 12.2), shake = pull ? w(34) * 1.6 : 0;
    diner(I, { near: joy ? [-8, -10, -11 + w(9) * 3, -26] : pull ? [8, 5, 13 - shake, 2] : offer ? [10, 3, 25, -5] : c > 13 ? [6, 10, 12, -7] : [9, 8, 18 - Math.abs(w(3)) * 4, 2 - Math.abs(w(3)) * 9], far: joy ? [10, -9, 15 - w(9) * 3, -25] : pull ? [12, 5, 27 + shake, 1] : [10, 8, 22, 4], mouth: joy ? 'laugh' : pull ? 'flat' : offer ? 'smile' : c > 12.2 ? 'flat' : 'smile', eyes: pull ? 'shut' : joy ? 'happy' : 'open', brow: pull ? -1 : offer ? 1 : 0, rot: c > 13 ? .16 : 0, hat: hat || c < 2.4 ? 'stripe' : undefined });
    if (offer && !busy('alone')) cracker(I, X(-40), 744 + w(2) * 1.5, 52, -.06); if (pull && !busy('alone')) cracker(I, X(-66) + shake, 752, 48); bang(I, X(-62), 748, b); if (b > 0 && hat === false) paperHat(I, X(-90), 660 - Math.sin(Math.min(1, b) * 3.14) * 30, false, b * 3);
  } else {
    const pull = during(c, 2, 5.4), b = (c - 5.4) / .55, hats = c > 5.8, joy = during(c, 5.4, 9), clink = during(c, 10, 13.6), tug = pull ? w(5) * 5 : 0, up = Math.abs(w(8)) * (joy ? 5 : 0), arm = joy ? [-8, -10, -12 + w(9) * 3, -27] : pull ? [11, 3, 27 + tug * .4, -4] : clink ? [10, 0, 24, -14 + w(3) * 2] : [9, 8, 18, 2 + w(3) * 4];
    diner(I, { y: Y - up, near: arm, far: joy ? [10, -9, 15, -26] : [10, 8, 21, 4], mouth: joy ? 'laugh' : 'grin', eyes: joy ? 'happy' : 'open', hat: hats ? 'stripe' : undefined, lean: tug });
    person(I, { name: 'guest', x: X(94), y: Y - up, f: -1, h: 162, sit: true, hair: 'curly', top: 'ink', bot: 'fig', near: joy ? arm : pull ? [11, 3, 27 - tug * .4, -4] : arm, far: joy ? [10, -9, 15, -26] : [10, 8, 21, 4], mouth: joy ? 'laugh' : 'smile', eyes: joy ? 'happy' : c > 13.6 ? 'shut' : 'open', hat: hats ? 'dots' : undefined, lean: -tug });
    if (pull && !busy('alone') && !busy('guest')) cracker(I, X(tug * .8), 746, 92); bang(I, X(0), 744, b); if (clink) for (const f of [-1, 1]) { I.piece('glass' + f); I.poly([X(f * 40), 734, X(f * 27), 734, X(f * 30), 746, X(f * 37), 746], { close: true, fill: 'fig', w: 1.6 }); I.line(X(f * 33.5), 746, X(f * 33.5), 756, { w: 1.6 }); }
  }
};
// The kid with the telescope. It points at your house.
A.right = (I, era, next, t, w) => {
  const L = 18, c = t % L, pal = next && town.right;
  if (pal) {
    const G = trip(c, [[0, 3104], [4.5, 3104], [5.4, 3176], [10, 3176], [10.9, 3104], [L, 3104]], -1, 12), F = trip(c, [[0, 3172], [4.5, 3172], [5.4, 3108], [10, 3108], [10.9, 3172], [L, 3172]], -1, 12), saw = during(c, 13, 17), j = saw ? Math.abs(w(7)) * 12 : 0, look = [9, 2, 19, -4], cheer = [-9, -10, -14 + w(9) * 3, -27], point = [10, -2, 25, -10 + w(6) * 2], tugs = [9, 4, 19 + w(6) * 3, -2];
    person(I, { name: 'friend', x: F.x, y: Y - j, f: F.f, step: F.step, h: 108, headK: 1.32, hair: 'spiky', top: 'fig', topTex: 'stripe', bot: 'ink', near: saw ? cheer : during(c, 5.4, 10) ? look : tugs, far: saw ? [10, -10, 16, -27] : null, mouth: saw ? 'laugh' : during(c, 5.4, 10) ? 'o' : 'grin', eyes: saw ? 'happy' : during(c, 5.4, 10) ? 'peek' : 'open' });
    gazer(I, { x: G.x, y: Y - (saw ? Math.abs(w(7, 1)) * 12 : 0), f: G.f, step: G.step, h: 126, near: saw ? point : c < 4.5 || c > 10.9 ? look : tugs, far: saw ? null : [11, 4, 20, 0], mouth: saw ? 'laugh' : 'grin', eyes: saw ? 'happy' : c < 4.5 || c > 10.9 ? 'peek' : 'open' }); return;
  }
  const P = trip(c, [[0, 3420], [2, 3420], [6, 3186], [11.4, 3186], [15, 3420]], -1, 6), hi = during(c, 6.4, 7.8), got = during(c, 7.8, 13.5), spill = hi ? w(18) * 4 : 0;
  gazer(I, { h: next ? 128 : 114, y: Y - (hi ? Math.abs(Math.sin((c - 6.4) * 4.4)) * 20 : 0), f: got || hi ? 1 : -1, near: hi ? [-9, -10, -15, -26] : got ? [8, 5, 15, c > 9.5 ? -7 : 3] : [9, 2, 19, -4], far: hi ? [10, -10, 16, -27] : got ? [10, 5, 17, 2] : [11, 4, 21, -1], mouth: hi ? 'o' : got ? 'grin' : 'smile', eyes: hi ? 'open' : got ? (c > 9.5 ? 'happy' : 'open') : 'peek', brow: hi ? 1 : 0, lean: got || hi ? 0 : 4 });
  if (P.x < 3400) person(I, { name: 'cocoa', x: P.x, y: Y, f: P.go && c > 11 ? 1 : -1, step: P.step, h: 164, hair: 'bun', top: 'fig', topTex: 'dots', bot: 'ink', near: c > 7.8 ? [3, 13, 11, 18] : [9, 6, 20, 2 + spill * .3], far: c > 7.8 ? null : [10, 7, 22, 4], mouth: hi ? 'o' : c > 7.8 ? 'smile' : 'flat', eyes: 'open', brow: c < 6.4 ? 1 : 0 });
  const mx = c < 7.8 ? P.x - 36 : got ? 3126 : 0, my = c < 7.8 ? 770 + spill : c > 9.5 ? 766 : 778; if (mx && mx < 3380 && !cast.react) { I.piece('mug'); I.poly([mx - 7, my - 8, mx + 7, my - 8, mx + 6, my + 8, mx - 6, my + 8], { close: true, fill: 'fig', w: 1.8 }); for (const q of [-3, 3]) I.curve([mx + q, my - 12, mx + q + w(4, q) * 2, my - 19, mx + q, my - 26], { w: 1.3 }); }
};
const AWAKE = { left: (I, t) => diner(I, { near: [7, 10, 13, -5], far: [10, 9, 22, 5], rot: .14 + Math.sin(t * .8) * .02, eyes: t % 5 > 4.7 ? 'shut' : 'open', mouth: 'flat' }), right: (I, t) => gazer(I, { rot: Math.sin(t * .7) * .03 }) };
// Nobody is here tonight. Except the cat, who got here before you.
function tonight(I, k, t, st) { AWAKE[k]?.(I, t); const [x, y, s, loaf] = ROOMS[k].cat; { const h = st.hop ?? 0, up = Math.sin(h * Math.PI); cat(I, x + (st.look ?? 0) * up * 12, y - up * 40, s * (h ? 1 : 1 + Math.sin(t * 1.7) * .012), { loaf: !!loaf && !h && t % 17 < 12, look: st.look ?? 0, tail: Math.sin(t * (h ? 9 : 1.4)) }); } if (k === 'living') clockFace(I, 742, 634, 21, st.hours ?? 1.2); }
// The dog has the turkey leg. He goes through every room, one after another, and so does everyone chasing him.
const ROUND = ['kitchen', 'hall', 'living', 'bed', 'bath', 'kids'], LAP = 36, PACE = 205;
export const romp = (k, t) => { if (!ROUND.includes(k)) return null; const u = ((t - ROUND.indexOf(k) * 6) % LAP + LAP) % LAP; return u < 6 ? ROOMS[k].cx - 430 + u * PACE : null; };
function chase(I, k, x, t, next) {
  const y = ROOMS[k].floor + 5, c = I.ctx, run = a => ({ step: Math.sin(t * 13 + a) * 11, y: y - Math.abs(Math.sin(t * 13 + a)) * 5 }), pup = (X, s, a, leg) => { c.save(); c.translate(X, y - Math.abs(Math.sin(t * 12 + a)) * 6 * s); c.scale(s, s); dog(I, 0, 0, t * 1.6 + a, false); if (leg) { I.piece('leg'); I.tube([40, -31, 52, -27], 4, 'fig'); I.blob([49, -31, 60, -38, 73, -33, 72, -21, 60, -18, 50, -24], { fill: 'fig', w: 1.8 }); I.curve([59, -32, 65, -31, 67, -26], { w: 1.3 }); } c.restore(); };
  person(I, { name: 'run1', x: x - (next ? 215 : 118), h: 152, hair: 'bun', top: 'fig', topTex: 'check', skirt: true, lean: 9, near: [10, -2, 23, -10 + Math.sin(t * 9) * 5], far: [12, 0, 26, -5], mouth: 'o', brow: 1, ...run(0) });
  person(I, { name: 'run2', x: x - (next ? 122 : 205), h: next ? 120 : 98, headK: 1.32, hair: 'spiky', top: 'ink', bot: 'fig', lean: 6, near: [-4, -10, -8, -26], far: [9, -8, 17, -22], mouth: 'laugh', eyes: 'happy', ...run(1.4) });
  if (next) pup(x - 58, .72, 1, false); pup(x, 1.28, 0, true);
}
export const people = (I, k, era, t, st = {}) => era === 'now' ? tonight(I, k, t, st) : alive(I, k, era, t, st);

function alive(I, k, era, t, st) { const x = romp(k, t); cast.at = x; A[k](I, era, era === 'next', t, (a, b = 0) => Math.sin(t * a + b), st); cast.at = null; if (x !== null) chase(I, k, x, t, era === 'next'); }
