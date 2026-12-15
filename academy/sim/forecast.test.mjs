// Forecast model (FORECAST_VERSION 1): calibration, diminishing returns,
// cohort layering, and the documented limit near zero spend.
import test from "node:test";
import assert from "node:assert/strict";
import { planFor, forecast, customersFor, marginalCac, VALID_RANGE, FORECAST_VERSION } from "./forecast.mjs";
import { returnProbability } from "./cohort.mjs";

test("calibration: the usual budget buys customers at the usual CAC", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const plan = planFor(["apparel", "beauty", "homeGoods"][seed % 3], seed);
    assert.equal(plan.model.version, FORECAST_VERSION);
    const cac = plan.cohort.params.cac;
    assert.ok(Math.abs(plan.usualSpend / customersFor(plan.usualSpend, plan.response) - cac) < 1e-9);
    assert.deepEqual(planFor(plan.archetype, seed), plan, "deterministic");
  }
  assert.throws(() => planFor("apparel", 1, { elasticity: 1 }));
});

test("diminishing returns: marginal CAC rises with spend and exceeds the average", () => {
  const r = planFor("beauty", 7, { elasticity: 0.7 }).response;
  let last = 0;
  for (let s = 2000; s <= 40000; s += 2000) {
    const m = marginalCac(s, r);
    assert.ok(m > last && m > s / customersFor(s, r));
    // Derivative check by finite difference.
    const fd = 2 / (customersFor(s + 1, r) - customersFor(s - 1, r));
    assert.ok(Math.abs(fd - m) / m < 1e-4);
    last = m;
  }
});

test("near zero spend the model's marginal CAC tends to 0: a documented limit, outside the valid range", () => {
  const r = planFor("apparel", 3, { elasticity: 0.7 }).response;
  assert.ok(marginalCac(1, r) < marginalCac(10000 * VALID_RANGE.min, r) / 5);
  assert.equal(marginalCac(0, r), 0);
  assert.ok(VALID_RANGE.min > 0 && VALID_RANGE.max > 1);
});

test("forecast layers cohorts: revenue = new first orders + repeat orders of earlier months + base", () => {
  const plan = planFor("apparel", 11);
  const p = plan.cohort.params;
  const rows = forecast(plan, [10000, 10000, 0, 10000], [5000, 4000, 3000, 2000]);
  const n = customersFor(10000, plan.response);
  // Month 2 has no budget: only earlier cohorts and the base.
  const expected2 = n * returnProbability(p, 2) * p.repeatAov + n * returnProbability(p, 1) * p.repeatAov + 3000;
  assert.ok(Math.abs(rows[2].revenue - expected2) < 1e-6);
  assert.equal(rows[2].newCustomers, 0);
  for (const r of rows) assert.ok(Math.abs(r.operatingProfit - (r.revenue * p.contributionRate - r.adSpend - plan.fixedCosts)) < 1e-6);
  assert.throws(() => forecast(plan, []));
});
