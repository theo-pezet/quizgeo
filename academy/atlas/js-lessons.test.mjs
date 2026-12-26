import { test } from "node:test";
import assert from "node:assert/strict";
import { checkTools, getLesson, isLessonPage, centAdvice, lessonDifferences, lessonParagraphs, lessonStatus } from "./js-lessons.mjs";
import { ATLAS_JS_MODULE2_WORK_ITEMS, evaluateAtlasJsCurriculumScenario, getAtlasJsCurriculumPlan } from "./js-curriculum.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS } from "./js-dom-curriculum.mjs";
import { describeAtlasSessionSlot } from "../labs-atlas.mjs";

test("every Module 2 and 3 exercise has its page, and nothing else does", () => {
  for (const { id, title } of [...ATLAS_JS_MODULE2_WORK_ITEMS, ...ATLAS_JS_DOM_WORK_ITEMS]) {
    assert.equal(isLessonPage("atlas:lesson:" + id), true);
    assert.equal(describeAtlasSessionSlot("atlas:lesson:" + id), "ATLAS · " + title);
  }
  for (const page of ["atlas:lesson:", "atlas:lesson:atlas.forms-reading", "atlas:js", "atlas:lesson:constructor", null]) assert.equal(isLessonPage(page), false);
});

test("a home page status counts only the current version of an exercise", () => {
  const { item } = getLesson("atlas.js-conditions");
  const attempt = (over) => ({ activityId: item.id, evaluationRef: item.evaluationRef, status: "passed", assistance: "independent", ...over });
  assert.equal(lessonStatus(item, [], false), "New");
  assert.equal(lessonStatus(item, [], true), "Draft");
  assert.equal(lessonStatus(item, [attempt({ status: "failed" })], true), "Started");
  assert.equal(lessonStatus(item, [attempt({ assistance: "with-help" })], true), "Passed with guidance");
  // An earlier pass without help is not lost by a later one with help.
  assert.equal(lessonStatus(item, [attempt(), attempt({ assistance: "with-help" })], true), "Passed on your own");
  assert.equal(lessonStatus(item, [attempt({ evaluationRef: "atlas:atlas.js-conditions@2" })], false), "New");
  assert.equal(lessonStatus(item, [attempt({ activityId: "atlas.js-functions" })], false), "New");
});

test("differences keep every element and the text of the page", () => {
  const explanation = 'Test failed - #cart-total: expected text "Total: 40 €", obtained "a; b."; #cart classes: expected "cart filled", obtained "cart empty".';
  assert.deepEqual(lessonDifferences({ reasonCode: "value-mismatch", explanation }), [
    '#cart-total: expected text "Total: 40 €", obtained "a; b."',
    '#cart classes: expected "cart filled", obtained "cart empty"',
  ]);
  const plan = getAtlasJsCurriculumPlan("atlas.js-conditions");
  const thrown = evaluateAtlasJsCurriculumScenario(plan.item, plan.scenarios[0], {
    type: "result",
    result: { kind: "evaluation", status: "error", validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null }, error: { name: "TypeError", message: "x is not a function", line: 2, column: 1 } },
  });
  assert.equal(thrown.reasonCode, "runtime-error");
  assert.doesNotMatch(lessonDifferences(thrown)[0], /^Test failed/);
});

test("a lesson is cut into short paragraphs without losing a word", () => {
  assert.deepEqual(lessonParagraphs("One a.b. Two? Three. four, still three. Five."), ["One a.b. Two?", "Three. four, still three. Five."]);
  for (const id of ["atlas.js-functions", "atlas.js-dom-updating", "atlas.js-dom-events"]) {
    const { explanation } = getLesson(id).item;
    const parts = lessonParagraphs(explanation);
    assert.equal(parts.join(" "), explanation);
    assert.ok(parts.length > 1);
  }
});

test("an amount one cent away, or not rounded, says where the cent comes from", () => {
  assert.match(centAdvice("147.82 (number)", "147.83 (number)"), /One cent away/);
  assert.match(centAdvice("22.28", "22.275"), /not rounded/);
  for (const [want, got] of [["86.4", "86.4"], ["86.4", "96"], ["9.9", "0"], ["\"a\"", "\"b\""], ["true", "false"], ["100", "undefined"], ["12", "error (TypeError)"]]) assert.equal(centAdvice(want, got), "", `${want} ${got}`);
});

test("the project shows the tools its data check needs, on another object", () => {
  const { item } = getLesson("atlas.js-order-engine");
  const tools = checkTools(item.id);
  // Every tool used by the solution, and shown by no earlier exercise, is there.
  const earlier = ATLAS_JS_MODULE2_WORK_ITEMS.filter((x) => x.kind !== "project").map((x) => x.explanation + x.guidedExample.code).join("");
  for (const word of ["typeof", "isFinite", "Array.isArray", "=== null"]) {
    assert.ok(item.solutionCode.includes(word) && !earlier.includes(word), word);
    assert.ok(tools.rows.some(([code]) => code.includes(word)) && tools.code.includes(word), word);
  }
  // The example really prints what the page says.
  const printed = [];
  new Function("console", tools.code)({ log: (...values) => printed.push(values.join(" ")) });
  assert.deepEqual(printed, [tools.output]);
  // It does not give the answer.
  assert.ok(!/order|items|customer|quantity|price/.test(tools.code));
  assert.equal(checkTools("atlas.js-functions"), null);
  assert.equal(checkTools("constructor"), null);
});
