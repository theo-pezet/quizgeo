// Version 2 of the choice exercises: other wordings, nothing else.
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES } from "./registry.mjs";
import { OPTIONS_V2 } from "./options-v2.mjs";
import { LESSONS } from "../content/index.mjs";

const SEEDS = Array.from({ length: 80 }, (_, i) => i + 1);

test("version 2 changes the options only, and every wording is used", () => {
  for (const [id, change] of Object.entries(OPTIONS_V2)) {
    const met = new Set();
    for (const seed of SEEDS) {
      const { diagnose: _a, fields: before, id: idBefore, ...v1 } = EXERCISES[`${id}@1`](seed);
      const { diagnose: _b, fields: after, id: idAfter, ...v2 } = EXERCISES[`${id}@2`](seed);
      assert.deepEqual(v2, v1, id);
      assert.notEqual(idAfter, idBefore, id);
      assert.deepEqual(after.map(({ options, ...f }) => f), before.map(({ options, ...f }) => f), id);
      for (const f of before) f.options?.forEach((o) => met.add(o));
      for (const f of after) if (f.options) assert.equal(new Set(f.options).size, f.options.length, id);
    }
    if (typeof change === "object") for (const text of Object.keys(change)) assert.ok(met.has(text), `${id}: “${text}” is a version 1 option`);
  }
});

test("in lessons, the longest option is not a good guess", () => {
  let all = 0, longest = 0;
  for (const e of LESSONS.flatMap((l) => (l.kind ? [] : l.exercises ?? []))) {
    const make = EXERCISES[`${e.generator.id}@${e.generator.version}`];
    if (!make) continue;
    const share = SEEDS.flatMap((seed) => make(seed).fields.filter((f) => f.options?.length > 2)
      .map((f) => (f.options.every((o, i) => i === f.expected || o.length < f.options[f.expected].length) ? 1 : 0)));
    if (!share.length) continue;
    all++;
    longest += share.reduce((a, b) => a + b, 0) / share.length;
  }
  assert.ok(all > 40, `${all} exercises`);
  assert.ok(longest / all < 0.4, `longest: ${longest.toFixed(1)} of ${all}`);
});
