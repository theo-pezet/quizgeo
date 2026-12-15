// Cohort model (COHORT_VERSION 1): determinism, consistency, validation.
import test from "node:test";
import assert from "node:assert/strict";
import { cohortWorld, cohortCurve, paybackMonth, subscriptionWorld, subscriptionCurve, expectedLifetime, returnProbability, COHORT_VERSION, HORIZON } from "./cohort.mjs";

test("cohort worlds are deterministic and versioned", () => {
  for (const kind of ["apparel", "beauty", "homeGoods"]) {
    const a = cohortWorld(kind, 42),
      b = cohortWorld(kind, 42);
    assert.deepEqual(a, b);
    assert.equal(a.model.version, COHORT_VERSION);
    assert.notDeepEqual(cohortWorld(kind, 43).params, a.params);
  }
});

test("cohort curve: month 0 is the first order, returns fade, cumulative sums add up", () => {
  for (let seed = 1; seed <= 200; seed++) {
    const cw = cohortWorld(["apparel", "beauty", "homeGoods"][seed % 3], seed);
    const rows = cohortCurve(cw, HORIZON);
    assert.equal(rows[0].activeShare, 1);
    assert.equal(rows[0].revenuePerCustomer, cw.params.firstAov);
    let cum = 0;
    for (let m = 0; m < rows.length; m++) {
      if (m > 1) assert.ok(rows[m].activeShare <= rows[m - 1].activeShare);
      cum += rows[m].revenuePerCustomer;
      assert.ok(Math.abs(rows[m].cumRevenuePerCustomer - cum) < 1e-9);
      assert.ok(Math.abs(rows[m].cumContributionPerCustomer - cum * cw.params.contributionRate) < 1e-9);
      assert.ok(rows[m].repeatRateIfIndependent >= 0 && rows[m].repeatRateIfIndependent <= 1);
    }
  }
});

test("payback month and overrides", () => {
  const cw = cohortWorld("apparel", 5, { firstAov: 60, repeatAov: 60, contributionRate: 0.3, firstReturn: 0.2, decay: 0.5 });
  const rows = cohortCurve(cw, 12);
  assert.equal(paybackMonth(rows, 10), 0); // first order covers it
  const m = paybackMonth(rows, 25);
  assert.ok(m > 0 && rows[m].cumContributionPerCustomer >= 25 && rows[m - 1].cumContributionPerCustomer < 25);
  assert.equal(paybackMonth(rows, 10000), null);
  assert.throws(() => cohortWorld("apparel", 1, { firstReturn: 1.5 }));
  assert.throws(() => cohortWorld("apparel", 1, { decay: -1 }));
  assert.throws(() => cohortWorld("nope", 1));
  assert.throws(() => cohortCurve(cw, 0));
  assert.equal(returnProbability({ firstReturn: 0.2, decay: 0.5 }, 0), 1);
});

test("subscription curve follows the geometric sum", () => {
  const sw = subscriptionWorld(3, { monthlyPrice: 30, contributionRate: 0.6, churn: 0.05 });
  const rows = subscriptionCurve(sw, 24);
  const monthly = 18;
  for (const r of rows) {
    const expected = (monthly * (1 - 0.95 ** (r.month + 1))) / 0.05;
    assert.ok(Math.abs(r.cumContributionPerCustomer - expected) < 1e-9);
  }
  assert.ok(Math.abs(expectedLifetime(0.05) - 20) < 1e-12);
});

test("repeat rate under independence: lower with mixed customers, higher with negatively correlated purchases", () => {
  // Same 15% ordering each month on average; half loyal (30%), half never.
  const months = 11;
  const independent = 1 - 0.85 ** months;
  const mixed = 0.5 * (1 - 0.7 ** months);
  assert.ok(independent > 0.8 && mixed < 0.5);
  // The model's figure is the independent one: same formula.
  const cw = cohortWorld("apparel", 1, { firstReturn: 0.15, decay: 0 });
  assert.ok(Math.abs(cohortCurve(cw, 12)[11].repeatRateIfIndependent - independent) < 1e-12);
  // Negative correlation: each month's 15% are customers who did not buy
  // in earlier repeat months (rotation). Exact count on 1,000 customers.
  const bought = new Set();
  for (let m = 0; m < months; m++) for (let k = 0; k < 150; k++) bought.add((m * 150 + k) % 1000);
  assert.equal(bought.size / 1000, Math.min(1, 0.15 * months));
  assert.ok(bought.size / 1000 > independent, "higher than the independent figure");
});
