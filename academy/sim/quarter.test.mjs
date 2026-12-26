import test from "node:test";
import assert from "node:assert/strict";
import * as Q from "./quarter.mjs";

const keep = (seed) => ({ budgets: { ...Q.world(seed).reference } });
const plan = (s, so, a) => ({ budgets: { Search: s, Social: so, Affiliates: a } });

test("same seed and decisions give the same quarter", () => {
  for (const seed of [1, 7, 42, 999]) {
    const d = [keep(seed), plan(20000, 15000, 8000), plan(10000, 10000, 10000)];
    assert.deepEqual(Q.replay(seed, d), Q.replay(seed, d));
  }
});

test("a later decision never changes an earlier month", () => {
  const seed = 11;
  const a = Q.replay(seed, [keep(seed), plan(0, 0, 0)]);
  const b = Q.replay(seed, [keep(seed), plan(40000, 25000, 5000)]);
  assert.deepEqual(a.results[0], b.results[0]);
  assert.notDeepEqual(a.results[1], b.results[1]);
});

test("luck is shared across decisions (common random numbers)", () => {
  const seed = 5;
  for (const ch of Q.CHANNELS) assert.equal(Q.shock(seed, 2, ch), Q.shock(seed, 2, ch));
  // Doubling a channel's budget always buys fewer than twice the customers
  // in the same month (diminishing returns, same shock).
  const one = Q.step(Q.initialState(seed), plan(10000, 10000, 10000));
  const two = Q.step(Q.initialState(seed), plan(20000, 20000, 20000));
  for (const ch of Q.CHANNELS) assert.ok(two.results[0].channels[ch].customers < 2 * one.results[0].channels[ch].customers);
});

test("step is pure and refuses impossible inputs", () => {
  const s = Q.initialState(3);
  const copy = structuredClone(s);
  Q.step(s, keep(3));
  assert.deepEqual(s, copy);
  for (const bad of [
    {},
    { budgets: { Search: -1, Social: 0, Affiliates: 0 } },
    { budgets: { Search: 1.5, Social: 0, Affiliates: 0 } },
    { budgets: { Search: NaN, Social: 0, Affiliates: 0 } },
    { budgets: { Search: Infinity, Social: 0, Affiliates: 0 } },
    { budgets: { Search: 40001, Social: 0, Affiliates: 0 } },
    { budgets: { Search: 30000, Social: 30000, Affiliates: 15000 } }, // > 70k
    { budgets: { Search: 0, Social: 0, Affiliates: 0, TV: 10 } },
    { budgets: { Search: "10", Social: 0, Affiliates: 0 } },
  ])
    assert.throws(() => Q.step(s, bad), RangeError, JSON.stringify(bad));
  assert.throws(() => Q.step(s, keep(3), 4), /another seed/);
  let end = Q.replay(3, [keep(3), keep(3), keep(3)]);
  assert.throws(() => Q.step(end, keep(3)), /over/);
  assert.throws(() => Q.world(0));
  assert.throws(() => Q.world(1.5));
});

test("budget cannot exceed the cash available", () => {
  const s = { ...Q.initialState(3), cash: 20000 };
  assert.throws(() => Q.step(s, plan(10000, 10000, 1000)), /cash/);
  assert.doesNotThrow(() => Q.step(s, plan(10000, 10000, 0)));
});

test("accounts add up; cash and profit differ only by supplier timing", () => {
  for (let seed = 1; seed <= 40; seed++) {
    const s0 = Q.initialState(seed);
    const s = Q.replay(seed, [keep(seed), plan(30000, 30000, 10000), plan(0, 5000, 0)]);
    let cash = s0.cash,
      payable = s0.payable,
      profit = 0;
    for (const r of s.results) {
      for (const v of Object.values(r)) if (typeof v === "number") assert.ok(Number.isFinite(v));
      assert.equal(r.revenue, r.newRevenue + r.repeatRevenue + r.baseRevenue);
      assert.equal(r.contribution, r.revenue - r.variableCosts);
      assert.equal(r.operatingProfit, r.contribution - r.adSpend - r.fixed);
      // cash change = profit + change in supplier payables
      assert.equal(r.cash - cash, r.operatingProfit + (r.payableNext - payable));
      cash = r.cash;
      payable = r.payableNext;
      profit += r.operatingProfit;
    }
    assert.equal(Q.summary(s).operatingProfit, profit);
  }
});

