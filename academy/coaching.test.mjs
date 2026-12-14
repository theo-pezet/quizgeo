import assert from "node:assert/strict";
import test from "node:test";
import { generateCase, grade } from "./finance-engine.mjs";
import { coach } from "./coaching.mjs";
const data = generateCase(1);
function check(key, answer) {
  const item = grade(data, { [key]: answer }).items.find((i) => i.key === key);
  return coach(item, data);
}
test("CAC units, revenue confusion and correct answer", () => {
  assert.match(check("paidMediaCAC", "0,07"), /order/);
  assert.match(check("paidMediaCAC", "24.36"), /numerator/);
  assert.equal(check("paidMediaCAC", "15.04"), "");
});
test("percentage points and store revenue", () => {
  assert.match(check("grossMarginRate", "0.72"), /percentage points/);
  assert.match(check("roas", "6"), /other channels/);
  assert.equal(check("roas", ""), "");
});
