// A correction shows the calculation, and the calculation holds.
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./registry.mjs";
import { SHOWN_STEPS } from "./shown.mjs";
import * as P from "../progress.mjs";
import { LESSONS } from "../content/index.mjs";
import { STEPS as QBR } from "../content/mission-qbr.mjs";
import { STEPS as EXP } from "../content/mission-exp.mjs";

const seeds = Array.from({ length: 150 }, (_, i) => i + 1);

// "€375 ÷ €250 − 1 = 50%": the left side, calculated, gives the right side.
function calculations(step) {
  const out = [];
  for (const m of step.matchAll(/([€√(−\d][€√()\d.,%×÷+−\s]*?) = ([−€]*\d[\d,]*(?:\.\d+)?)(%| points?)?/g)) {
    if (!/[÷×+−]/.test(m[1].replace(/^[−€]+/, ""))) continue;
    const js = m[1].replace(/[€,]/g, "").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/√4/g, "2").replace(/\* (\d[\d.]*)%/g, "* ($1/100)").replace(/(\d[\d.]*)%(?= \*)/g, "($1/100)").replace(/%/g, "");
    if (!/^[-+*/().\d\s]+$/.test(js)) continue;
    let value;
    try { value = Function(`return (${js})`)(); } catch { continue; }
    out.push({ text: m[0], value, said: Number(m[2].replace(/[€,]/g, "").replace(/−/g, "-")) });
  }
  return out;
}
const holds = ({ value, said }) => [1, 100].some((k) => Math.abs(value * k - said) <= Math.max(0.0101, Math.abs(said) * 0.004));

test("the same cases and the same expected values, with more in the correction", () => {
  for (const [id, { from }] of Object.entries(SHOWN_STEPS))
    for (const seed of seeds) {
      const now = EXERCISES[`${id}@${from + 1}`](seed), before = EXERCISES[`${id}@${from}`](seed);
      const rest = ({ id: _id, steps: _steps, diagnose: _d, follow: _f, ...x }) => x;
      assert.deepEqual(rest(now), rest(before), id);
      assert.doesNotMatch(now.steps.join(" "), /undefined|NaN|Infinity|--|−-|-\d/, `${id} ${now.steps.join(" | ")}`);
    }
});

test("every calculation shown gives the result shown", () => {
  for (const [id, { from }] of Object.entries(SHOWN_STEPS)) {
    let seen = 0;
    for (const seed of seeds)
      for (const step of EXERCISES[`${id}@${from + 1}`](seed).steps)
        for (const c of calculations(step)) { seen++; assert.ok(holds(c), `${id} seed ${seed}: ${c.text} (${c.value})`); }
    assert.ok(seen >= seeds.length, `${id}: only ${seen} calculations read`);
  }
  for (const step of [QBR["mission.qbr.pnl@2"], QBR["mission.qbr.plans@2"], EXP["mission.exp.effects@3"], EXP["mission.exp.value@3"]].flatMap((make) => make().steps))
    for (const c of calculations(step)) assert.ok(holds(c), `${c.text} (${c.value})`);
});

test("the reader of calculations sees a wrong one", () => {
  assert.equal(calculations("Growth: €375 ÷ €250 − 1 = 40%").filter(holds).length, 0);
  assert.equal(calculations("Growth: €375 ÷ €250 − 1 = 50%").filter(holds).length, 1);
});

const place = (id) => LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => [l.id, e.id, e.generator.id])).find(([, , g]) => g === id);
function grade(id, seed, answersFor) {
  const s = P.initial(), [lesson, item] = place(id);
  const p = P.beginItem(s, lesson, item, { seed });
  const f = Object.fromEntries(p.snapshot.fields.map((x) => [x.key, x.expected]));
  return P.submitItem(s, P.slotOf(lesson, item), Object.fromEntries(Object.entries(answersFor(f, EXERCISES[`${p.generator.id}@${p.generator.version}`](seed).raw)).map(([k, v]) => [k, String(v)])));
}
const two = (x) => (Math.round(x * 100) / 100).toFixed(2);

test("starting from one's own rounded answers is accepted, and said", () => {
  const ways = {
    "exp.lift": (f) => ({ ...f, abs: two(f.b - f.a), rel: two(100 * (f.b / f.a - 1)) }),
    "exp.mde": (f, x) => ({ ...f, rel: two(f.mde / x.p) }),
    "exp.ztest": (f, x) => ({ ...f, z: two((100 * (x.k2 - x.k1)) / x.n / f.se) }),
    "stat.se": (f) => ({ ...f, se4: two(f.se / 2) }),
    "ana.regression": (f, x) => { const m = (a) => a.reduce((t, v) => t + v, 0) / a.length, a = two(m(x.ys) - f.b * m(x.xs)); return { ...f, a, pred: two(Number(a) + f.b * x.x0) }; },
  };
  for (const [id, way] of Object.entries(ways)) {
    let said = 0;
    for (const seed of seeds) {
      const { items } = grade(id, seed, way);
      assert.ok(items.every((i) => i.status === "correct"), `${id} ${seed} ${JSON.stringify(items.filter((i) => i.status !== "correct"))}`);
      said += items.filter((i) => /^Accepted: you started from your rounded answers/.test(i.message ?? "")).length;
    }
    if (id !== "stat.se") assert.ok(said > 0, id);
  }
});

test("a wrong first answer does not carry the next one, and a wrong method stays wrong", () => {
  const status = (r) => Object.fromEntries(r.items.map((i) => [i.key, i.status]));
  for (const seed of seeds.slice(0, 40)) {
    const wrongRate = status(grade("exp.lift", seed, (f) => ({ ...f, b: two(f.b + 1), abs: two(f.b + 1 - f.a), rel: two(100 * ((f.b + 1) / f.a - 1)) })));
    assert.deepEqual([wrongRate.b, wrongRate.abs, wrongRate.rel], ["incorrect", "incorrect", "incorrect"]);
    const other = status(grade("exp.lift", seed, (f) => ({ ...f, rel: two(100 * (1 - f.a / f.b) + 0.5) })));
    assert.equal(other.rel, "incorrect");
  }
});
