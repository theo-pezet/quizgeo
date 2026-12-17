// academy/stats/num.mjs against independent references: SciPy/NumPy values
// (tests/fixtures/stats-reference.json) and exact rational arithmetic.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as S from "./num.mjs";

const REF = JSON.parse(readFileSync(new URL("../tests/fixtures/stats-reference.json", import.meta.url)));
const rel = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-300);

test("normal CDF: relative error < 1e-9 everywhere, including far tails", () => {
  for (const [z, ref] of REF.normalCdf) assert.ok(rel(S.normalCdf(z), ref) < 1e-9, `Φ(${z}) = ${S.normalCdf(z)} vs ${ref}`);
  assert.ok(Math.abs(S.normalCdf(0) - 0.5) < 1e-15);
  for (let z = -6; z <= 6; z += 0.25) assert.ok(Math.abs(S.normalCdf(z) + S.normalCdf(-z) - 1) < 1e-14, "symmetry");
});

test("normal quantile: agrees with SciPy to 1e-9", () => {
  for (const [p, ref] of REF.normalInv) assert.ok(Math.abs(S.normalInv(p) - ref) < 1e-9 * Math.max(1, Math.abs(ref)), `Φ⁻¹(${p})`);
  assert.throws(() => S.normalInv(0));
  assert.throws(() => S.normalInv(1));
});

test("binomial: SciPy references and exact BigInt arithmetic", () => {
  for (const [k, n, p, ref] of REF.binomPmf) assert.ok(rel(S.binomPmf(k, n, p), ref) < 1e-10, `pmf ${k},${n},${p}`);
  for (const [k, n, p, ref] of REF.binomCdf) assert.ok(rel(S.binomCdf(k, n, p), ref) < 1e-10, `cdf ${k},${n},${p}`);
  // Exact: P(X = 3 | n = 10, p = 1/5) = C(10,3)·4⁷/5¹⁰.
  const C = (n, k) => { let r = 1n; for (let i = 1n; i <= k; i++) r = (r * (n - k + i)) / i; return r; };
  const exact = Number(C(10n, 3n) * 4n ** 7n) / Number(5n ** 10n);
  assert.ok(rel(S.binomPmf(3, 10, 0.2), exact) < 1e-13);
  let total = 0;
  for (let k = 0; k <= 60; k++) total += S.binomPmf(k, 60, 0.37);
  assert.ok(Math.abs(total - 1) < 1e-12, "probabilities sum to 1");
});

test("descriptive statistics: NumPy references (type 7 quantiles, ddof 0 and 1)", () => {
  for (const d of REF.describe) {
    assert.ok(Math.abs(S.mean(d.data) - d.mean) < 1e-12);
    assert.ok(Math.abs(S.median(d.data) - d.median) < 1e-12);
    assert.ok(Math.abs(S.quantile(d.data, 0.25) - d.q1) < 1e-12);
    assert.ok(Math.abs(S.quantile(d.data, 0.75) - d.q3) < 1e-12);
    assert.ok(Math.abs(S.quantile(d.data, 0.9) - d.p90) < 1e-12);
    assert.ok(Math.abs(S.variance(d.data, { sample: false }) - d.varPop) < 1e-9);
    assert.ok(Math.abs(S.variance(d.data) - d.varSample) < 1e-9);
  }
  assert.deepEqual(S.modes([2, 3, 3, 5, 5, 7]), [3, 5]);
  assert.deepEqual(S.modes([1, 2, 3]), []);
  assert.throws(() => S.variance([4]));
  const f = S.fences([12, 15, 15, 18, 22, 25, 31, 120]);
  assert.ok(120 > f.high && 12 > f.low);
});

