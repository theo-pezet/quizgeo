// D-362 display-only editorial correction: frozen curriculum and fingerprint
// stay untouched; only the exact published activity version is displayed with
// the corrected function call.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { getFormsItem, buildFormsPlan } from "./forms-curriculum.mjs";
import { formsDisplayTasks } from "./forms-editorial.mjs";

const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];
const GUIDANCE = ["solution", "solutionNote", "hints", "concept", "example"];
function fingerprint(exercise) {
  const frozen = { ...exercise };
  for (const key of GUIDANCE) delete frozen[key];
  const facts = { ...frozen, model: undefined, scenarios: undefined, harness: undefined, plans: SEEDS.map((seed) => buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}

test("D-362: split display task says calls record while the frozen item and fingerprint stay intact", () => {
  const item = getFormsItem("atlas.forms-measure-split", 1);
  assert.equal(fingerprint(item), "4aa3b06604a20eb46181a1908b2953bb", "frozen fingerprint unchanged");
  assert.ok(item.tasks.some((task) => task.includes('records("ordered"')));
  const displayed = formsDisplayTasks(item);
  assert.equal(displayed.length, item.tasks.length);
  assert.ok(displayed.some((task) => task.includes('calls record("ordered", { version: … })')));
  assert.ok(displayed.every((task) => !task.includes('records("ordered"')));
  assert.deepEqual(displayed.filter((t) => !t.includes('calls record("ordered"')), item.tasks.filter((t) => !t.includes('records("ordered"')));

  const future = { ...item, version: 2 };
  assert.deepEqual(formsDisplayTasks(future), item.tasks, "a future version never inherits the v1 correction");
  const other = { ...item, id: "atlas.forms-measure-other" };
  assert.deepEqual(formsDisplayTasks(other), item.tasks, "no blind global replacement");
});
