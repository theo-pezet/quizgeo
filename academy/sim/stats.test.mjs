// Seeded statistical simulations: reproducibility, bounds, and agreement
// with theory (false-positive rate, power, peeking inflation).
import test from "node:test";
import assert from "node:assert/strict";
import { samplingDistribution, runningRate, histogram, abTests, peeking, MAX_DRAWS } from "./stats.mjs";
import { powerTwoProp } from "../stats/num.mjs";

test("reproducible and bounded", () => {
  assert.deepEqual(samplingDistribution(3, 0.05, 200, 50), samplingDistribution(3, 0.05, 200, 50));
  assert.notDeepEqual(abTests(1, 0.1, 0.1, 500, 20), abTests(2, 0.1, 0.1, 500, 20));
  assert.throws(() => samplingDistribution(1, 0.05, MAX_DRAWS, 2));
  assert.throws(() => abTests(1, 0.1, 0.1, 10000, 101));
  assert.throws(() => runningRate(1, 1.5, 10));
  assert.throws(() => histogram([1], 2, 1, 10));
  assert.throws(() => peeking(1, 0.1, 1000, 3, 10), "looks must divide n");
});

test("A/A tests fire at about α; A/B tests at about the computed power", () => {
  const aa = abTests(11, 0.1, 0.1, 2000, 400);
  const fp = aa.filter((t) => t.pValue !== null && t.pValue < 0.05).length / 400;
  assert.ok(Math.abs(fp - 0.05) < 3 * Math.sqrt((0.05 * 0.95) / 400) + 0.005, `false positives ${fp}`);
  const ab = abTests(12, 0.1, 0.12, 2000, 400);
  const pw = ab.filter((t) => t.pValue !== null && t.pValue < 0.05).length / 400;
  const theory = powerTwoProp(0.1, 0.12, 2000);
  assert.ok(Math.abs(pw - theory) < 3 * Math.sqrt((theory * (1 - theory)) / 400), `power ${pw} vs ${theory}`);
});

test("peeking at 10 looks inflates false positives well above 5%", () => {
  const r = peeking(5, 0.1, 2000, 10, 400);
  assert.ok(r.anyLook > 0.12, `stopping at the first significant look: ${r.anyLook}`);
  assert.ok(r.atEnd < 0.09, `one look at the end: ${r.atEnd}`);
});

test("parameters are validated (phase 5 review)", () => {
  for (const f of [() => abTests(1, 1.5, 0.1, 100, 10), () => abTests(1, NaN, 0.1, 100, 10), () => samplingDistribution(1, 0.1, 100, 1.5), () => peeking(1, 0.1, 100, 2, 10, 2), () => runningRate(1, 0.1, 0), () => histogram([1, NaN], 0, 2, 4), () => abTests(1, 0.1, 0.1, 2.5, 10)])
    assert.throws(f, RangeError, f.toString());
});

test("CP-002: zero pooled variance yields a null p-value and is never counted as a rejection", () => {
  for (const p of [0, 1]) {
    const tests = abTests(3, p, p, 1000, 5);
    assert.ok(tests.every((t) => t.pValue === null), `p=${p}`);
    assert.deepEqual(peeking(3, p, 1000, 10, 20), { anyLook: 0, atEnd: 0 });
  }
});