test("correlation and intervals: SciPy references, Wilson checked by solving its defining inequality", () => {
  for (const [xs, ys, ref] of REF.pearson) assert.ok(Math.abs(S.pearson(xs, ys) - ref) < 1e-12);
  for (const [k, n, low, high] of REF.wilson) {
    const w = S.wilsonInterval(k, n);
    assert.ok(Math.abs(w.low - low) < 1e-9 && Math.abs(w.high - high) < 1e-9, `Wilson ${k}/${n}`);
    // Independent: bisection on (p̂ − p)² = z²·p(1−p)/n.
    const z = 1.959963984540054,
      ph = k / n,
      g = (p) => (ph - p) ** 2 - (z * z * p * (1 - p)) / n;
    const root = (a, b) => { for (let i = 0; i < 200; i++) { const m = (a + b) / 2; (g(a) > 0) === (g(m) > 0) ? (a = m) : (b = m); } return (a + b) / 2; };
    if (k > 0) assert.ok(Math.abs(root(0, ph) - w.low) < 1e-9);
    if (k < n) assert.ok(Math.abs(root(ph, 1) - w.high) < 1e-9);
  }
  const wald = S.waldInterval(8, 40);
  assert.equal(wald.ok, false, "8 successes: below the n·p ≥ 10 rule");
  assert.ok(S.waldInterval(0, 25).low === 0 && S.waldInterval(0, 25).high === 0, "Wald collapses at 0: why Wilson is preferred");
  assert.ok(S.wilsonInterval(0, 25).high > 0.1);
  assert.throws(() => S.meanInterval(50, 10, 20), /t for small samples/);
  const mi = S.meanInterval(50, 10, 100);
  assert.ok(Math.abs(mi.margin - 1.959963984540054) < 1e-9);
});

// ---------- Summit phase 4, slice 2: validation, large n, chapter 7 methods ----------

test("inputs are validated: empty, non-finite, impossible counts and levels are refused", () => {
  const bad = [
    () => S.mean([]), () => S.mean([1, NaN]), () => S.variance([1]), () => S.quantile([1, 2], 1.5),
    () => S.waldInterval(0, 0), () => S.wilsonInterval(12, 10), () => S.wilsonInterval(5, 10, 1.5), () => S.wilsonInterval(5, 10, 0),
    () => S.seProportion(2, 10), () => S.seProportion(0.5, 0), () => S.binomPmf(1, 1.5, 0.5), () => S.binomPmf(1, 10, 1.2),
    () => S.meanInterval(10, -5, 50), () => S.pearson([1, 2, NaN], [1, 2, 3]), () => S.twoPropZTest(5, 4, 1, 10),
    () => S.fisherExact(1, 10, 2, 10, "sideways"), () => S.srmTest(0, 0), () => S.sampleSizeTwoProp(0.1, 0.1),
    () => S.binomCdf(5, S.MAX_N + 1, 0.5), () => S.fisherExact(10, 60000, 12, 60000),
  ];
  for (const f of bad) assert.throws(f, RangeError, f.toString());
});

test("edge cases: rates of 0 and 1, zero variance", () => {
  assert.deepEqual([S.wilsonInterval(0, 25).low, S.wilsonInterval(25, 25).high], [0, 1]);
  const flat = S.twoPropZTest(0, 100, 0, 120);
  assert.ok(flat.degenerate && flat.pValue === null && flat.z === null && flat.diff === 0, "both 0%: z-test not applicable");
  assert.ok(S.twoPropZTest(100, 100, 120, 120).degenerate);
  assert.equal(S.fisherExact(0, 10, 0, 10).pValue, 1);
  assert.equal(S.binomCdf(-1, 10, 0.3), 0);
  assert.equal(S.binomCdf(10, 10, 0.3), 1);
  assert.equal(S.binomPmf(0, 10, 0), 1);
  assert.equal(S.powerTwoProp(0.1, 0.1, 1000), 0.05, "no effect: the test fires at the α rate");
  assert.equal(S.minimumDetectableEffect(0.5, 2), null, "two units per group can detect nothing at 80% power");
});

