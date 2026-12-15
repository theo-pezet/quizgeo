import test from "node:test";
import assert from "node:assert/strict";
import { generateCase2 } from "./finance2.mjs";
import { calculate, round2, generateCase } from "../finance-engine.mjs";
import { load, begin, submit, nextCase, scenario, validate, key } from "../progress.mjs";

test("finance@2 cases are deterministic, coherent and computable", () => {
  const kinds = new Set();
  for (let seed = 0; seed < 3000; seed++) {
    const c = generateCase2(seed);
    assert.deepEqual(generateCase2(seed), c);
    assert.match(c.id, new RegExp(`^finance-v2-${c.archetype}-${seed}$`));
    kinds.add(c.archetype);
    assert.ok(c.adSpend > 0 && c.revenue > 0 && c.newCustomers > 0, "no zero denominator");
    assert.ok(c.cogs > 0 && c.cogs < c.revenue, "positive gross margin");
    assert.ok(c.attributedRevenue <= c.revenue, "attribution within total revenue");
    for (const f of ["revenue", "cogs", "adSpend", "attributedRevenue"])
      assert.ok(Math.abs(c[f] * 100 - Math.round(c[f] * 100)) < 1e-6, f + " to the cent");
    const k = calculate(c);
    for (const v of Object.values(k)) assert.ok(Number.isFinite(v));
    assert.equal(c.simulated, true);
  }
  assert.equal(kinds.size, 3);
  assert.throws(() => generateCase2(-1));
});

test("new cases use finance@2; an exercise opened before stays finance@1", () => {
  // A v3 save from Bedrock with a Training case open on finance@1, no snapshot.
  const s = load({}).state;
  s.pending.train = { id: "old-open", mode: "train", caseId: "finance-v1-100001", generator: { id: "finance", version: 1, seed: 100001 }, startedAt: "2026-12-14T10:00:00.000Z", hint: 0 };
  const reloaded = load({ [key]: JSON.stringify(s) }).state;
  assert.equal(scenario(reloaded, "train").id, "finance-v1-100001");
  const { attempt } = submit(reloaded, "train", { paidMediaCAC: "30.15" });
  assert.equal(attempt.results["finance.paid-media-cac.apply"], "correct", "graded on finance@1 figures");
  assert.equal(attempt.snapshot.adSpend, generateCase(100001).adSpend);
  nextCase(reloaded, "train");
  const p = begin(reloaded, "train");
  assert.deepEqual(p.generator, { id: "finance", version: 2, seed: 100002 });
  assert.match(p.caseId, /^finance-v2-/);
  assert.doesNotThrow(() => validate(structuredClone(reloaded)));
});

test("Training and Deep work are graded on the figures frozen when the case opened", () => {
  const s = load({}).state;
  const p = begin(s, "train");
  assert.ok(p.snapshot && p.snapshot.adSpend > 0);
  p.snapshot = { ...p.snapshot, adSpend: 1000, newCustomers: 40 };
  assert.equal(scenario(s, "train").adSpend, 1000, "what is displayed");
  const { attempt } = submit(s, "train", { paidMediaCAC: "25" });
  assert.equal(attempt.results["finance.paid-media-cac.apply"], "correct");
  const q = begin(s, "pro");
  const answers = Object.fromEntries(Object.entries(calculate(q.snapshot)).map(([k, v]) => [k, String(round2(v))]));
  const pro = submit(s, "pro", answers);
  assert.equal(Object.values(pro.attempt.results).filter((r) => r === "correct").length, 5);
});
