// ATLAS JS EVALUATION 01 — Node unit tests for:
// - the trusted synchronous subset lexer/parser/scope validator,
// - protocol evaluation request/result validators,
// - Academy client evaluation result validator,
// - the trusted host corrector (expected values, grading, DOM snapshot cross-check),
// - absence of new durable curriculum/skill/passport content.

import test from "node:test";
import assert from "node:assert/strict";

import { validateSynchronousSource, JS_SYNC_SUBSET_CONTRACT, JS_SYNC_SUBSET_ALLOWED_GLOBALS } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import {
  LIMITS,
  validateHostPortMessage,
  validateWorkerControlMessage,
  validateRunnerPortMessage,
  validateDocumentModel,
} from "../../prototypes/atlas-js-isolation-poc/shared/protocol.mjs";
import { buildAtlasJsDocument } from "./js-document.mjs";
import { ATLAS_JS_DEMO_HTML } from "./js-demo.mjs";
import { createAtlasJsClient } from "./js-client.mjs";
import {
  ATLAS_JS_EVALUATION_CONTRACT,
  ATLAS_JS_EVALUATION_REFERENTIAL,
  ATLAS_JS_PILOTS,
  getAtlasJsPilot,
  getAtlasJsEvaluationPlan,
  evaluateAtlasJsScenario,
  summarizeAtlasJsEvaluation,
  createSkippedScenarioResult,
  verifyDomSnapshotReadings,
  pilotDisplayList,
} from "./js-evaluation.mjs";
import { ATLAS_SKILLS, ATLAS_WORK_ITEMS } from "./content.mjs";
import { ATLAS_EVALUATION_REFERENTIALS } from "./contract.mjs";

const okValidation = () => ({ ok: true, code: "in-scope", message: `Source accepted by the synchronous subset validator (${JS_SYNC_SUBSET_CONTRACT}).`, line: null, column: null });
const outOfScopeValidation = (code = "out-of-scope", message = "Identifier \"Promise\" is outside the supported synchronous subset.") => ({ ok: false, code, message, line: 1, column: 7 });
const evalResult = (overrides = {}) => ({
  v: 1,
  type: "result",
  id: "js-eval-1",
  kind: "evaluation",
  status: "ok",
  validation: okValidation(),
  observation: { type: "number", value: 50 },
  domReadings: [],
  console: [],
  snapshotHtml: null,
  elements: null,
  error: null,
  timings: { executeMs: 1, totalMs: 2 },
  ...overrides,
});
const errorObject = (name = "TypeError", message = "bad") => ({ name, message, line: 1, column: 2 });

test("sync subset validator accepts documented synchronous solutions and constructs", () => {
  assert.equal(JS_SYNC_SUBSET_CONTRACT, "atlas-js-sync-subset@1");
  assert.ok(JS_SYNC_SUBSET_ALLOWED_GLOBALS.includes("Math") && JS_SYNC_SUBSET_ALLOWED_GLOBALS.includes("document"));
  const accepted = [
    "function computeRevenue(price, quantity) { return price * quantity; }",
    "function computeRevenue(price, quantity) {\n  const total = price * quantity;\n  return total;\n}",
    "function cartTotal(items) { let total = 0; for (const item of items) { total += item.price * item.quantity; } return total; }",
    "function cartTotal(items) { let total = 0; for (let i = 0; i < items.length; i = i + 1) { total = total + items[i].price * items[i].quantity; } return total; }",
    "function cartTotal(items) { return items.reduce(function (sum, item) { return sum + item.price * item.quantity; }, 0); }",
    "function choose(flag, a, b) { if (flag) { return a; } else { return b; } }",
    "function loop(n) { let i = 0; let out = ''; while (i < n) { out = out + 'x'; i++; } do { i = i - 1; } while (i > 0); return out; }",
    "function safe(a, b) { try { if (b === 0) { throw 'zero'; } return a / b; } catch (error) { return 'caught: ' + error; } finally { console.log('done'); } }",
    "const b = document.querySelector('#add-item'); let n = 0; b.addEventListener('click', function () { n = n + 1; document.querySelector('#qty').textContent = String(n); });",
    "const settings = { price: 12.5, quantity: 4, nested: { ok: true, list: [1, 2, 3] } }; console.log(settings.price, Math.max(1, 2), JSON.stringify({ a: 1 }));",
    "function f(x) { return typeof x === 'number' ? x * 2 : (x === null ? 0 : -1); }",
    "// comment\n/* block\ncomment */\nfunction computeRevenue(price, quantity) { return price * quantity; }",
  ];
  for (const code of accepted) {
    const r = validateSynchronousSource(code);
    assert.equal(r.ok, true, `${code}\n=> ${r.code}: ${r.message}`);
    assert.equal(r.code, "in-scope");
  }
});

