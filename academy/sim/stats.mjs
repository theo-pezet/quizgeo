// Seeded statistical simulations (Summit phase 4): samples of conversions,
// sampling distributions and running averages, reproducible from a seed
// and versioned like the other models. A teaching tool: it shows what
// happens when the same experiment is repeated, which real life never
// lets us see.

import { stream } from "./prng.mjs";

export const STATS_SIM_ID = "stats";
export const STATS_SIM_VERSION = 1;

// Number of conversions among n visitors who each convert with probability p.
export function conversions(rand, n, p) {
  let k = 0;
  for (let i = 0; i < n; i++) if (rand() < p) k++;
  return k;
}

// Standard normal draw (Box–Muller), from a uniform stream.
export function normalDraw(rand) {
  let u = 0;
  while (u === 0) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

// `reps` repetitions of the same experiment: each draws n visitors and
// records the observed conversion rate. Capped so a demo stays instant.
export const MAX_DRAWS = 2_000_000;
export function samplingDistribution(seed, p, n, reps) {
  if (!(p >= 0 && p <= 1) || !(n >= 1) || !(reps >= 1) || n * reps > MAX_DRAWS) throw RangeError("samplingDistribution: 0 ≤ p ≤ 1, n ≥ 1, n × reps ≤ " + MAX_DRAWS);
  const rand = stream(seed, `stats.v${STATS_SIM_VERSION}.sampling`);
  return Array.from({ length: reps }, () => conversions(rand, n, p) / n);
}

// Running average of conversions visitor after visitor (law of large numbers).
export function runningRate(seed, p, n) {
  const rand = stream(seed, `stats.v${STATS_SIM_VERSION}.running`);
  const out = [];
  let k = 0;
  for (let i = 1; i <= n; i++) {
    if (rand() < p) k++;
    out.push(k / i);
  }
  return out;
}

// Counts per bin on [lo, hi) with `bins` equal bins; values outside go to
// the first or last bin.
export function histogram(values, lo, hi, bins) {
  const counts = Array(bins).fill(0);
  for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)))]++;
  return counts.map((count, i) => ({ from: lo + ((hi - lo) * i) / bins, to: lo + ((hi - lo) * (i + 1)) / bins, count }));
}
