// Seeded randomness: one mulberry32 stream per job, so a seed always grows
// the same world and the screenshot scenes render the same frame every time.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A small helper bundle over one stream: ranges, picks and shuffles. */
export function rngFrom(seed) {
  const next = mulberry32(seed);
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
    shuffle: (list) => {
      const copy = [...list];
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    },
  };
}

/** Smooth-ish value noise from the seeded stream, for ground patches and sway. */
export function noisePatch(rng, count) {
  const points = [];
  for (let i = 0; i < count; i += 1) points.push({ x: rng.next(), y: rng.next(), r: rng.range(0.08, 0.3), v: rng.next() });
  return points;
}
