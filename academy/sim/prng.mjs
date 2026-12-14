// Seeded randomness for the simulator. The seed is hashed first (SplitMix32)
// so that consecutive seeds give unrelated worlds — the finance@1 generator
// uses seeds directly and shows a visible pattern (audit m1).

export function splitmix32(seed) {
  let z = (seed + 0x9e3779b9) >>> 0;
  z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
  z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
  return (z ^ (z >>> 16)) >>> 0;
}

// Mulberry32 stream. `label` separates streams, so adding a new parameter
// later does not shift the draws of existing ones.
export function stream(seed, label = "") {
  let s = splitmix32(seed);
  for (let i = 0; i < label.length; i++) s = splitmix32(s ^ label.charCodeAt(i));
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Triangular draw on [min, max] peaking at `mode`: plausible values are
// common, extremes are rare.
export function triangular(rand, { min, mode, max }) {
  const u = rand();
  const c = (mode - min) / (max - min);
  return u < c
    ? min + Math.sqrt(u * (max - min) * (mode - min))
    : max - Math.sqrt((1 - u) * (max - min) * (max - mode));
}
