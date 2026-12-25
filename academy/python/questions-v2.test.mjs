// Reading questions, version 2: neither length nor place gives the answer away.
import test from "node:test";
import assert from "node:assert/strict";
import { EXERCISES, exerciseById } from "./content/index.mjs";
import { QUESTIONS_V2 } from "./content/questions-v2.mjs";
import { REFERENTIALS } from "./referentials.mjs";

const questions = EXERCISES.flatMap((e) => e.questions ?? []);

test("every rewritten question exists, and keeps its skill", () => {
  for (const [id, changed] of Object.entries(QUESTIONS_V2)) {
    const ex = exerciseById[id];
    assert.equal(ex.version, 2, id);
    assert.deepEqual(REFERENTIALS[`${id}@2`], REFERENTIALS[`${id}@1`], id);
    for (const [qid, options] of Object.entries(changed)) {
      const q = ex.questions.find((x) => x.id === qid);
      assert.ok(q, `${id} ${qid}`);
      assert.equal(options.length, 4, qid);
      assert.equal(q.options[q.answer], options[0], qid);
      assert.deepEqual([...q.options].sort(), [...options].sort(), qid);
    }
  }
});

test("the longest answer, or the second one, is not a good guess", () => {
  const longest = questions.filter((q) => q.options.every((o, i) => i === q.answer || o.length < q.options[q.answer].length));
  assert.ok(questions.length >= 60);
  assert.ok(longest.length / questions.length < 0.35, `longest: ${longest.length} of ${questions.length}`);
  for (const place of [0, 1, 2, 3]) {
    const n = questions.filter((q) => q.answer === place).length;
    assert.ok(n / questions.length < 0.4, `place ${place + 1}: ${n} of ${questions.length}`);
  }
});
