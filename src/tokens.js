// The one place for colours, line, light and timing. Picture, sound and the
// design system page all read from here.
export const COLOR = {
  ink: '#000000',
  paper: '#ffffff',
  then: '#ffd23f', // last night
  next: '#ff9478', // next year
};
export const LINE = { hair: 1.3, pen: 1.9, bold: 3.6, wobble: 1, boil: 0.55 };
export const LIGHT = { street: 74, room: 106, lean: 128, leanMag: 1.16, follow: 0.16, holdStill: 1.0 };
export const FPS = 8; // drawings per second. The light and the camera move at full speed.
export const SNOW = { count: 95, min: 2.6, max: 5.4, speed: 34 }; // in front of everything, always

// Seconds from the knock.
export const GOODBYE = { open: 0.55, slam: 3.6, hush: 4.5, stagger: 0.26, fly: 1.05 };
// Flying through a window, and back out.
// lean in, unlatch, curtains, through.
export const FLY = { in: 3, out: 1.8, sash: [.3, .27], curtain: [.44, .27] };
// Seconds from touching the clock.
// The clock strikes five times, and each strike pushes the night further out.
export const MIDNIGHT = { spin: 2.4, count: 2.3, countStep: 0.68, black: 5.7, reach: [.06, .15, .3, .55, 1.03], buzz: [6.5, 7.2, 7.6, 7.9, 8.15, 8.35, 8.5, 8.6], show: 9.3, dawn: 15.2, dawnLen: 2.2, gather: 18.2, stagger: 0.2, fly: 1.1 };
// Seconds from leaning in on the sofa.
export const SECOND_LOOK = { freeze: 1.1, eye: 1.5, smile: 2.0, lift: 2.3, shut: 4.3, giggle: 4.8, done: 5.2 };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (t, a, len) => clamp((t - a) / len);
export const easeInOut = t => t * t * (3 - 2 * t);
export const easeIn = t => t * t * t;
export const easeOut = t => 1 - (1 - t) ** 3;
export const backOut = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
