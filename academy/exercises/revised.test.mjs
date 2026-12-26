import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./registry.mjs";
import { REVISED, wording } from "./revised.mjs";
import { SHOWN_STEPS } from "./shown.mjs";
import * as P from "../progress.mjs";
import { GENERATORS, LESSONS } from "../content/index.mjs";

const latest = (id) => EXERCISES[`${id}@${REVISED[id].from + 1}`];
const seeds = Array.from({ length: 200 }, (_, i) => i + 1);
const all = (ex) => JSON.stringify({ ...ex, raw: null });

test("every case of an exercise with exact figures is exact, and cases still vary", () => {
  for (const [id, { exact }] of Object.entries(REVISED)) {
    if (!exact) continue;
    const cases = seeds.map((s) => latest(id)(s));
    assert.ok(cases.every((c) => exact(c.raw)), id);
    assert.ok(new Set(cases.map((c) => JSON.stringify(c.raw))).size > 40, id + " repeats itself");
  }
});

test("a month computed without any rounding is right", () => {
  for (const seed of seeds) {
    const { raw: m, fields } = latest("fin.month")(seed);
    const unit = m.price - m.cost - m.shipping - (m.price * m.feeRate) / 100;
    const want = { contribution: m.orders * unit, result: m.orders * unit - m.fixed, breakEven: Math.ceil(m.fixed / unit - 1e-9) };
    for (const [key, value] of Object.entries(want)) assert.ok(Math.abs(fields.find((f) => f.key === key).expected - value) < 0.005, `${seed} ${key}`);
  }
});

test("the CPA correction shows a calculation that holds", () => {
  for (const seed of seeds) {
    const { steps } = latest("acq.chain")(seed);
    const [, cpc, rate, cpa] = steps[2].replaceAll(",", "").match(/€([\d.]+) ÷ ([\d.]+) = €([\d.]+)/).map(Number);
    assert.ok(Math.abs(cpc / rate - cpa) <= 0.0051, steps[2]);
  }
});

test("only the wording of the other exercises changes", () => {
  assert.equal(wording("1 points, 11 points, 0.1 points, −1 percentage points"), "1 point, 11 points, 0.1 points, −1 percentage point");
  assert.equal(wording("a 80% margin, a 8% fee, a 18% rate, a 25% rate, a 1.8% rate"), "an 80% margin, an 8% fee, an 18% rate, a 25% rate, a 1.8% rate");
  for (const [id, { from, exact }] of Object.entries(REVISED))
    for (const seed of seeds) {
      const now = latest(id)(seed);
      assert.doesNotMatch(all(now), /(?<![\d.,])1 (?:percentage points|points|orders|conversions)\b|\ba 8\d?%|\bp = 0(?![.\d])/);
      if (exact) continue;
      const before = EXERCISES[`${id}@${from}`](seed);
      assert.deepEqual(now.fields.map((f) => f.expected), before.fields.map((f) => f.expected));
      assert.deepEqual(now.raw, before.raw);
    }
});

test("lessons serve the latest version", () => {
  const served = new Map(LESSONS.flatMap((l) => l.exercises ?? []).map((e) => [e.generator.id, e.generator.version]));
  for (const [id, { from }] of Object.entries({ ...REVISED, ...SHOWN_STEPS })) assert.equal(served.get(id), from + 1, id);
});

const grade = (lesson, item, seed, change) => {
  const s = P.initial();
  const p = P.beginItem(s, lesson, item, { seed });
  const answers = Object.fromEntries(p.snapshot.fields.map((f) => [f.key, String(f.type === "choice" ? f.expected : change(f))]));
  return P.submitItem(s, P.slotOf(lesson, item), answers).items;
};
test("one cent of rounding is accepted, two are not, and whole numbers stay strict", () => {
  const cent = (n) => (f) => (f.decimals === 2 ? (f.expected + n / 100).toFixed(2) : f.expected);
  assert.ok(grade("fin.contribution", "contribution", 3, cent(1)).every((i) => i.status === "correct"));
  assert.ok(grade("fin.contribution", "contribution", 3, cent(2)).every((i) => i.status === "incorrect"));
  assert.ok(grade("fin.break-even", "break-even", 3, (f) => f.expected - 1).every((i) => i.status === "incorrect"));
  // A share between 0 and 1: one hundredth is a different answer.
  assert.ok(grade("math.ratios", "share", 3, cent(1)).every((i) => i.status === "incorrect"));
});

test("an answer in whole things is whole: no half regions", () => {
  for (const e of LESSONS.flatMap((l) => l.exercises ?? []))
    for (const seed of seeds) {
      const make = GENERATORS[`${e.generator.id}@${e.generator.version}`];
      for (const f of make(seed).fields ?? []) if (f.type !== "choice" && f.decimals === 0) assert.ok(Math.abs(f.expected - Math.round(f.expected)) < 1e-9, `${e.generator.id} ${seed}: ${f.label} ${f.expected}`);
    }
});