test("CP-002: zero pooled variance is not applicable (null), mixed extremes stay finite, bad samples refused", () => {
  for (const [k1, n1, k2, n2] of [[0, 100, 0, 120], [100, 100, 120, 120]]) {
    const t = S.twoPropZTest(k1, n1, k2, n2);
    assert.equal(t.degenerate, true);
    assert.equal(t.se, 0);
    assert.equal(t.diff, 0);
    assert.equal(t.z, null);
    assert.equal(t.pValue, null);
    assert.equal(t.ok, false);
    assert.match(t.reason, /not applicable/);
  }
  const allConverted = S.twoPropZTest(100, 100, 120, 120);
  assert.equal(allConverted.pooled, 1);
  const mixedTop = S.twoPropZTest(0, 100, 100, 100);
  assert.equal(mixedTop.degenerate, false);
  assert.ok(Number.isFinite(mixedTop.z) && Number.isFinite(mixedTop.pValue) && mixedTop.pValue < 1e-10);
  assert.ok(Math.abs(mixedTop.diff - 1) < 1e-12);
  const zeroControl = S.twoPropZTest(0, 100, 10, 100);
  assert.ok(Number.isFinite(zeroControl.z) && Number.isFinite(zeroControl.pValue) && zeroControl.pValue < 0.05);
  assert.ok(Math.abs(zeroControl.diff - 0.1) < 1e-12);
  const mixedBottom = S.twoPropZTest(100, 100, 0, 100);
  assert.ok(Number.isFinite(mixedBottom.z) && mixedBottom.z < 0 && mixedBottom.pValue < 0.05);
  assert.ok(Math.abs(mixedBottom.diff + 1) < 1e-12);
  const ciTop = S.newcombeInterval(0, 100, 100, 100);
  assert.ok(Number.isFinite(ciTop.low) && Number.isFinite(ciTop.high) && ciTop.low <= 1 && ciTop.high >= 1 && ciTop.low >= -1 && ciTop.high <= 1);
  const ciZero = S.newcombeInterval(0, 100, 0, 120);
  assert.ok(Number.isFinite(ciZero.low) && Number.isFinite(ciZero.high) && ciZero.low < 0 && ciZero.high > 0);
  assert.equal(S.fisherExact(0, 100, 0, 120).pValue, 1);
  assert.equal(S.fisherExact(100, 100, 120, 120).pValue, 1);
  assert.equal(S.powerTwoProp(0, 0, 100), 0);
  assert.equal(S.powerTwoProp(1, 1, 100), 0);
  assert.equal(S.powerTwoProp(0, 1, 100), 1);
  const bad = [
    [0, 0, 0, 10], [0, -10, 0, 10], [-1, 10, 0, 10], [11, 10, 0, 10], [0, 10, 12, 10],
    [1.5, 10, 0, 10], [0, 10, 2, 10.5], [NaN, 10, 0, 10], [Infinity, 10, 0, 10], [0, 10, 0, NaN],
    [0, S.MAX_N + 1, 0, 10],
  ];
  for (const args of bad) assert.throws(() => S.twoPropZTest(...args), RangeError, args.join(","));
});

test("logGamma and large-n binomial: SciPy references, and fast", () => {
  for (const [x, ref] of REF.logGamma) assert.ok(Math.abs(S.logGamma(x) - ref) <= 1e-12 * Math.max(1, Math.abs(ref)), `lnΓ(${x})`);
  for (const [k, n, p, pmf, cdf] of REF.binomBig) {
    assert.ok(rel(S.binomPmf(k, n, p), pmf) < 1e-8, `pmf ${k},${n},${p}`);
    assert.ok(Math.abs(S.binomCdf(k, n, p) - cdf) < 1e-10 && rel(S.binomCdf(k, n, p), cdf) < 1e-6, `cdf ${k},${n},${p}`);
  }
  const t0 = performance.now();
  S.binomCdf(50000, 100000, 0.5);
  assert.ok(performance.now() - t0 < 500, "was 21 s before slice 2");
});

test("Fisher's exact test: hypergeometric, matches SciPy (two-sided and one-sided)", () => {
  for (const [k1, n1, k2, n2, two, less] of REF.fisher) {
    assert.ok(Math.abs(S.fisherExact(k1, n1, k2, n2).pValue - two) < 1e-10, `two-sided ${k1}/${n1} vs ${k2}/${n2}`);
    // SciPy's "less" (odds ratio of row 1 vs row 2 below 1) = treatment rate higher.
    assert.ok(Math.abs(S.fisherExact(k1, n1, k2, n2, "greater").pValue - less) < 1e-10, `one-sided ${k1}/${n1} vs ${k2}/${n2}`);
  }
  // Hypergeometric probabilities over the support sum to 1.
  let total = 0;
  for (let x = 0; x <= 12; x++) total += S.hyperPmf(x, 40, 12, 15);
  assert.ok(Math.abs(total - 1) < 1e-12);
});

