// Several questions in a row are shown one by one, without a word changed.
import assert from "node:assert/strict";
import test from "node:test";
import { questionLines } from "./lessons-ui.mjs";
import { LESSONS } from "./content/index.mjs";
import { EXERCISES } from "./exercises/registry.mjs";

test("one line for each question, and the advice that follows on its own line", () => {
  assert.deepEqual(questionLines("How much? Which one? Round to a whole number."), ["How much?", "Which one?", "Round to a whole number."]);
  assert.deepEqual(questionLines("What is the margin?"), ["What is the margin?"]);
  assert.deepEqual(questionLines("Compute the rate. Then the total."), ["Compute the rate. Then the total."]);
  assert.deepEqual(questionLines("They ask: “Is it good? We hope so.” What do you say? Give a number."), ["They ask: “Is it good? We hope so.” What do you say?", "Give a number."]);
});

test("every published question keeps all its words", () => {
  let several = 0;
  for (const generate of Object.values(EXERCISES)) for (const seed of [1, 2, 3]) {
    const { question } = generate(seed), lines = questionLines(question);
    assert.equal(lines.join(" "), question);
    assert.ok(lines.every((l) => l.length > 6), question);
    several += lines.length > 1;
  }
  for (const c of LESSONS.flatMap((l) => l.checks ?? [])) assert.equal(questionLines(c.question).join(" "), c.question);
  assert.ok(several > 100, String(several));
});