test("sync subset validator rejects asynchronous, Promise and dynamic-evaluation attempts structurally", () => {
  const cases = [
    ["async function f() { return 1; }", /async/i],
    ["const f = async function () { return 1; };", /async|outside/i],
    ["async () => 1;", /async|Arrow/i],
    ["function f() { return await Promise.resolve(1); }", /await|async/i],
    ["function f() { return Promise.resolve(1); }", /Promise/i],
    ["const P = Promise; function f() { return P; }", /Promise/i],
    ["const p = new Promise(function (resolve) { resolve(1); });", /Promise|constructor/i],
    ["function f() { return eval('1 + 1'); }", /eval/i],
    ["const e = eval; e('1 + 1');", /eval/i],
    ["const F = Function;", /Function/i],
    ["const f = new Function('return 1');", /Function|constructor/i],
    ["const x = ({}).constructor;", /constructor/i],
    ["const x = ({})['constructor'];", /constructor/i],
    ["const x = ({}).__proto__;", /__proto__/i],
    ["const k = 'constructor'; const x = ({})[k];", null], // dynamic computed allowed by AST; runtime lockdown handles it
    ["const g = globalThis;", /globalThis/i],
    ["const w = window;", /window/i],
    ["const r = Reflect.get({}, 'x');", /Reflect/i],
    ["const p = new Proxy({}, {});", /Proxy|constructor/i],
    ["const w = WebAssembly;", /WebAssembly/i],
    ["setTimeout(function () {}, 0);", /setTimeout/i],
    ["fetch('/x');", /fetch/i],
    ["function* g() { yield 1; }", /Generator|yield/i],
    ["const f = () => 1;", /Arrow/i],
    ["const t = `x`;", /Template/i],
    ["import x from './x.js';", /import|module/i],
    ["export function f() { return 1; }", /export|module/i],
    ["class A {}", /class/i],
    ["function f() { return this; }", /this/i],
    ["function f(a = 1) { return a; }", /Default parameter/i],
    ["function f(...a) { return a; }", /Spread|rest/i],
    ["const [a] = [1];", /Destructuring|Unexpected/i],
    ["const o = { x };", /shorthand|method/i],
    ["const o = { __proto__: null };", /__proto__/i],
    ["for (const k in {}) {}", /for\.\.\.in/i],
    ["for (const x of [1]) { break; } continue;", /continue/i],
    ["function f() { switch (1) { case 1: return 1; } }", /switch/i],
    ["function f() { delete Object.x; }", /delete/i],
    ["with ({}) {}", /with/i],
    ["function f() { return 1 ?? 2; }", /Nullish/i],
    ["function f(x) { return x?.y; }", /Optional/i],
    ["function f(x) { return x ** 2; }", /exponentiation/i],
    ["function f() { return [...[1]]; }", /Spread/i],
    ["const \\u0065val = 1;", /Unicode|escaped/i],
    ["const \\u0063onstructor = 1;", /Unicode|escaped/i],
    ["const __atlas_escape = 1;", /__atlas/i],
    ["function computeRevenue(price, quantity) { __atlas_parse = 1; return price; }", /__atlas/i],
    ["function computeRevenue(price, quantity) { return process.env; }", /process|outside/i],
    ["function computeRevenue(price, quantity) { return missingGlobal; }", /missingGlobal|Global identifier/i],
    ["function computeRevenue(price, quantity) { return arguments.length; }", /arguments/i],
  ];
  for (const [code, expected] of cases) {
    const r = validateSynchronousSource(code);
    if (expected === null) {
      // Dynamic computed access is accepted syntactically, but the runtime
      // profile removes eval/Function/Promise; it is not a bypass (tested live).
      assert.equal(r.ok, true, code);
      continue;
    }
    assert.equal(r.ok, false, `expected rejection: ${code}`);
    assert.equal(r.code, "out-of-scope", `${code} => ${r.code}: ${r.message}`);
    assert.match(r.message, expected, code);
    assert.ok(Number.isInteger(r.line) && r.line >= 1 && Number.isInteger(r.column) && r.column >= 1, code);
  }
});

