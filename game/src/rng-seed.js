// Deterministic seedable random numbers: every maze, berry and hazard
// placement in Bram and the Glow Gate comes from one of these streams,
// so a level number always rebuilds the exact same maze.
export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function makeRng(seed) {
  let state = (seed >>> 0) || 2654435769;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int(limit) { return Math.floor(next() * limit); },
    range(lo, hi) { return lo + next() * (hi - lo); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    shuffle(list) {
      const copy = list.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const held = copy[i]; copy[i] = copy[j]; copy[j] = held;
      }
      return copy;
    },
  };
}

export function levelSeed(levelNumber, salt) {
  return hashSeed('glow-gate:' + salt + ':' + levelNumber);
}
