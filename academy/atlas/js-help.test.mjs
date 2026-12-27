// The messages come from the real engine, so a change there is noticed here.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import { closest, errorFrom, isHidden, jsHelp, namesIn } from "./js-help.mjs";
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
  ["const names = new Set([1]);", /items\.filter/],
  ["const now = new Date();", /no calendar here/],
  ["const now = Date.now();", /no calendar here/],
  ['const sent = new FormData(form);', /value of each field/],
  ['const e = new Event("click");', /only what the brief/],
  ['$("#limit");', /jQuery/],
  ['confirm("Sure?");', /Put a button/],
  ["const copy = structuredClone([1]);", /items\.slice/],
  ["const a = 0 ?? 5;", /empty text cannot happen, write \|\|/],
  ["function f(a = 1) { return a; }", /start of the function/],
  ["const [first] = [1, 2];", /by its position/],
  ["const { price } = { price: 1 };", /by its name/],
  ["const top = 1;", /already taken.*topValue/],
  ["const a = { n: 1 };\nconst b = { ...a, n: 2 };", /write its names again/],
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
  ['document.addEventListener("DOMContentLoaded", function () {\n  console.log(1);\n});', /already there/],
  ["window.onload = function () {\n  console.log(1);\n};", /already there/],
  ['window.addEventListener("load", () => {\n  console.log(1);\n});', /already there/],
  ['document.querySelector("#status").ariaInvalid = "true";', /setAttribute\("aria-invalid"/],
  ['window.scrollTo(0, 0);', /not available here/],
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

test("mistakes that had no advice, or a wrong one, have theirs", async () => {
  for (const [code, expected] of [
    ['console.log("a")) ;', /one \) too many/],
    ["if (1) { console.log(1); } }", /one } too many/],
    ["if 3 > 2 { console.log(1); }", /condition goes in parentheses/],
    ["for (let i = 0, i < 3, i++) { }", /separated by ;/],
    ["for i in range(3) { }", /for \(const item of items\)/],
    ["const f = function { return 1; };", /even with nothing inside/],
    ["function (a) { return a; }", /a name/],
    ["const items = [1, 2 3];", /missing comma/],
    ['const o = { price: 24 name: "x" };', /comma separates two pairs/],
    ["const o = { price; 24 };", /name: value/],
    ['const o = { "price" = 24 };', /colon/],
    ["const items = {};\nitems.push(2);", /\.push\(\) works on an array/],
    ["const n = 5;\nn.toUpperCase();", /works on a text/],
    ['"5".toFixed(2);', /works on a number/],
    ["for (const x of {}) { }", /goes through an array/],
    ["let x = null;\nx.name;", /is null: it is empty/],
    ['document.getElementById("#status").textContent = "a";', /without #/],
    ['document.querySelector("#status").textcontent.trim();', /mean textContent\?/],
    ["window.scroll();", /window is not available/],
    ['alert("a");', /console\.log/],
    ['print("a");', /console\.log/],
    ["const n = None;", /write null/],
    ["const ok = True;", /small letters/],
    ["function f() { return 1; }\n}\nreturn 3;", /} too many/],
    ["return 3;", /inside a function/],
    ["const f = (a) = > a;", /no space inside/],
    ["const x;", /value at once/],
    ["let 2x = 3;", /start with a digit/],
    ["let my-name = 3;", /cannot contain -/],
    ["let class = 3;", /“class” is a word/],
    ["const a = 1 + ;", /value is missing just before ;/],
    ["const a = 5 const b = 6;", /Two instructions/],
    ["if (1) { } else (2) { }", /else has no condition/],
    ["if (1) { } elseif (2) { }", /in two words/],
    ["while (true) { }", /never ended/],
    ["function f() { return f(); }\nf();", /calls itself/],
    ['JSON.parse("");', /not JSON/],
    ["JSON.parse(undefined);", /not JSON/],
    ["const a = [1].map(function (x) { return x );", /add } before/],
    ["const a = 3;\nif (a = 3) { }", /===/],
    ["const b = 1 === 1 ? 2;", /two answers/],
    ["try { }", /add catch/],
    ["# comment", /starts with \/\//],
    ["Math.flor(3.2);", /mean Math\.floor\?/],
    ["Math.average(3);", /Math\.average is not available/],
  ]) assert.match(await help(code), expected, code);
});

test("an error kept as text finds its parts again", () => {
  assert.deepEqual(errorFrom("TypeError: not a function (line 3, column 4)"), { name: "TypeError", message: "not a function", line: 3 });
  assert.deepEqual(errorFrom("TimeoutError: Execution exceeded the 1000 ms limit."), { name: "TimeoutError", message: "Execution exceeded the 1000 ms limit.", line: null });
  for (const other of ["", null, undefined, "expected 3"]) assert.equal(errorFrom(other), null);
});

test("mistakes of the pages with a server, a memory and lists get their own advice", async () => {
  for (const [code, expected] of [
    ["async function a() {}", /async and await do not work/],
    ['const d = await askServer("/products");', /async and await do not work/],
    ['fetch("/products");', /no real server/],
    ["setTimeout(function () {}, 100);", /no clock/],
    ['localStorage.setItem("a", "b");', /functions given in the brief/],
    ["function ask() {}\nask().then(function () {});", /gives nothing back/],
    ["const data = {};\nfor (const p of data.products) { }", /value after “of” is undefined/],
    ["const data = null;\nfor (const p of data) { }", /null: it is empty/],
    ["Object.keys(null);", /no names to read/],
    ['document.querySelector("#status").textContent("a");', /textContent is a value/],
    ["const a = [1];\na.length();", /without \( \)/],
    ['"abc".contains("a");', /\.includes/],
    ["const a = [1];\na.add(2);", /\.push/],
    ['document.querySelector("#status").classList.toggel("x");', /mean toggle\?/],
  ]) assert.match(await help(code), expected, code);
  const data = "function askServer(path, answer) { answer(200, []); }\naskServer(\"/products\", function (data) {\n  for (const p of data) { }\n});";
  assert.match(await help(data), /status, then data/);
});

test("a name created inside a function is told apart from a missing one", () => {
  assert.equal(isHidden("(function () {\n  function check(a) { return a; }\n})();", "check"), true);
  assert.equal(isHidden("if (true) {\n  const total = 1;\n}", "total"), true);
  assert.equal(isHidden('// function check\nconst a = "const check";\ncheck(1);', "check"), false);
});

test("Modules 2 and 3: a missing tool is named without the engine's jargon", () => {
  const said = (api, hint) => jsHelp("x;", { message: `Unsupported API: ${api} is not available in this isolated prototype.${hint}`, line: 1 });
  assert.equal(said("document.getElementById", " Use document.querySelector('#id') instead."), 'document.getElementById is not available in this lesson. Write document.querySelector("#id"), with a # before the id.');
  assert.equal(said("Element.innerHTML", " Use textContent."), ".innerHTML is not available in this lesson. Use textContent.");
  assert.equal(said("document.write", ""), "document.write is not available in this lesson.");
});
