import test from "node:test";
import assert from "node:assert/strict";
import { TYPICAL, typicalMistake } from "./typical-mistakes.mjs";
import { GENERATORS, LESSONS, exerciseFor, itemOf } from "./content/index.mjs";
import { beginItem, load, submitItem } from "./progress.mjs";

const numeric = (ex) => ex.fields.filter((f) => f.type !== "choice");
const versions = Object.keys(GENERATORS).map((ref) => ref.split("@")).filter(([id]) => TYPICAL[id]);
const round = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

test("every number exercise now recognises at least one classic mistake", () => {
  const silent = LESSONS.flatMap((l) => (l.exercises ?? []).map((x) => itemOf(l.id, x.id).ref)).filter((ref) => {
    const ex = exerciseFor({ ...ref, seed: 1 });
    return !ex.sheet && numeric(ex).length && !ex.diagnose && !TYPICAL[ref.id];
  });
  assert.deepEqual([...new Set(silent.map((ref) => ref.id))].sort(), []);
  for (const id of Object.keys(TYPICAL)) assert.ok(versions.some(([v]) => v === id), id + " exists");
});

test("each message belongs to a field, a real figure, and is shown for that figure only", () => {
  const seen = new Set();
  for (const [id, version] of versions) {
    for (let seed = 1; seed <= 60; seed++) {
      const ex = exerciseFor({ id, version, seed }), fields = numeric(ex);
      const want = Object.fromEntries(ex.fields.map((f) => [f.key, f.expected]));
      const known = TYPICAL[id](ex.raw ?? {}, want);
      for (const [key, list] of Object.entries(known)) {
        const f = fields.find((x) => x.key === key);
        assert.ok(f, `${id}@${version} has no number field ${key}`);
        assert.equal(typicalMistake(id, ex, ex.fields, key, f.expected), null, `${id}.${key}: the right answer is never a mistake`);
        list.forEach(([value, message], i) => {
          assert.ok(!Number.isNaN(value) && value !== undefined, `${id}@${version}.${key}[${i}] seed ${seed}: ${value}`);
          if (!Number.isFinite(value)) return; // a division by zero in this case: nobody can type it
          const typed = round(value, f.decimals);
          const said = typicalMistake(id, ex, ex.fields, key, typed);
          if (typed !== 0 && Math.abs(typed - f.expected) > 0.5 * 10 ** -f.decimals) assert.ok(said, `${id}.${key}[${i}] seed ${seed}`);
          if (said === message) seen.add(`${id}.${key}[${i}]`);
          assert.ok(message.length < 170 && /[.)?]$/.test(message), message);
        });
      }
    }
  }
  const all = versions.flatMap(([id, version]) => {
    const ex = exerciseFor({ id, version, seed: 1 });
    return Object.entries(TYPICAL[id](ex.raw ?? {}, Object.fromEntries(ex.fields.map((f) => [f.key, f.expected])))).flatMap(([key, list]) => list.map((_, i) => `${id}.${key}[${i}]`));
  });
  assert.deepEqual([...new Set(all)].filter((x) => !seen.has(x)), [], "a message nobody can ever read is dead text");
});

test("a classic mistake stays incorrect and is explained; the answer of another box too", () => {
  const say = (lessonId, itemId, answers) => {
    const s = load({}).state;
    beginItem(s, lessonId, itemId, { seed: 1 });
    return submitItem(s, `ex:${lessonId}/${itemId}`, answers).items;
  };
  const [gmr, rate] = say("fin.contribution", "contribution-rate", { gmr: "45", rate: "55" });
  assert.equal(gmr.status, "incorrect");
  assert.match(gmr.message, /share of the product cost/);
  assert.equal(rate.status, "incorrect");
  assert.match(rate.message, /another box: “Gross margin rate/);
  const rfm = exerciseFor({ id: "ana.rfm", version: 2, seed: 1 });
  assert.equal(typicalMistake("ana.rfm", rfm, rfm.fields, "r", 2), null, "a score of 1 to 3 equals another one by chance");
});
