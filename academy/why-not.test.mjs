import test from "node:test";
import assert from "node:assert/strict";
import { WHY_NOT, whyNot } from "./why-not.mjs";
import { EXERCISES } from "./exercises/registry.mjs";
import { LESSONS } from "./content/index.mjs";
import { STEPS } from "./content/mission-quarter.mjs";
import * as P from "./progress.mjs";

const served = new Map(LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => [e.generator.id, { version: e.generator.version, lesson: l.id, item: e.id }])));
const make = (id) => EXERCISES[`${id}@${served.get(id).version}`] ?? STEPS[`${id}@${served.get(id).version}`];

test("every wrong option of these exercises has its own reason, and every reason is used", () => {
  for (const [id, reasons] of Object.entries(WHY_NOT)) {
    assert.ok(served.has(id), id);
    const used = new Set();
    for (let seed = 1; seed <= 300; seed++)
      for (const f of make(id)(seed).fields)
        if (f.type === "choice")
          f.options.forEach((option, i) => {
            if (i === f.expected) return;
            const reason = whyNot(id, option);
            assert.ok(reason, `${id}: no reason for “${option}”`);
            used.add(reason);
          });
    assert.deepEqual(reasons.filter(([, reason]) => !used.has(reason)), [], `${id}: reasons never shown`);
  }
});

test("the reason is about the option that was ticked, and is not shown for the right one", () => {
  for (const id of ["stat.ci", "exp.pvalues", "bud.cash-profit"]) {
    const { lesson, item } = served.get(id);
    for (const right of [true, false]) {
      const s = P.initial(), p = P.beginItem(s, lesson, item, { seed: 3 });
      const choice = p.snapshot.fields.find((f) => f.type === "choice"), ticked = right ? choice.expected : (choice.expected + 1) % choice.options.length;
      const { items } = P.submitItem(s, P.slotOf(lesson, item), Object.fromEntries(p.snapshot.fields.map((f) => [f.key, String(f === choice ? ticked : f.expected)])));
      assert.equal(items.find((i) => i.type === "choice").message, right ? null : whyNot(id, choice.options[ticked]));
    }
  }
  assert.equal(whyNot("no.such", "Yes"), null);
});
