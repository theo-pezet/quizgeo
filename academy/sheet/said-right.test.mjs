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
