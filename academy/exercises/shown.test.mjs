// A correction shows the calculation, and the calculation holds.
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./registry.mjs";
import { SHOWN_STEPS } from "./shown.mjs";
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
      const rest = ({ id: _id, steps: _steps, diagnose: _d, ...x }) => x;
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
