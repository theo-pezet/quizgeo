// QuickJS runs the learner's code; browsers run it afterwards. Where the two
// gave different answers without a word, the Runner now follows Chrome, or says
// why it stops (forms-guest.mjs, BROWSER_RULES_CODE). Node has Chrome's engine:
// the reference here is Node itself.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";

const runner = await createNodeFormsRunner();
const document = C.getFormsItem("atlas.forms-list-sorting").document;
const run = async (code) => (await runner.evaluateForm({ code, document, actions: [], observeIds: [] })).result;
const said = async (code) => { const r = await run(code); assert.equal(r.status, "ok", r.validation?.message ?? r.error?.message); return r.console.map((line) => line.args[0].value); };
// The same text, run here and there.
const same = async (expressions) => {
  for (let i = 0; i < expressions.length; i += 20) {
    const part = expressions.slice(i, i + 20);
    assert.deepEqual(await said(part.map((e) => `console.log(String(${e}));`).join("\n")), part.map((e) => String((0, eval)(`(${e})`))));
  }
};
let seed = 11;
const pick = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return Math.floor((seed / 4294967296) * n); }; // imul: a plain product loses its last bits and soon repeats itself

test("a sort gives the order of Chrome, equal items included", async () => {
  const rules = ["(a, b) => a.p - b.p", "(a, b) => b.p - a.p", "(a, b) => (a.p > b.p ? 1 : -1)", "(a, b) => (a.p < b.p ? -1 : 1)", "(a, b) => (a.p > b.p ? 1 : 0)", "() => 1", "() => -1", "() => undefined", "(a, b) => String(a.p - b.p)"];
  const cases = Array.from({ length: 160 }, (_, k) => `${JSON.stringify(Array.from({ length: pick(9) }, (_, n) => ({ n, p: pick(4) })))}.${k % 4 ? "sort" : "toSorted"}(${rules[k % rules.length]}).map((x) => x.n).join("")`);
  await same([...cases, "[10, 9, 1].sort().join()", "[3, undefined, 1].sort((a, b) => a - b).join()", '["b", "a"].sort((a, b) => a - b).join()', "Array.from({ length: 90 }, (_, i) => (i * 37) % 90).sort((a, b) => a - b).join()"]);
});

test("a sort sorts the list itself, and toSorted does not", async () => {
  assert.deepEqual(await said("const a = [2, 1];\nconst b = a.sort((x, y) => x - y);\nconsole.log(a === b);\nconsole.log(a.join());\nconst c = a.toSorted((x, y) => y - x);\nconsole.log(a.join() + ' ' + c.join());"), [true, "1,2", "1,2 2,1"]);
});

test("true or false in a sort is stopped, with the line and the reason", async () => {
  for (const rule of ["a.price > b.price", "a.price < b.price"]) {
    for (const size of [2, 80]) {
      const { status, error } = await run(`const list = Array.from({ length: ${size} }, (_, i) => ({ price: i }));\nlist\n  .sort((a, b) => ${rule});`);
      assert.equal(status, "error");
      assert.match(error.message, /must return a number, not true or false.*a\.price - b\.price.*Chrome leaves the list/);
      assert.ok(error.line >= 2 && error.line <= 3, `line ${error.line}`);
    }
  }
  // It is the published sorting exercise that accepted it.
  const item = C.getFormsItem("atlas.forms-list-sorting"), wrong = item.solution.replace("return a.price - b.price;", "return a.price > b.price;");
  assert.notEqual(wrong, item.solution);
  const observations = [];
  for (const s of C.buildFormsPlan(item, 7)) observations.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: wrong, document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
  assert.equal(C.gradeForms(item, 7, observations).passed, false);
});

test("texts are compared as a reader does", async () => {
  const letters = "aAbBzZeEéÉèêëçÇnñoöœßu 019-'.,€";
  const word = () => Array.from({ length: 1 + pick(4) }, () => letters[pick(letters.length)]).join("");
  const options = ["", ", 'en', { sensitivity: 'base' }", ", 'en', { sensitivity: 'accent' }", ", undefined, { numeric: true }"];
  await same(Array.from({ length: 300 }, (_, k) => { const a = word(), b = k % 3 ? word() : a + word(); return `Math.sign(${JSON.stringify(a)}.localeCompare(${JSON.stringify(b)}${options[k % 4]}))`; }));
  await same(['["Zebra", "apple", "Étui", "Banana"].sort((a, b) => a.localeCompare(b)).join()', '["item 10", "item 9"].sort((a, b) => a.localeCompare(b, "en", { numeric: true })).join()']);
});

test("long numbers inside a text are compared to their last digit", async () => {
  const digits = (n) => Array.from({ length: n }, () => pick(10)).join("");
  const pairs = Array.from({ length: 200 }, (_, k) => {
    const start = ["", "ORD-", "#", "item "][k % 4], end = ["", "b", "-12"][k % 3], number = "0".repeat(k % 5 ? 0 : 2) + digits(1 + pick(16));
    const other = k % 2 ? number.slice(0, -1) + pick(10) : digits(1 + pick(16));
    return `Math.sign(${JSON.stringify(start + number + end)}.localeCompare(${JSON.stringify(start + other + end)}, "en", { numeric: true }))`;
  });
  await same(["Math.sign('ORD-20260004'.localeCompare('ORD-20260005', 'en', { numeric: true }))", "Math.sign('99999999'.localeCompare('100000000', 'en', { numeric: true }))", ...pairs]);
});

test("an amount is not left without its format in silence", async () => {
  const { status, error } = await run("console.log(1);\nconsole.log((1234.5).toLocaleString('en-GB'));");
  assert.deepEqual([status, error.name, error.line], ["error", "UnsupportedApiError", 2]);
  assert.match(error.message, /toFixed\(2\)/);
});
