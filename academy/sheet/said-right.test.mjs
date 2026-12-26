// What a wrong cell is told, on slips where the message was missing or wrong.
import assert from "node:assert/strict";
import test from "node:test";
import { SHEET_SOLUTIONS } from "../exercises/tables-sheet.mjs";
import { LESSONS, exerciseFor, itemOf } from "../content/index.mjs";
import { gradeSheet } from "./grade.mjs";

const all = LESSONS.flatMap((l) => (l.exercises ?? []).map((e) => itemOf(l.id, e.id).ref));
function told(name, key, change) {
  const id = "sheet." + name, ex = exerciseFor({ ...all.find((r) => r.id === id), seed: 3 });
  const right = SHEET_SOLUTIONS[id] ?? SHEET_SOLUTIONS[name], field = ex.fields.find((f) => f.key === key);
  const { items, errors } = gradeSheet(ex.sheet, ex.fields, { ...right, [key]: change(right[key], field) });
  if (errors) return errors[key];
  const item = items.find((i) => i.key === key);
  assert.equal(item.status, "incorrect");
  return item.message;
}

test("the list to blame is the one that ends on an empty cell", () => {
  assert.match(told("margin-report", "D2", (f) => f.replace("$H$2:$H$5", "$H$2:$H$6")), /H2:H6 does not cover the right cells\. Use H2:H5\./);
  assert.match(told("margin-report", "D2", (f) => f.replace("$G$2:$G$5", "$G$2:$G$6")), /G2:G6 does not cover the right cells\. Use G2:G5\./);
});

test("COUNT and COUNTA: two ends without a colon, or a list that leaves the sheet", () => {
  assert.match(told("text-amounts", "E3", () => "=COUNTA(B2;B10)"), /only reads B2 and B10.*B2:B10/);
  assert.match(told("text-amounts", "E4", () => "=COUNT(B2,B10)"), /only reads B2 and B10.*B2:B10/);
  const outside = told("text-amounts", "E3", () => "=COUNTA(B2:B11)");
  assert.match(outside, /outside the sheet/);
  assert.match(outside, /Use B2:B10/);
});

test("typed answers: a number with commas is a number, a word is a text", () => {
  assert.match(told("first-budget", "B8", (_, f) => f.expected.toLocaleString("en-US")), /The number is right, but it is typed in/);
  assert.match(told("first-budget", "B8", () => "abc"), /This is a text, not a formula/);
  assert.match(told("first-budget", "B8", () => "12"), /This is a typed number/);
});

test("a percent sign after a cell gets the way to write it here", () => {
  assert.match(told("bands", "D2", () => "=B2*(1-C2%)"), /After a cell, divide by 100: C2\/100/);
});

test("a ROUND in the middle of the work is named", async () => {
  const { withoutRound } = await import("./repair.mjs");
  assert.equal(withoutRound("=ROUND(B2*(C2+1), 2)+round(SUM(B2:B4))"), "=(B2*(C2+1))+(SUM(B2:B4))");
  assert.equal(withoutRound("=ROUND(ROUND(B2,1);2)"), "=((B2))");
  const { EXERCISES } = await import("../exercises/registry.mjs");
  const { gradeSheet } = await import("./grade.mjs");
  const { SHEET_SOLUTIONS: BUDGET } = await import("../exercises/budget-sheet.mjs");
  const { SHEET_SOLUTIONS: STATS } = await import("../exercises/stats-sheet.mjs");
  for (const [id, solution] of [["sheet.forecast", BUDGET["sheet.forecast"]], ["sheet.stats-spread", STATS["sheet.stats-spread"]], ["sheet.stats-compare", STATS["sheet.stats-compare"]]]) {
    const key = Object.keys(EXERCISES).find((k) => k === id || k.startsWith(id + "@"));
    const ex = (EXERCISES[key].generate ?? EXERCISES[key])(7);
    const typed = Object.fromEntries(Object.entries(solution).map(([k, f]) => [k, `=ROUND(${f.slice(1)},1)`]));
    const { items } = gradeSheet(ex.sheet, ex.fields, typed), wrong = items.filter((i) => i.status !== "correct");
    assert.ok(wrong.length, id);
    for (const i of wrong) assert.match(i.message, /ROUND removes decimals|Fix (?:it|them) first/, `${id} ${i.key}: ${i.message}`);
    assert.ok(wrong.some((i) => /ROUND removes decimals/.test(i.message)), id);
  }
});
