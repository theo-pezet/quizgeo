// atlas-js-sync-subset@2: arrow functions, template literals, { name } and
// ...list, in Modules 4 to 8 only. The new syntax must bring no new power.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import { OTHER_ANSWERS } from "../tests/atlas-other-answers.mjs";
import { JS_SYNC_SUBSET_V2_CONTRACT, validateSynchronousSource } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import * as C from "./forms-curriculum.mjs";
import { SHORTER } from "./forms-workspace.mjs";

const runner = await createNodeFormsRunner();
const v1 = (code) => validateSynchronousSource(code);
const v2 = (code) => validateSynchronousSource(code, { syntax: 2 });
// Compiles in the strict function wrapper of the Runner, without running it.
const compiles = (code) => { try { return Boolean(new Function(`"use strict";${code}`)); } catch { return false; } };

async function logged(code) {
  const { result } = await runner.evaluateForm({ code, document: C.FORMS_ITEMS[0].document, actions: [], observeIds: [] });
  assert.equal(result.status, "ok", `${code}\n${JSON.stringify(result.error ?? result.validation)}`);
  return result.console.map((entry) => entry.args.map((arg) => arg.value).join(" "));
}

test("the new forms run, and mean what they mean everywhere", async () => {
  const code = [
    "const add = (a, b) => a + b;", "const one = () => 1;", "const twice = x => x * 2;", "const box = (name) => ({ name, size: 2 });",
    "const early = (n) => { if (n > 1) { return \"many\"; } return \"few\"; };", "const curry = a => b => a - b;",
    "console.log(add(1, 2), one(), twice(4), box(\"tea\").name, early(3), curry(5)(2));",
    "const list = [3, 1, 2];", "console.log([...list, 9].length, Math.max(...list), [...list].sort((a, b) => a - b).join(\"\"), list.join(\"\"));",
    "console.log(`a${1 + 1}b${`c${list.map((x) => { return `${x}`; }).join(\"-\")}`}d`, `no value`, `\\`\\${x}\\\\`, `{}`, `${{ a: { b: 7 } }.a.b}`);",
    "console.log(`two", "lines ${list.length", "} end`);", "const after = `", "`", "console.log(after.length)",
  ].join("\n");
  assert.equal(v2(code).message.includes(JS_SYNC_SUBSET_V2_CONTRACT), true);
  assert.deepEqual(await logged(code), ["3 1 8 tea many 3", "4 3 123 312", "a2bc3-1-2d no value `${x}\\ {} 7", "two\nlines 3 end", "1"]);
  for (const [long, short] of SHORTER) for (const part of [long, short]) assert.equal(v2(`const products = [], show = products, name = 1, price = 2, total = 3; const x = ${part};`).ok, true, part);
});

test("without the option, the first contract refuses every new form", () => {
  for (const code of ["const f = (a) => a;", "const f = a => a;", "const t = `x`;", "const n = 1; const o = { n };", "const a = [...[1]];", "Math.max(...[1]);"]) {
    assert.equal(v1(code).ok, false, code);
    assert.equal(v2(code).ok, true, code);
  }
});

test("forbidden names stay forbidden inside the new forms", () => {
  for (const code of [
    "const f = () => eval;", "const f = async () => 1;", "const f = async x => x;", "const f = (a) => await a;", "const f = () => this;", "const f = () => arguments;",
    "const f = (eval) => 1;", "const f = (__atlas_x) => 1;", "const f = (a, a) => 1;", "const f = (a) => { const a = 1; };", "const f = ({ a }) => 1;", "const f = ([a]) => 1;", "const f = (a = 1) => a;", "const f = (...a) => a;",
    "const f = () => missing;", "const f = (a) => a; a;", "const t = `${globalThis}`;", "const t = `${missing}`;", "const t = `${`${window}`}`;", "const t = String`x`;", "const t = \"x\".constructor`return 1`;", "const o = { eval };", "const o = { __proto__ };", "const o = { constructor };",
    "const o = { missing };", "const o = { true };", "const o = { ...{} };", "const a = [...missing];", "const a = ({})[`constructor`];", "const a = (() => 1).constructor;", "const f = () => 1.constructor;",
    "const t = `\\u0041`;", "const t = `\\x41`;", "const t = `\\0`;", "const t = `x", "const t = `${1`;", "const t = `${}`;", "const t = `${1 2}`;", "const t = `${1;2}`;", "const f = (a)\n=> a;", "() => {} = 1;", "=> 1;", "const a = 1 ...[2];", "1 => 1;", "(1) => 1;", "((a)) => 1;",
  ]) assert.equal(v2(code).ok, false, code);
});

test("nesting and size stay bounded", () => {
  assert.equal(v2(`const f = ${"a => ".repeat(200)}1;`).code, "code-too-large");
  assert.equal(v2(`const f = ${"`${".repeat(200)}1${"}`".repeat(200)};`).code, "code-too-large");
  const started = Date.now();
  v2(`const f = ${"(".repeat(1500)}a${")".repeat(1500)};`);
  v2("(a),".repeat(2900));
  assert.ok(Date.now() - started < 1000);
});

