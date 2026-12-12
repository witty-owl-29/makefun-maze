// Deterministic randomness: every maze, enemy patrol and daily seed in
// Berry Bear Maze Fest comes from these two small functions, so a level is the
// same maze on every machine and every replay.

/** Hash a string seed ("daily-2026-12-12") into a 32-bit integer. */
export function hashSeedText(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: tiny fast PRNG with a full 2^32 period. */
export function makeRng(seed) {
  let a = (typeof seed === 'string' ? hashSeedText(seed) : seed) >>> 0;
  return function nextRandom() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n) from an rng stream. */
export function randInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of a list from an rng stream. */
export function pickFrom(rng, list) {
  return list[randInt(rng, list.length)];
}

/** Fisher-Yates shuffle driven by an rng stream; returns the same list. */
export function shuffleWith(rng, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(rng, i + 1);
    const tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
  }
  return list;
}

/** Format seconds as m:ss.t for timers, pars and best-time tables. */
export function formatClock(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  const whole = Math.floor(rest);
  const tenth = Math.floor((rest - whole) * 10);
  return m + ':' + String(whole).padStart(2, '0') + '.' + tenth;
}