test("sync subset validator reports syntax errors, bounds and forbidden Unicode escapes in strings", () => {
  const syntax = [
    "function computeRevenue(price, quantity) { return price * ; }",
    "function f() { return 'unterminated; }",
    "/* unterminated",
    "function f( { return 1; }",
    "function f() { const x = 01; return x; }",
    "const x = 1e;",
    "function f() { return 1 + +; }",
  ];
  for (const code of syntax) {
    const r = validateSynchronousSource(code);
    assert.equal(r.ok, false, code);
    assert.ok(["syntax-error", "out-of-scope"].includes(r.code), `${code} => ${r.code}`);
  }
  const unicodeConstructor = validateSynchronousSource("const o = { '\\u0063onstructor': 1 };");
  assert.equal(unicodeConstructor.ok, false);
  assert.equal(unicodeConstructor.code, "out-of-scope");
  const tooLong = validateSynchronousSource("1".repeat(12001));
  assert.equal(tooLong.ok, false);
  assert.equal(tooLong.code, "code-too-large");
  const deep = validateSynchronousSource("(".repeat(80) + "1" + ")".repeat(80));
  assert.equal(deep.ok, false);
  assert.equal(deep.code, "code-too-large");
  const manyNodes = validateSynchronousSource("a;".repeat(1100));
  assert.equal(manyNodes.ok, false);
  assert.equal(manyNodes.code, "code-too-large");
  assert.equal(validateSynchronousSource(123).code, "syntax-error");
});