test("arrow functions do not give back Function, eval or the bridge", async () => {
  assert.deepEqual(await logged([
    "const f = () => 1;", "const key = \"constr\" + \"uctor\";", "console.log(typeof f[key], typeof (function () {})[key], typeof f[\"proto\" + \"type\"]);",
    "let out = \"\"; try { out = f[key](\"return 1\")(); } catch (error) { out = \"stopped\"; }", "console.log(out, typeof String[key], typeof `x`[key][key]);",
  ].join("\n")), ["undefined undefined undefined", "stopped undefined undefined"]);
});

// The validator and the engine must cut a template at the same places: if they
// did not, code could pass for text. `leak` stands for such code: it is unknown,
// so an accepted source never contains it outside a text.
test("random templates: what is accepted compiles, and never hides code", () => {
  let state = 20261225;
  const next = (n) => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return Math.floor((state / 2 ** 32) * n); };
  const PIECES = ["`", "`", "${", "}", "{", "leak()", "1", "+", "\\", "\\`", "\\$", "$", "\n", "'", "\"", "//", "/*", "*/", "(", ")", "=>", "x", ",", "...", "[", "]", ":", ";", " ", "x => ", "() => ", "{ x }"];
  const text = () => ["a", " ", "\\`", "\\${", "$", "{", "}", "'", "\"", "//", "/*", "leak()", "\n"][next(13)];
  const value = (depth) => (depth > 3 ? "1" : [() => "1", () => "x", () => `(${value(depth + 1)})`, () => `{ x }`.replace(/^/, "(").concat(")"), () => `((x) => ${value(depth + 1)})(1)`, () => `(() => { return ${value(depth + 1)}; })()`, () => `[...[${value(depth + 1)}]]`, () => template(depth + 1), () => `{ a: ${value(depth + 1)} }.a`][next(9)]());
  const template = (depth) => { let out = "`"; for (let i = next(4); i > 0; i--) out += next(2) ? text() : `\${${value(depth)}}`; return `${out}\``; };
  let accepted = 0;
  for (let run = 0; run < 12000; run++) {
    let code = `const x = 1; const t = ${template(0)};`;
    for (let edits = next(3); edits > 0; edits--) {
      const at = 21 + next(code.length - 20);
      code = code.slice(0, at) + (next(2) ? PIECES[next(PIECES.length)] : "") + code.slice(at + next(2));
    }
    if (!v2(code).ok) continue;
    accepted++;
    assert.ok(compiles(code), JSON.stringify(code));
    try { new Function(`"use strict";${code}`)(); } catch (error) { assert.ok(!(error instanceof ReferenceError && /leak/.test(error.message)), JSON.stringify(code)); }
  }
  assert.ok(accepted > 3000, `${accepted} accepted`);
});

// Refused for a known reason, always with a message that says what to do.
const REFUSED = {
  "atlas.forms-reading": [2], "atlas.forms-validating": [2], "atlas.forms-state": [1], "atlas.forms-submission": [2], "atlas.forms-list-catalogue": [3], "atlas.forms-list-search": [1, 2], "atlas.forms-list-cart": [2],
  "atlas.forms-list-shop": [1], "atlas.forms-quality-checks": [2], "atlas.forms-quality-links": [1, 2], "atlas.forms-quality-privacy": [1, 3], "atlas.forms-quality-speed": [1, 2], "atlas.forms-quality-import": [1], "atlas.forms-debug-trace": [1], "atlas.forms-debug-cases": [1],
};
test("other right answers pass, or are refused with advice", async () => {
  const { jsHelp } = await import("./js-help.mjs");
  for (const [id, codes] of Object.entries(OTHER_ANSWERS)) for (const [index, code] of codes.entries()) for (const seed of [12345, 77, 2026]) {
    const item = C.getFormsItem(id), label = `${id} ${index + 1}`, observations = [];
    let problem = null;
    for (const scenario of C.buildFormsPlan(item, seed)) {
      const { result } = await runner.evaluateForm({ code: C.withHarness(code, scenario.append), document: scenario.document ?? item.document, actions: scenario.actions, observeIds: scenario.observeIds });
      problem ??= result.status === "out_of_scope" ? result.validation : result.error;
      if (result.status === "out_of_scope") break;
      observations.push(C.observeFormsResult(scenario, result));
    }
    if (REFUSED[id]?.includes(index + 1)) assert.ok(problem && (jsHelp(code, problem) || problem.name === "UnsupportedApiError"), `${label}: ${JSON.stringify(problem)}`);
    else assert.ok(!problem && C.gradeForms(item, seed, observations).passed, `${label}: ${JSON.stringify(problem)}`);
  }
});

test("every JavaScript activity of the web modules has been tried with an answer written another way", () => {
  const without = C.FORMS_ALL_ITEMS.filter((item) => item.model && !item.language && !OTHER_ANSWERS[item.id]).map((item) => item.id);
  assert.deepEqual(without, []);
});
