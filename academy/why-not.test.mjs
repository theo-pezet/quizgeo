import test from "node:test";
import assert from "node:assert/strict";
import { WHY_NOT, whyNot } from "./why-not.mjs";
import { GENERATORS, LESSONS } from "./content/index.mjs";
import * as P from "./progress.mjs";

const served = new Map(LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => [e.generator.id, { version: e.generator.version, lesson: l.id, item: e.id }])));
const make = (id) => GENERATORS[`${id}@${served.get(id).version}`];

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

// The missions are fixed cases: nothing shuffles their options. In two of
// them the right answer was the first one at every step, and the longest.
test("in a mission, neither the place nor the length of an option gives the answer", () => {
  for (const mission of LESSONS.filter((l) => l.kind === "mission")) {
    const choices = mission.exercises.map((e) => make(e.generator.id)(1).fields.find((f) => f.type === "choice")).filter(Boolean);
    const places = new Set(choices.map((f) => f.expected));
    // With a single question in a mission, only the first place is refused.
    assert.ok(choices.length === 1 ? choices[0].expected > 0 : places.size > 1, `${mission.id}: always the option ${[...places]}`);
    const longest = choices.filter((f) => f.options.every((o, i) => i === f.expected || o.length < f.options[f.expected].length));
    assert.ok(longest.length <= 1, `${mission.id}: ${longest.map((f) => f.options[f.expected])}`);
    for (const e of mission.exercises.filter((e) => make(e.generator.id)(1).fields.some((f) => f.type === "choice"))) assert.ok(WHY_NOT[e.generator.id], e.generator.id);
  }
});