test("protocol and client validate evaluation requests and evaluation results strictly", () => {
  const host = {
    v: 1,
    type: "evaluate",
    id: "js-eval-1",
    code: "function computeRevenue(price, quantity) { return price * quantity; }",
    entry: "computeRevenue",
    args: [12.5, 4],
    clicks: [],
    observeIds: [],
  };
  assert.equal(validateHostPortMessage(host).ok, true);
  assert.equal(validateHostPortMessage({ ...host, entry: null, args: [], clicks: [], observeIds: [] }).ok, true);
  assert.equal(validateHostPortMessage({ ...host, extra: 1 }).ok, false);
  for (const bad of [
    { ...host, entry: "Promise" },
    { ...host, entry: "__atlas_x" },
    { ...host, entry: "compute Revenue" },
    { ...host, args: [Number.NaN] },
    { ...host, args: ["x".repeat(1001)] },
    { ...host, args: new Array(17).fill(1) },
    { ...host, args: [{ ["__proto__"]: 1 }] },
    { ...host, clicks: ["add-item"] },
    { ...host, observeIds: ["qty"] },
    { ...host, clicks: Array(13).fill("add-item") },
  ]) {
    const r = validateHostPortMessage(bad);
    assert.equal(r.ok, false, JSON.stringify(bad).slice(0, 120));
    assert.equal(r.reason, "invalid-evaluation");
  }
  const built = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
  assert.equal(built.ok, true);
  const domHost = { ...host, type: "evaluate", entry: null, args: [], clicks: ["add-item"], observeIds: ["qty"], document: built.document };
  assert.equal(validateHostPortMessage(domHost).ok, true);
  assert.equal(validateWorkerControlMessage({ ...domHost, type: "execute-evaluation" }).ok, true);
  assert.equal(validateWorkerControlMessage({ ...domHost, type: "execute-evaluation", entry: "eval" }).reason, "invalid-evaluation");
  assert.equal(validateHostPortMessage({ ...domHost, document: { nodes: [{ type: "element", tag: "script", attrs: {}, children: [] }] } }).reason, "invalid-document");

  const valid = evalResult();
  assert.equal(validateRunnerPortMessage(valid).ok, true);
  const client = createAtlasJsClient();
  const { validateEvaluationResult } = client._internals;
  assert.equal(validateEvaluationResult(valid, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult(valid, "other").reason, "stale-or-mismatched-command");
  assert.equal(validateEvaluationResult({ ...valid, kind: "run" }, "js-eval-1").ok, false);
  assert.equal(validateEvaluationResult({ ...valid, validation: null }, "js-eval-1").reason, "invalid-validation");
  assert.equal(validateEvaluationResult({ ...valid, validation: { ...okValidation(), line: 1 } }, "js-eval-1").reason, "invalid-validation");
  assert.equal(validateEvaluationResult({ ...valid, observation: { type: "string", value: "x".repeat(1001) } }, "js-eval-1").reason, "invalid-observation");
  assert.equal(validateEvaluationResult({ ...valid, observation: { type: "number", value: Number.NaN } }, "js-eval-1").ok, false);
  assert.equal(validateEvaluationResult({ ...valid, domReadings: [{ id: "qty", exists: false, text: "x" }] }, "js-eval-1").reason, "invalid-dom-readings");
  assert.equal(validateEvaluationResult({ ...valid, console: [{ args: [{ type: "string", value: "PASS" }] }] }, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult({ ...valid, snapshotHtml: "<main></main>", elements: [] }, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult({ ...valid, snapshotHtml: "<main></main>", elements: null }, "js-eval-1").reason, "inconsistent-snapshot");
  assert.equal(validateEvaluationResult({ ...valid, status: "out_of_scope", validation: outOfScopeValidation() }, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult({ ...valid, status: "out_of_scope", validation: okValidation() }, "js-eval-1").ok, false);
  assert.equal(validateEvaluationResult({ ...valid, status: "out_of_scope", validation: outOfScopeValidation(), snapshotHtml: "<main></main>", elements: [] }, "js-eval-1").reason, "inconsistent-out-of-scope");
  assert.equal(validateEvaluationResult({ ...valid, status: "error", error: errorObject() }, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult({ ...valid, status: "error", error: null }, "js-eval-1").ok, false);
  assert.equal(validateEvaluationResult({ ...valid, status: "timeout", validation: { ok: false, code: "not-run", message: "Evaluation did not complete in the Worker.", line: null, column: null }, error: errorObject("TimeoutError", "timeout") }, "js-eval-1").ok, true);
  assert.equal(validateEvaluationResult({ ...valid, validation: okValidation(), extra: 1 }, "js-eval-1").ok, false);
  // Runner-originated evaluation errors use the evaluation result shape.
  const timeout = { ...valid, status: "timeout", validation: { ok: false, code: "not-run", message: "Evaluation did not complete in the Worker.", line: null, column: null }, error: errorObject("TimeoutError", "timeout") };
  assert.equal(validateRunnerPortMessage(timeout).ok, true);
  assert.equal(validateRunnerPortMessage({ ...valid, extra: 1 }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...valid, status: "out_of_scope", validation: outOfScopeValidation(), snapshotHtml: "<p>x</p>", elements: [] }).ok, false);
  // A technical ok carrying an error or rejected validation is never valid.
  assert.equal(validateRunnerPortMessage({ ...evalResult({ error: errorObject() }) }).ok, false);
  assert.equal(validateRunnerPortMessage({ ...evalResult({ validation: outOfScopeValidation() }) }).ok, false);
});

test("pilot definitions document three experimental exercises and expected values", () => {
  assert.equal(ATLAS_JS_EVALUATION_CONTRACT, "atlas-js-evaluation@1");
  assert.equal(ATLAS_JS_EVALUATION_REFERENTIAL, "atlas-js-evaluation-pilot@1");
  assert.equal(ATLAS_JS_PILOTS.length, 3);
  assert.deepEqual(pilotDisplayList().map((p) => p.id), ["pilot-revenue", "pilot-cart-total", "pilot-dom-counter"]);
  assert.equal(ATLAS_SKILLS && Object.keys(ATLAS_SKILLS).length, 12, "no durable JavaScript skill is added");
  assert.equal(ATLAS_WORK_ITEMS.length, 14, "no durable curriculum activity is added");
  assert.ok(!Object.keys(ATLAS_EVALUATION_REFERENTIALS).some((id) => /javascript|\bjs\b/i.test(id)));

  const revenue = getAtlasJsPilot("pilot-revenue");
  assert.equal(revenue.mode, "return");
  assert.equal(revenue.entry, "computeRevenue");
  assert.deepEqual(revenue.scenarios.map((s) => [s.args, s.expectedNumber]), [
    [[12.5, 4], 50],
    [[19.5, 0], 0],
    [[0, 7], 0],
    [[2.5, 3], 7.5],
    [[100, 100], 10000],
  ]);
  const cart = getAtlasJsPilot("pilot-cart-total");
  assert.equal(cart.entry, "cartTotal");
  assert.deepEqual(cart.scenarios.map((s) => s.expectedNumber), [40, 0, 28, 5, 17]);
  assert.deepEqual(cart.scenarios[0].args, [[{ price: 12.5, quantity: 2 }, { price: 5, quantity: 3 }]]);
  assert.deepEqual(cart.scenarios[1].args, [[]]);
  const dom = getAtlasJsPilot("pilot-dom-counter");
  assert.equal(dom.mode, "dom");
  assert.equal(dom.entry, null);
  assert.deepEqual(dom.observeIds, ["qty", "cart-total"]);
  assert.deepEqual(dom.scenarios.map((s) => [s.clicks.length, s.expectedDom.qty, s.expectedDom["cart-total"]]), [
    [0, "0", "Total: 0 €"],
    [1, "1", "Total: 40 €"],
    [3, "3", "Total: 120 €"],
  ]);
  const plan = getAtlasJsEvaluationPlan("pilot-dom-counter");
  assert.equal(plan.scenarios.length, 3);
  assert.equal(validateDocumentModel(plan.scenarios[0].document) !== null, true);
  const revenuePlan = getAtlasJsEvaluationPlan("pilot-revenue");
  assert.equal(revenuePlan.scenarios[0].document, undefined);
  assert.throws(() => getAtlasJsEvaluationPlan("missing"), /Unknown experimental pilot exercise/);
});

test("host corrector requires expected value match, valid types and never uses technical ok alone", () => {
  const pilot = getAtlasJsPilot("pilot-revenue");
  const scenario = pilot.scenarios[0]; // 12.5 * 4 = 50
  const wrap = (result) => ({ type: "result", result: evalResult(result) });
  const passed = evaluateAtlasJsScenario(pilot, scenario, wrap({ observation: { type: "number", value: 50 } }));
  assert.equal(passed.status, "passed");
  assert.equal(passed.expectedDisplay, "50");
  assert.equal(passed.observedDisplay, "50");
  assert.equal(passed.reasonCode, null);

  const wrong = evaluateAtlasJsScenario(pilot, scenario, wrap({ observation: { type: "number", value: 49 } }));
  assert.equal(wrong.status, "failed");
  assert.equal(wrong.reasonCode, "value-mismatch");
  assert.match(wrong.explanation, /expected 50, obtained 49/);
  assert.equal(wrong.expectedDisplay, "50");
  assert.equal(wrong.observedDisplay, "49");

  const wrongType = evaluateAtlasJsScenario(pilot, scenario, wrap({ observation: { type: "string", value: "50" } }));
  assert.equal(wrongType.status, "failed");
  assert.equal(wrongType.reasonCode, "type-mismatch");
  assert.match(wrongType.explanation, /expected a finite number \(50\), obtained string "50"/);

  const objectType = evaluateAtlasJsScenario(pilot, scenario, wrap({ observation: { type: "object", value: "[object]" } }));
  assert.equal(objectType.status, "failed");
  assert.match(objectType.explanation, /expected a finite number/);

  const fakeConsole = evaluateAtlasJsScenario(pilot, scenario, wrap({
    observation: { type: "number", value: 0 },
    console: [{ args: [{ type: "string", value: "PASS" }] }],
  }));
  assert.equal(fakeConsole.status, "failed", "a console message imitating success never validates a test");

  const runtimeError = evaluateAtlasJsScenario(pilot, scenario, wrap({ status: "error", error: errorObject("TypeError", "boom"), observation: { type: "undefined", value: null } }));
  assert.equal(runtimeError.status, "failed");
  assert.equal(runtimeError.reasonCode, "runtime-error");
  assert.match(runtimeError.explanation, /raised an error/);

  const timeout = evaluateAtlasJsScenario(pilot, scenario, wrap({
    status: "timeout",
    validation: { ok: false, code: "not-run", message: "Evaluation did not complete in the Worker.", line: null, column: null },
    error: errorObject("TimeoutError", "Execution exceeded the 1000 ms limit."),
    observation: { type: "undefined", value: null },
  }));
  assert.equal(timeout.status, "not-evaluated");
  assert.equal(timeout.reasonCode, "timeout");
  assert.equal(timeout.observedDisplay, "not evaluated");

  const rejected = evaluateAtlasJsScenario(pilot, scenario, { type: "rejected", reason: "busy", message: "A command is already running." });
  assert.equal(rejected.status, "not-evaluated");
  assert.equal(rejected.reasonCode, "technical");

  const outOfScope = evaluateAtlasJsScenario(pilot, scenario, wrap({
    status: "out_of_scope",
    validation: outOfScopeValidation("out-of-scope", "Identifier \"Promise\" is outside the supported synchronous subset."),
    observation: { type: "undefined", value: null },
  }));
  assert.equal(outOfScope.status, "not-evaluated");
  assert.equal(outOfScope.reasonCode, "out-of-scope");
  assert.match(outOfScope.explanation, /Not evaluated — outside the supported synchronous subset/);

  const syntax = evaluateAtlasJsScenario(pilot, scenario, wrap({
    status: "out_of_scope",
    validation: outOfScopeValidation("syntax-error", "Expected expression."),
    observation: { type: "undefined", value: null },
  }));
  assert.equal(syntax.status, "not-evaluated");
  assert.equal(syntax.reasonCode, "syntax-error");
  assert.match(syntax.explanation, /Not evaluated — syntax error/);
});

test("DOM corrector compares readings to expected values and cross-checks the sanitized snapshot", () => {
  const pilot = getAtlasJsPilot("pilot-dom-counter");
  const scenario = pilot.scenarios[1]; // one click -> qty 1, total 40
  const snapshot = '<main id="shop"><p id="qty">1</p><p id="cart-total">Total: 40 €</p></main>';
  const validResponse = {
    type: "result",
    result: evalResult({
      observation: { type: "undefined", value: null },
      snapshotHtml: snapshot,
      elements: [],
      domReadings: [{ id: "qty", exists: true, text: "1" }, { id: "cart-total", exists: true, text: "Total: 40 €" }],
    }),
  };
  const passed = evaluateAtlasJsScenario(pilot, scenario, validResponse);
  assert.equal(passed.status, "passed");
  assert.match(passed.expectedDisplay, /qty = "1"/);
  assert.match(passed.observedDisplay, /cart-total = "Total: 40 €"/);
  assert.equal(verifyDomSnapshotReadings(snapshot, validResponse.result.domReadings, pilot.observeIds).ok, true);

  const wrong = evaluateAtlasJsScenario(pilot, scenario, {
    type: "result",
    result: evalResult({
      observation: { type: "undefined", value: null },
      snapshotHtml: '<main id="shop"><p id="qty">2</p><p id="cart-total">Total: 80 €</p></main>',
      elements: [],
      domReadings: [{ id: "qty", exists: true, text: "2" }, { id: "cart-total", exists: true, text: "Total: 80 €" }],
    }),
  });
  assert.equal(wrong.status, "failed");
  assert.match(wrong.explanation, /qty: expected "1", obtained "2"/);

  const inconsistent = evaluateAtlasJsScenario(pilot, scenario, {
    type: "result",
    result: evalResult({
      observation: { type: "undefined", value: null },
      snapshotHtml: snapshot,
      elements: [],
      domReadings: [{ id: "qty", exists: true, text: "9" }, { id: "cart-total", exists: true, text: "Total: 40 €" }],
    }),
  });
  assert.equal(inconsistent.status, "not-evaluated");
  assert.equal(inconsistent.reasonCode, "protocol");
  assert.match(inconsistent.explanation, /DOM observation rejected by the host corrector/);

  const missing = evaluateAtlasJsScenario(pilot, scenario, {
    type: "result",
    result: evalResult({
      observation: { type: "undefined", value: null },
      snapshotHtml: snapshot,
      elements: [],
      domReadings: [],
    }),
  });
  assert.equal(missing.status, "not-evaluated");
  assert.equal(missing.reasonCode, "protocol");

  // Host sanitizer drops script markup; script text cannot become an expected value.
  const hostile = evaluateAtlasJsScenario(pilot, scenario, {
    type: "result",
    result: evalResult({
      observation: { type: "undefined", value: null },
      snapshotHtml: '<main id="shop"><p id="qty"><script>alert(1)</script>1</p><p id="cart-total">Total: 40 €</p></main>',
      elements: [],
      domReadings: [{ id: "qty", exists: true, text: "<script>alert(1)</script>1" }, { id: "cart-total", exists: true, text: "Total: 40 €" }],
    }),
  });
  assert.equal(hostile.status, "not-evaluated");
  assert.equal(hostile.reasonCode, "protocol");
});

test("evaluation summary passes only when every test passed; failures and not-evaluated are distinct", () => {
  const pilot = getAtlasJsPilot("pilot-revenue");
  const pass = { scenarioId: "a", label: "a", status: "passed", reasonCode: null, expectedDisplay: "1", observedDisplay: "1", explanation: "ok", technical: "" };
  const fail = { scenarioId: "b", label: "b", status: "failed", reasonCode: "value-mismatch", expectedDisplay: "2", observedDisplay: "3", explanation: "bad", technical: "" };
  const notEval = { scenarioId: "c", label: "c", status: "not-evaluated", reasonCode: "out-of-scope", expectedDisplay: "3", observedDisplay: "not evaluated", explanation: "Not evaluated", technical: "" };
  const results = pilot.scenarios.map((_, index) => ({ ...pass, scenarioId: `t${index}` }));
  const allPassed = summarizeAtlasJsEvaluation(pilot, results, { codeRevision: 4 });
  assert.equal(allPassed.status, "passed");
  assert.equal(allPassed.passedCount, 5);
  assert.equal(allPassed.total, 5);
  assert.equal(allPassed.contract, ATLAS_JS_EVALUATION_CONTRACT);
  assert.equal(allPassed.referentialVersion, ATLAS_JS_EVALUATION_REFERENTIAL);
  assert.equal(allPassed.codeRevision, 4);
  assert.match(allPassed.explanation, /no skill is credited/i);

  const failedResults = results.map((r, i) => (i === 1 ? fail : r));
  const failed = summarizeAtlasJsEvaluation(pilot, failedResults);
  assert.equal(failed.status, "failed");
  assert.equal(failed.passedCount, 4);
  assert.equal(failed.failedCount, 1);
  assert.match(failed.explanation, /No skill is credited/);

  const notEvaluatedResults = results.map((r, i) => (i === 0 ? notEval : r));
  const notEvaluated = summarizeAtlasJsEvaluation(pilot, notEvaluatedResults);
  assert.equal(notEvaluated.status, "not-evaluated");
  assert.equal(notEvaluated.notEvaluatedCount, 1);
  assert.equal(notEvaluated.reasonCode, "out-of-scope");
  assert.match(notEvaluated.explanation, /No test is considered passed/);

  const missingResults = summarizeAtlasJsEvaluation(pilot, [results[0]]);
  assert.equal(missingResults.status, "not-evaluated");
  assert.equal(missingResults.notEvaluatedCount, 4);

  const skipped = createSkippedScenarioResult(pilot, pilot.scenarios[2], notEval);
  assert.equal(skipped.status, "not-evaluated");
  assert.equal(skipped.reasonCode, "out-of-scope");
  assert.match(skipped.explanation, /Not evaluated/);

  // Summaries never carry pedagogical credit markers.
  for (const summary of [allPassed, failed, notEvaluated]) {
    assert.ok(!("passed" in summary) && !("credit" in summary) && !("skills" in summary));
    assert.ok(!/mastery|skill credited|passport updated/i.test(summary.statusLabel));
  }
});