test("losses are possible (on purpose) and so is a profitable quarter", () => {
  let loss = 0,
    gain = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const heavy = Q.replay(seed, [plan(40000, 30000, 0), plan(40000, 30000, 0), plan(40000, 30000, 0)]);
    const lean = Q.replay(seed, [keep(seed), keep(seed), keep(seed)]);
    if (Q.summary(heavy).operatingProfit < 0) loss++;
    if (Q.summary(lean).operatingProfit > 0) gain++;
  }
  assert.ok(loss > 0, "some heavy quarters lose money");
  assert.ok(gain > 0, "some cautious quarters make money");
});

test("the learner's view hides the true curves", () => {
  const s = Q.replay(9, [keep(9)]);
  const view = JSON.stringify(Q.observe(s));
  for (const hidden of ["elasticity", "scale", "firstReturn", "decay", "noise", "shock"]) assert.ok(!view.includes(hidden), hidden);
  assert.equal(Q.observe(s).history.length, 3);
});

test("noise-free replay separates luck from decisions", () => {
  const seed = 21,
    d = [keep(seed), keep(seed), keep(seed)];
  const lucky = Q.replay(seed, d),
    expected = Q.replay(seed, d, { noise: false });
  assert.notEqual(Q.summary(lucky).newCustomers, Q.summary(expected).newCustomers);
  assert.deepEqual(Q.replay(seed, d, { noise: false }), expected);
});

test("reference strategies are valid, and hindsight buys more customers for the same spend", () => {
  let better = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const refs = Q.referenceStrategies(seed);
    const run = (id, noise) => Q.summary(Q.replay(seed, refs.find((r) => r.id === id).decisions, { noise }));
    for (const r of refs) assert.doesNotThrow(() => Q.replay(seed, r.decisions));
    const h = run("hindsight", false),
      k = run("keep", false);
    assert.equal(h.adSpend, k.adSpend);
    if (h.newCustomers >= k.newCustomers) better++;
  }
  assert.equal(better, 30);
});

test("performance: a full quarter and its references in a few ms", () => {
  const t = performance.now();
  for (let seed = 1; seed <= 200; seed++) for (const r of Q.referenceStrategies(seed)) Q.replay(seed, r.decisions);
  assert.ok(performance.now() - t < 2000);
});

test("acquired customers still bring contribution after the quarter", () => {
  const seed = 4;
  const none = Q.replay(seed, [plan(0, 0, 0), plan(0, 0, 0), plan(0, 0, 0)]);
  const some = Q.replay(seed, [keep(seed), keep(seed), keep(seed)]);
  assert.equal(Q.contributionAhead(none), 0);
  assert.ok(Q.contributionAhead(some) > 0);
});

test("counterfactual replays never refuse for lack of cash; they flag it", () => {
  const s = { ...Q.initialState(2), cash: 30000 };
  const d = plan(30000, 10000, 0);
  assert.throws(() => Q.step(s, d), /cash/); // a played month is refused
  const r = Q.step(s, d, 2, { noise: false, counterfactual: true });
  assert.equal(r.results[0].overdraft, true);
  const ok = Q.step(s, plan(10000, 0, 0), 2, { counterfactual: true });
  assert.equal(ok.results[0].overdraft, undefined);
  // Recorded games: identical results with or without the option when cash suffices.
  const ds = [keep(2), keep(2), keep(2)];
  assert.deepEqual(Q.replay(2, ds), Q.replay(2, ds, { counterfactual: true }));
});

test("the learner's own totals, shared in hindsight, spend the same and never bring fewer expected customers", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const mine = [plan(25000, 20000, 6000), plan(9999, 31001, 0), plan(40000, 10000, 20000)];
    const best = Q.ownTotalsBestSplit(seed, mine);
    const a = Q.summary(Q.replay(seed, mine, { noise: false, counterfactual: true })), b = Q.summary(Q.replay(seed, best, { noise: false, counterfactual: true }));
    assert.equal(b.adSpend, a.adSpend);
    assert.ok(b.newCustomers >= a.newCustomers, `seed ${seed}: ${b.newCustomers} < ${a.newCustomers}`);
  }
  assert.deepEqual(Q.ownTotalsBestSplit(1, [plan(0, 0, 0)]), [plan(0, 0, 0)]);
});
