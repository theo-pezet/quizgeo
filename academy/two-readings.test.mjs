// “156,800” means two things: it is asked again, never marked wrong.
import assert from "node:assert/strict";
import test from "node:test";
import { LESSONS, exerciseFor, itemOf } from "./content/index.mjs";
import { beginItem, load, submitItem } from "./progress.mjs";

const refs = LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => ({ l: l.id, e: e.id, ref: itemOf(l.id, e.id).ref })));
function answer({ l, e }, seed, key, typed) {
  const state = load({}).state;
  beginItem(state, l, e, { seed });
  const slot = `ex:${l}/${e}`;
  const answers = Object.fromEntries(state.pending[slot].snapshot.fields.map((f) => [f.key, f.key === key ? typed : String(f.expected)]));
  return { state, slot, result: submitItem(state, slot, answers) };
}

test("a right answer with a comma for the thousands is never graded wrong", () => {
  let asked = 0;
  for (const r of refs) for (const seed of [1, 3]) {
    const ex = exerciseFor({ ...r.ref, seed });
    if (ex.sheet) continue;
    for (const f of ex.fields) {
      if (f.type === "choice" || Math.abs(f.expected) < 1000) continue;
      const typed = f.expected.toLocaleString("en-GB", { maximumFractionDigits: 0 });
      const { state, slot, result } = answer(r, seed, f.key, typed);
      assert.ok(result.errors?.[f.key], `${r.ref.id} ${typed}`);
      assert.equal(state.attempts.length, 0, "nothing is recorded");
      assert.ok(state.pending[slot], "the exercise stays open");
      asked++;
    }
  }
  assert.ok(asked > 100, String(asked));
});

test("the message gives the two ways to write it", () => {
  const r = refs.find((x) => x.ref.id === "mission.quarter.cash");
  const field = exerciseFor({ ...r.ref, seed: 1 }).fields[0];
  const { result } = answer(r, 1, field.key, "€156,800");
  assert.equal(result.errors[field.key], "“156,800” can be read in two ways. Write 156800, or 156.800 with a dot for a decimal.");
});

test("a comma for the decimals is still read, with three of them too", () => {
  let three = 0;
  for (const r of refs) {
    const ex = exerciseFor({ ...r.ref, seed: 3 });
    if (ex.sheet) continue;
    for (const f of ex.fields) {
      if (f.type === "choice" || Math.abs(f.expected) >= 1000) continue;
      if (Math.abs(f.expected) >= 1) three++;
      for (const typed of [String(f.expected).replace(".", ","), f.expected.toFixed(Math.max(3, f.decimals)).replace(".", ",")]) {
        const { result } = answer(r, 3, f.key, typed);
        assert.equal(result.items?.find((i) => i.key === f.key).status, "correct", `${r.ref.id} ${typed}`);
      }
    }
  }
  assert.ok(three > 50);
});
