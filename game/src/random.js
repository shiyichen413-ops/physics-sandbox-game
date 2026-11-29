// Topple Lab — random.js
// Seeded RNG (mulberry32) so the screenshot scenes are identical
// on every run. One job: deterministic randomness, nothing else.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Range helper: rand() in [0,1) -> value in [min, max).
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

// Pick one element of an array with the seeded RNG.
export function pick(rand, list) {
  return list[Math.floor(rand() * list.length) % list.length];
}

// Shuffle a copy of an array with the seeded RNG (Fisher-Yates).
export function shuffle(rand, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
