// Property tests: invariants that must hold for every simulated world.
import test from "node:test";
import assert from "node:assert/strict";
import { createWorld, simulateMonth, observe, cpcFor, SIM_VERSION } from "./world.mjs";
import { ARCHETYPES } from "./archetypes.mjs";
import { stream, triangular } from "./prng.mjs";

const N = 10000;
const ids = Object.keys(ARCHETYPES);
const quantile = (xs, p) => [...xs].sort((a, b) => a - b)[Math.floor(p * (xs.length - 1))];

test("every parameter range declares its basis and stays in bounds", () => {
  for (const id of ids)
    for (const [name, r] of Object.entries(ARCHETYPES[id])) {
      if (name === "label") continue;
      assert.ok(["sourced", "pedagogical"].includes(r.basis), `${id}.${name}`);
      if (r.basis === "sourced") assert.ok(r.sources?.length, `${id}.${name} needs sources`);
      assert.ok(r.min <= r.mode && r.mode <= r.max, `${id}.${name}`);
      const rand = stream(7, name);
      for (let i = 0; i < 1000; i++) {
        const v = triangular(rand, r);
        assert.ok(v >= r.min && v <= r.max);
      }
    }
});

test("worlds are deterministic and versioned", () => {
  for (const id of ids) {
    assert.deepEqual(createWorld(id, 42), createWorld(id, 42));
    assert.notDeepEqual(createWorld(id, 42).params, createWorld(id, 43).params);
    assert.equal(createWorld(id, 1).sim.version, SIM_VERSION);
  }
  assert.throws(() => createWorld("nope", 1));
  assert.throws(() => createWorld("apparel", -1));
});

test("accounting identities hold on 10,000 worlds per archetype", () => {
  for (const id of ids)
    for (let seed = 0; seed < N; seed++) {
      const m = simulateMonth(createWorld(id, seed));
      const { truth: t, reported: r } = m;
      const p = createWorld(id, seed).params;
      assert.ok(Math.abs(r.revenue - t.orders * p.averageOrderValue) < 1e-6);
      assert.ok(r.cogs > 0 && r.cogs < r.revenue, "positive gross margin");
      assert.ok(t.incrementalOrders <= t.paidOrders + 1e-9);
      assert.ok(t.paidOrders <= r.attributedOrders + 1e-9, "platform never under-reports here");
      assert.ok(r.attributedOrders <= t.orders + 1e-9);
      assert.ok(r.attributedRevenue <= r.revenue + 1e-6);
      const o = observe(m);
      assert.ok(o.newCustomers >= 1 && Number.isInteger(o.newCustomers));
      assert.ok(o.adSpend > 0 && o.revenue > 0);
    }
});

test("diminishing returns: CPC rises and clicks grow sublinearly with budget", () => {
  for (const id of ids)
    for (let seed = 0; seed < 200; seed++) {
      const w = createWorld(id, seed);
      const a = simulateMonth(w, 5000),
        b = simulateMonth(w, 10000);
      assert.ok(cpcFor(w.params, 10000) > cpcFor(w.params, 5000));
      assert.ok(b.truth.paidClicks > a.truth.paidClicks);
      assert.ok(b.truth.paidClicks < 2 * a.truth.paidClicks);
    }
});

test("reported figures stay in plausible ranges", () => {
  for (const id of ids) {
    const roas = [];
    for (let seed = 0; seed < N; seed++) {
      const o = observe(simulateMonth(createWorld(id, seed)));
      roas.push(o.attributedRevenue / o.adSpend);
    }
    assert.ok(quantile(roas, 0.5) > 2 && quantile(roas, 0.5) < 6, `${id} median ROAS`);
    assert.ok(quantile(roas, 0.01) > 0.5, `${id} low ROAS`);
    assert.ok(quantile(roas, 0.99) < 20, `${id} high ROAS`);
  }
});

test("attributed ROAS often hides ads that do not pay back on the first order", () => {
  // Intentional teaching property, measured so that a parameter change
  // that removes it is noticed.
  let hidden = 0;
  for (let seed = 0; seed < N; seed++) {
    const w = createWorld("apparel", seed);
    const m = simulateMonth(w);
    const roas = m.reported.attributedRevenue / m.adSpend;
    const incrementalProfit = m.truth.incrementalRevenue * w.params.grossMargin - m.adSpend;
    if (roas > 2 && incrementalProfit < 0) hidden++;
  }
  assert.ok(hidden / N > 0.2 && hidden / N < 0.7, String(hidden / N));
});

test("consecutive seeds show no visible pattern", () => {
  const xs = [];
  for (let seed = 1; seed <= 2000; seed++) xs.push(observe(simulateMonth(createWorld("apparel", seed))).revenue);
  const a = xs.slice(0, -1),
    b = xs.slice(1);
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const ma = mean(a),
    mb = mean(b);
  let num = 0,
    da = 0,
    db = 0;
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb);
    da += (a[i] - ma) ** 2;
    db += (b[i] - mb) ** 2;
  }
  assert.ok(Math.abs(num / Math.sqrt(da * db)) < 0.1, "lag-1 correlation");
});

test("the finance-kpis view has the shape of a finance@1 case", () => {
  const o = observe(simulateMonth(createWorld("beauty", 5)));
  assert.deepEqual(Object.keys(o).sort(), ["adSpend", "attributedRevenue", "cogs", "newCustomers", "revenue"]);
  assert.ok("incrementalOrders" in observe(simulateMonth(createWorld("beauty", 5)), "holdout-test"));
  assert.throws(() => observe(simulateMonth(createWorld("beauty", 5)), "secret"));
});
