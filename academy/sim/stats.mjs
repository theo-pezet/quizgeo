// Seeded statistical simulations (Summit phase 4): samples of conversions,
// sampling distributions and running averages, reproducible from a seed
// and versioned like the other models. A teaching tool: it shows what
// happens when the same experiment is repeated, which real life never
// lets us see.

import { stream } from "./prng.mjs";
import { twoPropZTest } from "../stats/num.mjs";

export const STATS_SIM_ID = "stats";
export const STATS_SIM_VERSION = 1;

// Parameter checks shared by every simulation (Summit phase 5 review):
// probabilities in [0, 1], whole positive counts, bounded total draws.
const probOk = (p, name) => {
  if (!(Number.isFinite(p) && p >= 0 && p <= 1)) throw RangeError(`${name} must be between 0 and 1`);
};
const intOk = (x, name, min = 1, max = MAX_DRAWS) => {
  if (!(Number.isInteger(x) && x >= min && x <= max)) throw RangeError(`${name} must be a whole number from ${min} to ${max}`);
};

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
  probOk(p, "p");
  intOk(n, "n");
  intOk(reps, "reps");
  if (n * reps > MAX_DRAWS) throw RangeError("samplingDistribution: n × reps ≤ " + MAX_DRAWS);
  const rand = stream(seed, `stats.v${STATS_SIM_VERSION}.sampling`);
  return Array.from({ length: reps }, () => conversions(rand, n, p) / n);
}

// Running average of conversions visitor after visitor (law of large numbers).
export function runningRate(seed, p, n) {
  probOk(p, "p");
  intOk(n, "n");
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
  if (!(Number.isFinite(lo) && Number.isFinite(hi) && hi > lo)) throw RangeError("histogram: finite lo < hi");
  intOk(bins, "bins", 1, 500);
  if (!Array.isArray(values) || values.length > MAX_DRAWS || !values.every(Number.isFinite)) throw RangeError("histogram: finite values only");
  const counts = Array(bins).fill(0);
  for (const v of values) counts[Math.min(bins - 1, Math.max(0, Math.floor(((v - lo) / (hi - lo)) * bins)))]++;
  return counts.map((count, i) => ({ from: lo + ((hi - lo) * i) / bins, to: lo + ((hi - lo) * (i + 1)) / bins, count }));
}

// ---------- A/B tests (chapter 7) ----------
// Every function below draws at most MAX_DRAWS Bernoulli trials in total,
// so a demo stays responsive (a few tens of milliseconds).
const checkAb = (n, reps) => {
  intOk(n, "n");
  intOk(reps, "reps");
  if (2 * n * reps > MAX_DRAWS) throw RangeError(`A/B simulation: at most ${MAX_DRAWS} simulated visitors in total`);
};

// `reps` independent A/B tests with n visitors per group: control converts
// at pA, treatment at pB. Returns each test's counts and two-sided p-value
// (pooled z-test; pValue is null when the pooled variance is zero, so callers
// must check for null before comparing it numerically).
export function abTests(seed, pA, pB, n, reps) {
  probOk(pA, "pA");
  probOk(pB, "pB");
  checkAb(n, reps);
  const rand = stream(seed, `stats.v${STATS_SIM_VERSION}.ab`);
  return Array.from({ length: reps }, () => {
    const kA = conversions(rand, n, pA),
      kB = conversions(rand, n, pB);
    return { kA, kB, pValue: twoPropZTest(kA, n, kB, n).pValue };
  });
}

// Peeking: A/A tests (no true difference) checked after every `n / looks`
// visitors per group; "stop at the first p < alpha" versus "look once at
// the end". Returns both false-positive rates.
export function peeking(seed, p, n, looks, reps, alpha = 0.05) {
  probOk(p, "p");
  if (!(alpha > 0 && alpha < 1)) throw RangeError("alpha must be between 0 and 1");
  checkAb(n, reps);
  if (!Number.isInteger(looks) || looks < 1 || looks > 100 || n % looks) throw RangeError("peeking: 1 to 100 looks dividing n");
  const rand = stream(seed, `stats.v${STATS_SIM_VERSION}.peeking`);
  const step = n / looks;
  let anyLook = 0,
    atEnd = 0;
  for (let r = 0; r < reps; r++) {
    let kA = 0,
      kB = 0,
      stopped = false;
    for (let l = 1; l <= looks; l++) {
      kA += conversions(rand, step, p);
      kB += conversions(rand, step, p);
      const pv = twoPropZTest(kA, l * step, kB, l * step).pValue;
      const rejected = pv !== null && pv < alpha; // null = z-test not applicable, not a rejection
      if (rejected) stopped = true;
      if (l === looks && rejected) atEnd++;
    }
    if (stopped) anyLook++;
  }
  return { anyLook: anyLook / reps, atEnd: atEnd / reps };
}
