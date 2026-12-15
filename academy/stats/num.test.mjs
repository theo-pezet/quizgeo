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