test("two-proportion z-test, Newcombe interval (incl. Newcombe 1998's published example), SRM", () => {
  for (const [k1, n1, k2, n2, z, p] of REF.ztest) {
    const t = S.twoPropZTest(k1, n1, k2, n2);
    assert.ok(Math.abs(t.z - z) < 1e-10 && Math.abs(t.pValue - p) < 1e-10, `z ${k1}/${n1} vs ${k2}/${n2}`);
  }
  for (const [k1, n1, k2, n2, low, high] of REF.newcombe) {
    const ci = S.newcombeInterval(k1, n1, k2, n2);
    assert.ok(Math.abs(ci.low - low) < 1e-10 && Math.abs(ci.high - high) < 1e-10, `Newcombe ${k1}/${n1} vs ${k2}/${n2}`);
  }
  // Published: 56/70 vs 48/80 → difference 0.2, 95% CI 0.0524 to 0.3339 (Newcombe 1998, method 10).
  const pub = S.newcombeInterval(48, 80, 56, 70);
  assert.deepEqual([pub.low.toFixed(4), pub.high.toFixed(4)], ["0.0524", "0.3339"]);
  for (const [a, b, p] of REF.srm) assert.ok(Math.abs(S.srmTest(a, b).pValue - p) < 1e-10, `SRM ${a}/${b}`);
});

test("power and sample size: SciPy-based formula, and an independent NumPy simulation", () => {
  for (const [p1, p2, n, ref] of REF.power) assert.ok(Math.abs(S.powerTwoProp(p1, p2, n) - ref) < 1e-10);
  const n = S.sampleSizeTwoProp(0.1, 0.12);
  assert.equal(n, 3841);
  assert.ok(S.powerTwoProp(0.1, 0.12, n) >= 0.8 && S.powerTwoProp(0.1, 0.12, n - 1) < 0.8);
  // 20,000 simulated tests (NumPy): observed power within 3 standard errors of the formula.
  const [, , nSim, simPower] = REF.powerSim;
  assert.ok(Math.abs(simPower - S.powerTwoProp(0.1, 0.12, nSim)) < 3 * Math.sqrt((0.8 * 0.2) / 20000));
  const mde = S.minimumDetectableEffect(0.1, 3841);
  assert.ok(Math.abs(mde - 0.02) < 1e-4, "the MDE of that design is the 2-point lift it was sized for");
});

test("phase 5 review: effective rejection rate, empty SRM groups, bounded CDF", () => {
  assert.equal(S.powerTwoProp(0, 0, 100), 0, "a degenerate test never rejects: nominal α ≠ effective rate");
  assert.equal(S.powerTwoProp(1, 1, 100), 0);
  assert.equal(S.powerTwoProp(0.1, 0.1, 100), 0.05);
  const empty = S.srmTest(100, 0);
  assert.ok(empty.chi2 === 100 && empty.pValue < 1e-20, "an empty group is the most extreme mismatch");
  assert.throws(() => S.srmTest(0, 0));
  assert.throws(() => S.binomCdf(10, S.MAX_N_CDF + 1, 0.5));
  const t0 = performance.now();
  S.binomCdf(S.MAX_N_CDF / 2, S.MAX_N_CDF, 0.5);
  assert.ok(performance.now() - t0 < 1000, "the largest allowed CDF stays fast");
  assert.ok(Math.abs(S.binomCdf(500000, 1000000, 0.5) - 0.5004) < 1e-3);
});

test("linear regression and forecast errors: SciPy linregress references", () => {
  for (const [x, y, slope, intercept, r2] of REF.regression) {
    const lr = S.linearRegression(x, y);
    assert.ok(Math.abs(lr.slope - slope) < 1e-10 && Math.abs(lr.intercept - intercept) < 1e-9 && Math.abs(lr.r2 - r2) < 1e-10);
    assert.ok(Math.abs(lr.residuals.reduce((a, b) => a + b, 0)) < 1e-9, "OLS residuals sum to 0");
  }
  assert.throws(() => S.linearRegression([1, 1, 1], [1, 2, 3]));
  assert.equal(S.mae([10, 20], [12, 17]), 2.5);
  assert.equal(S.mape([10, 20], [12, 17]), 17.5);
  assert.throws(() => S.mape([0, 20], [1, 17]));
});
