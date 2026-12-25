// The messages come from the real engine, so a change there is noticed here.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import { closest, jsHelp, namesIn } from "./js-help.mjs";
import { validateSynchronousSource } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";

const runner = await createNodeFormsRunner();
const { document } = C.getFormsItem("atlas.forms-server-states");
async function help(code, extra) {
  const { result } = await runner.evaluateForm({ code, document, actions: [], observeIds: [] });
  assert.notEqual(result.status, "ok", code);
  return jsHelp(code, result.status === "out_of_scope" ? result.validation : result.error, extra);
}

const CASES = [
  ["const a = “hello”;", /straight ones/],
  ["const a = ‘x’;", /straight ones/],
  ["const\u00a0a = 1;", /special space/],
  ["const a = document.querySelector(#status);", /needs quotes/],
  ['const message = document.querySelector("#status");\nmesage.textContent = "a";', /mean message\?/],
  ["function show(total) {\n  console.log(totl);\n}", /mean total\?/],
  ['Document.querySelector("#status");', /mean document\?/],
  ["const a = hello;", /between quotes/],
  ["Const a = 1;", /mean const\?/],
  ["funtion f() {}", /mean function\?/],
  ["if (1) { } els { }", /mean else\?/],
  ["def f():\n  pass", /looks like Python/],
  ['const a = 1;\nconsole.log("n" a);', /side by side|parenthesis/],
  ['const a = "abc;\nconst b = 1;', /no quote ends it/],
  ['console.log("a";', /Count the \(/],
  ['if (true) {\n  console.log("a");', /no matching }/],
  ["const p = 1,5;", /1\.5/],
  ["const p = { a = 1 };", /colon/],
  ["let a = 1;\nlet a = 2;", /exists already/],
  ["const a = 1;\na = 2;", /with let/],
  ["const known = new Map();", /const known = {}/],
  ["const a = `x;", /no ` ends it/],
  ["const a = `x ${1 2}`;", /its own }/],
  ["const f = (a)\n  => a;", /same line/],
  ["const ok = /^a+$/.test(\"a\");", /text\.includes/],
  ["const { price } = { price: 1 };", /by its name/],
  ["for (const { price } of []) {}", /by its name/],
  ["function f(a = 1) {}", /default value/],
  ["switch (1) { }", /else if/],
  ["const a = [1];\na?.length;", /yourself/],
  ["if (true & false) {}", /write &&/],
  ["for (const k in {}) {}", /for \(const item of items\)/],
  ['throw new Error("x");', /without new/],
  ['document.querySelector("#stauts").textContent = "a";', /no such element/],
  ["const a = [];\na[0].price;", /does not exist/],
  ["const a = 1;\na();", /not a function/],
  ['document.querySelector("#status").addEventlistener("click", function () {});', /mean addEventListener\?/],
  ['const m = document.querySelector("#status");\nm.textcontent = "x";', /mean textContent\?/],
];
test("common beginner mistakes get a sentence that says what to do", async () => {
  for (const [code, expected] of CASES) assert.match(await help(code), expected, code);
});

test("Modules 2 and 3 keep the first contract, and say what to write instead", () => {
  const help2 = (code) => { const refused = validateSynchronousSource(code); assert.equal(refused.ok, false, code); return jsHelp(code, refused); };
  assert.match(help2("const f = (a) => a;"), /function \(a\)/);
  assert.match(help2("const a = `x`;"), /with \+/);
});

test("names of the shop's code are known, and an unclear error gets no invented cause", async () => {
  assert.match(await help("loadProdct(1);", ["loadProduct"]), /mean loadProduct\?/);
  assert.equal(jsHelp("a;", { message: "Something new", line: 1 }), "");
  assert.equal(jsHelp("", {}), "");
  assert.equal(closest("price", ["product", "total"]), null);
  assert.equal(closest("i", ["if", "of", "x1"]), null);
  assert.equal(closest("N", ["n", "total"]), "n");
  assert.deepEqual(namesIn("items.map((item, i) => i);\nitems.find(one => one);"), ["item", "i", "one"]);
});
