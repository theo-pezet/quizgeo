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
  ATLAS_JS_EVALUATION_DEFAULT_SEED,
  ATLAS_JS_EVALUATION_GENERATED_COUNTS,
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

test("sync subset validator treats LF, CRLF, CR, U+2028 and U+2029 as line terminators in comments, diagnostics and ASI", () => {
  const lineTerminators = [
    ["LF", "\n"],
    ["CRLF", "\r\n"],
    ["CR", "\r"],
    ["U+2028", "\u2028"],
    ["U+2029", "\u2029"],
  ];
  for (const [name, lt] of lineTerminators) {
    // JS-EVAL-001: a single-line comment must end at EVERY ECMAScript line
    // terminator, not only LF. Otherwise async/Promise code after a CR/LS/PS
    // line comment is hidden from the validator while QuickJS executes it.
    const hiddenAsync = "// harmless" + lt + "async function computeRevenue(price, quantity) { return price * quantity; }";
    const hiddenAsyncResult = validateSynchronousSource(hiddenAsync);
    assert.equal(hiddenAsyncResult.ok, false, `${name}: async code after a line comment must be rejected`);
    assert.equal(hiddenAsyncResult.code, "out-of-scope", name);
    assert.equal(hiddenAsyncResult.line, 2, `${name}: diagnostic line after line comment`);
    assert.equal(hiddenAsyncResult.column, 1, `${name}: diagnostic column after line comment`);
    assert.match(hiddenAsyncResult.message, /async/i, name);

    const hiddenPromise = "// harmless" + lt + "function f() { return Promise.resolve(1); }";
    const hiddenPromiseResult = validateSynchronousSource(hiddenPromise);
    assert.equal(hiddenPromiseResult.ok, false, `${name}: Promise after a line comment must be rejected`);
    assert.equal(hiddenPromiseResult.code, "out-of-scope", name);
    assert.equal(hiddenPromiseResult.line, 2, name);
    assert.equal(hiddenPromiseResult.column, 23, `${name}: column of Promise after a line comment`);
    assert.match(hiddenPromiseResult.message, /Promise/i, name);

    // A multi-line block comment counts every line terminator once (CRLF is a
    // single line break) for subsequent diagnostics.
    const blockCommentCase = "/* first" + lt + "second */ async function f() {}";
    const blockResult = validateSynchronousSource(blockCommentCase);
    assert.equal(blockResult.ok, false, name);
    assert.equal(blockResult.code, "out-of-scope", name);
    assert.equal(blockResult.line, 2, `${name}: line after a multi-line block comment`);
    assert.equal(blockResult.column, 11, `${name}: column inside the line after a multi-line block comment`);

    // Legitimate synchronous programs must be accepted with any convention,
    // including comments and explicit line breaks and block comments.
    const validLineComment = "// compute revenue" + lt + "function computeRevenue(price, quantity) {" + lt + "  return price * quantity;" + lt + "}";
    const validLineResult = validateSynchronousSource(validLineComment);
    assert.equal(validLineResult.ok, true, `${name}: ${validLineResult.code}: ${validLineResult.message}`);
    const validBlockComment = "/* note" + lt + "continued */" + lt + "function computeRevenue(price, quantity) { return price * quantity; }";
    const validBlockResult = validateSynchronousSource(validBlockComment);
    assert.equal(validBlockResult.ok, true, `${name}: ${validBlockResult.code}: ${validBlockResult.message}`);

    // ASI depends on token line numbers: CR/LS/PS must separate statements and
    // allow a postfix/return restriction exactly like LF/CRLF do.
    const twoReturns = "function f() { return 1" + lt + "return 2; }";
    const twoReturnsResult = validateSynchronousSource(twoReturns);
    assert.equal(twoReturnsResult.ok, true, `${name}: ASI between statements: ${twoReturnsResult.code}: ${twoReturnsResult.message}`);
    const postfixNextLine = "function f() { let x = 1" + lt + "++x; return x; }";
    const postfixResult = validateSynchronousSource(postfixNextLine);
    assert.equal(postfixResult.ok, true, `${name}: ASI before prefix ++: ${postfixResult.code}: ${postfixResult.message}`);
    const returnInBlockComment = "function f() { return 1 /* note" + lt + "continued */ return 2; }";
    const returnBlockResult = validateSynchronousSource(returnInBlockComment);
    assert.equal(returnBlockResult.ok, true, `${name}: ASI after block comment line break: ${returnBlockResult.code}: ${returnBlockResult.message}`);
    // QuickJS restricts postfix ++ to the same line; a multi-line block
    // comment between operand and ++ counts as a line terminator for ASI.
    const postfixBlockComment = "function f() { let x = 1 /* note" + lt + "continued */ ++x; return x; }";
    const postfixBlockResult = validateSynchronousSource(postfixBlockComment);
    assert.equal(postfixBlockResult.ok, true, `${name}: block comment line break before ++: ${postfixBlockResult.code}: ${postfixBlockResult.message}`);
  }

  // Raw U+2028/U+2029 inside a string literal are characters (allowed by
  // QuickJS/ES2019), not source line breaks: they must not desynchronise later
  // diagnostic line numbers. LF/CR remain forbidden raw inside strings.
  for (const [name, lt] of lineTerminators) {
    const stringThenError = "const s = \"a" + lt + "b\"; async function f() {}";
    const result = validateSynchronousSource(stringThenError);
    assert.equal(result.ok, false, name);
    if (lt === "\n" || lt === "\r") {
      assert.equal(result.code, "syntax-error", `${name}: raw line break inside a string literal`);
    } else if (lt === "\u2028" || lt === "\u2029") {
      assert.equal(result.line, 1, `${name}: U+2028/U+2029 inside a string must not start a new source line`);
      assert.equal(result.column, 18, `${name}: column after a raw U+2028/U+2029 string character`);
    } else {
      // CRLF contains a raw CR, rejected as an unterminated string on line 1.
      assert.equal(result.code, "syntax-error", name);
      assert.equal(result.line, 1, name);
    }
    // Line-continuation escapes in strings are outside the subset for every line terminator.
    const continuation = "var s = 'a\\" + lt + "b';";
    const continuationResult = validateSynchronousSource(continuation);
    assert.equal(continuationResult.ok, false, `${name}: line-continuation escape`);
    assert.equal(continuationResult.code, "out-of-scope", `${name}: line-continuation escape code`);
  }

  // NUL characters: allowed inside strings/comments like QuickJS, rejected as
  // source tokens; NUL escapes remain supported and legacy octals rejected.
  assert.equal(validateSynchronousSource("var s = \"a\u0000b\"; s.length;").ok, true);
  assert.equal(validateSynchronousSource("// a\u0000b\n1 + 1;").ok, true);
  assert.equal(validateSynchronousSource("/* a\u0000b */ 1 + 1;").ok, true);
  const rawNul = validateSynchronousSource("1\u0000+1;");
  assert.equal(rawNul.ok, false);
  assert.equal(rawNul.code, "syntax-error");
  assert.equal(rawNul.line, 1);
  assert.equal(rawNul.column, 2);
  assert.equal(validateSynchronousSource("var a = \"\\0\"; var b = \"\\x00\"; var c = \"\\u0000\";").ok, true);
  assert.equal(validateSynchronousSource("var a = \"\\00\";").code, "out-of-scope");
  assert.equal(validateSynchronousSource("var a = \"\\08\";").code, "out-of-scope");

  // HTML-like comments are an Annex B lexical divergence: `<!--` can comment
  // out the rest of a line in QuickJS although it looks like `< ! --`. Reject
  // the contiguous marker explicitly outside strings/comments.
  const htmlComment = validateSynchronousSource("var comment = 9; var r = 1 <!--comment;");
  assert.equal(htmlComment.ok, false);
  assert.equal(htmlComment.code, "out-of-scope");
  assert.match(htmlComment.message, /HTML-like/i);
  // The same character sequence inside a string or comment is harmless data.
  assert.equal(validateSynchronousSource("var s = \"<!--\"; s.length;").ok, true);
  assert.equal(validateSynchronousSource("// <!--\n1 + 1;").ok, true);
  assert.equal(validateSynchronousSource("var r = 1 < !--count; var count = 2;").ok, true);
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

test("sync subset validator mirrors strict early errors for scope, block functions and single-statement contexts", () => {
  const rejected = [
    ["let a = 1; let a = 2; a;", /already been declared/i],
    ["const a = 1; const a = 2; a;", /already been declared/i],
    ["let a = 1; var a = 2; a;", /conflicts with a var\/function declaration/i],
    ["var a = 2; let a = 1; a;", /conflicts with a var\/function declaration/i],
    ["{ let a = 1; var a = 2; }", /conflicts with a lexical declaration/i],
    ["let a = 1; { var a = 2; }", /conflicts with a var\/function declaration/i],
    ["function f(a) { let a = 2; return a; }", /conflicts with a parameter/i],
    ["function f(a) { const a = 2; return a; }", /conflicts with a parameter/i],
    ["try { throw 1; } catch (e) { let e = 2; }", /conflicts with the catch parameter/i],
    ["function f() { { function g() { return 1; } } return g(); }", /Global identifier "g"/i],
    ["{ function g() { return 1; } function g() { return 2; } }", /already been declared/i],
    ["{ let g = 1; function g() { return 2; } }", /already been declared/i],
    ["{ function g() { return 1; } let g = 2; }", /already been declared/i],
    ["function f() { let g = 1; function g() { return 2; } return g; }", /already been declared|conflicts with a lexical declaration/i],
    ["if (true) let x = 1;", /single-statement context/i],
    ["while (false) const x = 1;", /single-statement context/i],
    ["for (;;) let x = 1;", /single-statement context/i],
    ["if (true) function g() { return 1; }", /single-statement context/i],
    ["while (false) function g() { return 1; }", /single-statement context/i],
  ];
  for (const [code, fragment] of rejected) {
    const result = validateSynchronousSource(code);
    assert.equal(result.ok, false, `expected rejection: ${code}`);
    const expectedCode = fragment.source.includes("Global identifier") ? "out-of-scope" : "syntax-error";
    assert.equal(result.code, expectedCode, `${code} => ${result.code}: ${result.message}`);
    assert.match(result.message, fragment, code);
    assert.ok(Number.isInteger(result.line) && result.line >= 1, code);
  }
  const accepted = [
    "function f(){ return 1; } function f(){ return 2; } f();",
    "function f() { { function g() { return 1; } return g(); } } f();",
    "function f() { function g(n) { return n <= 1 ? 1 : n * g(n - 1); } return g(4); } f();",
    "var f = function g(g) { return g; }; f(3);",
    "function f(a) { function a() { return 2; } return typeof a; } f(1);",
    "function f(a) { var a = 2; return a; } f(1);",
    "function f(a) { { let a = 2; return a; } } f(1);",
    "try { throw 1; } catch (e) { var e = 2; }",
    "try { throw 1; } catch (e) { { let e = 2; } }",
    "var a = 1; { let a = 2; } a;",
    "function f() { var a = 1; { let a = 2; return a; } } f();",
    "if (true) var x = 1; x;",
    "while (false) var y = 2; typeof y;",
    "for (var i = 0; i < 3; i = i + 1) { } i;",
    "function f(items) { let t = 0; for (let i = 0; i < items.length; i = i + 1) { t += items[i]; } return t; } f([1, 2]);",
    "function f(items) { let t = 0; for (const it of items) { t += it; } return t; } f([1, 2]);",
    "{ function g() { return 1; } console.log(g()); }",
  ];
  for (const code of accepted) {
    const result = validateSynchronousSource(code);
    assert.equal(result.ok, true, `${code}\n=> ${result.code}: ${result.message}`);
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
  assert.equal(ATLAS_SKILLS && Object.keys(ATLAS_SKILLS).length, 24, "six durable Module 2 and six durable Module 3 JavaScript skills are integrated into the ATLAS skill registry");
  assert.equal(ATLAS_WORK_ITEMS.length, 14, "the HTML/CSS content registry is unchanged");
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
  assert.equal(plan.fixedScenarioCount, 3);
  assert.equal(plan.generatedScenarioCount, 3);
  assert.equal(plan.scenarios.length, 6);
  assert.deepEqual(plan.scenarios.slice(0, 3).map((s) => s.id), ["zero-clicks", "one-click", "three-clicks"]);
  assert.equal(validateDocumentModel(plan.scenarios[0].document) !== null, true);
  const revenuePlan = getAtlasJsEvaluationPlan("pilot-revenue");
  assert.equal(revenuePlan.scenarios.length, 8);
  assert.equal(revenuePlan.scenarios[0].document, undefined);
  assert.throws(() => getAtlasJsEvaluationPlan("missing"), /Unknown experimental pilot exercise/);
});

test("generated scenarios are bounded, reproducible from a seed and expected values stay host-side", () => {
  assert.equal(Number.isInteger(ATLAS_JS_EVALUATION_DEFAULT_SEED), true);
  assert.ok(ATLAS_JS_EVALUATION_DEFAULT_SEED >= 0 && ATLAS_JS_EVALUATION_DEFAULT_SEED <= 0xffffffff);
  const revenueFixed = new Set(getAtlasJsPilot("pilot-revenue").scenarios.map((s) => s.expectedNumber));
  const cartFixed = new Set(getAtlasJsPilot("pilot-cart-total").scenarios.map((s) => s.expectedNumber));
  const domFixedCounts = new Set(getAtlasJsPilot("pilot-dom-counter").scenarios.map((s) => s.clicks.length));

  for (const pilot of ATLAS_JS_PILOTS) {
    const fixedCount = pilot.scenarios.length;
    const plan = getAtlasJsEvaluationPlan(pilot.id);
    const repeat = getAtlasJsEvaluationPlan(pilot.id, { seed: ATLAS_JS_EVALUATION_DEFAULT_SEED });
    assert.equal(plan.seed, ATLAS_JS_EVALUATION_DEFAULT_SEED);
    assert.equal(plan.fixedScenarioCount, fixedCount);
    assert.equal(plan.generatedScenarioCount, ATLAS_JS_EVALUATION_GENERATED_COUNTS[pilot.id]);
    assert.equal(plan.scenarios.length, fixedCount + plan.generatedScenarioCount);
    assert.deepEqual(plan.scenarios, repeat.scenarios, `${pilot.id}: same seed reproduces scenarios`);
    const otherSeed = getAtlasJsEvaluationPlan(pilot.id, { seed: (ATLAS_JS_EVALUATION_DEFAULT_SEED + 1) >>> 0 });
    assert.deepEqual(
      plan.scenarios.filter((s) => s.generated).map((s) => ({ args: s.args, clicks: s.clicks, expectedNumber: s.expectedNumber, expectedDom: s.expectedDom })),
      repeat.scenarios.filter((s) => s.generated).map((s) => ({ args: s.args, clicks: s.clicks, expectedNumber: s.expectedNumber, expectedDom: s.expectedDom })),
    );
    assert.notDeepEqual(
      plan.scenarios.filter((s) => s.generated).map((s) => ({ args: s.args, clicks: s.clicks, expectedNumber: s.expectedNumber, expectedDom: s.expectedDom })),
      otherSeed.scenarios.filter((s) => s.generated).map((s) => ({ args: s.args, clicks: s.clicks, expectedNumber: s.expectedNumber, expectedDom: s.expectedDom })),
      `${pilot.id}: another seed should change the generated scenarios`,
    );
    // The fixed scenarios remain present, unchanged, first and frozen.
    assert.deepEqual(plan.scenarios.slice(0, fixedCount).map((s) => s.id), pilot.scenarios.map((s) => s.id));
    for (let i = 0; i < fixedCount; i += 1) {
      const fixed = pilot.scenarios[i];
      const planned = plan.scenarios[i];
      assert.equal(planned.generated, false);
      assert.deepEqual(planned.args, fixed.args);
      assert.deepEqual(planned.clicks, fixed.clicks);
      assert.equal(planned.expectedNumber, fixed.expectedNumber);
      assert.deepEqual(planned.expectedDom, fixed.expectedDom);
    }
    const generated = plan.scenarios.slice(fixedCount);
    assert.equal(new Set(plan.scenarios.map((s) => s.id)).size, plan.scenarios.length);
    for (const scenario of generated) {
      assert.equal(scenario.generated, true);
      assert.match(scenario.id, /^generated-\d+$/);
      assert.equal(typeof scenario.label, "string");
      assert.ok(scenario.label.length > 0 && scenario.label.length <= 400);
      if (pilot.id === "pilot-revenue") {
        assert.equal(scenario.args.length, 2);
        for (const value of scenario.args) assert.ok(Number.isFinite(value) && value >= 0 && value <= 100);
        assert.equal(scenario.expectedNumber, scenario.args[0] * scenario.args[1]);
        assert.ok(Number.isFinite(scenario.expectedNumber) && scenario.expectedNumber > 0);
        assert.ok(!revenueFixed.has(scenario.expectedNumber), "generated revenue expected value must differ from fixed values");
      } else if (pilot.id === "pilot-cart-total") {
        assert.equal(scenario.args.length, 1);
        const items = scenario.args[0];
        assert.ok(Array.isArray(items) && items.length >= 4 && items.length <= 6);
        let sum = 0;
        let hasZeroQuantity = false;
        let hasDecimalPrice = false;
        for (const item of items) {
          assert.deepEqual(Object.keys(item).sort(), ["price", "quantity"]);
          assert.ok(Number.isFinite(item.price) && item.price >= 0 && item.price <= 40);
          assert.ok(Number.isInteger(item.quantity) && item.quantity >= 0 && item.quantity <= 12);
          if (item.quantity === 0) hasZeroQuantity = true;
          if (!Number.isInteger(item.price)) hasDecimalPrice = true;
          sum += item.price * item.quantity;
        }
        assert.equal(hasZeroQuantity, true);
        assert.equal(hasDecimalPrice, true);
        assert.equal(scenario.expectedNumber, sum);
        assert.ok(scenario.expectedNumber > 0);
        assert.ok(!cartFixed.has(scenario.expectedNumber), "generated cart expected value must differ from fixed values");
      } else {
        assert.equal(pilot.id, "pilot-dom-counter");
        assert.equal(scenario.entry, null);
        assert.equal(scenario.clicks.length >= 2 && scenario.clicks.length <= 8, true);
        assert.ok(!domFixedCounts.has(scenario.clicks.length));
        assert.ok(scenario.clicks.every((id) => id === "add-item"));
        assert.equal(scenario.expectedDom.qty, String(scenario.clicks.length));
        assert.equal(scenario.expectedDom["cart-total"], `Total: ${scenario.clicks.length * 40} €`);
      }
    }
  }

  // Fixed-value lookup tables cannot pass the generated scenarios: a constant
  // fixed answer is evaluated by the same host corrector and fails.
  const revenuePlan = getAtlasJsEvaluationPlan("pilot-revenue");
  const fixedRevenueOnly = (scenario) => evaluateAtlasJsScenario(revenuePlan.pilot, scenario, {
    type: "result",
    result: evalResult({ observation: { type: "number", value: 50 } }),
  });
  for (const scenario of revenuePlan.scenarios.filter((s) => s.generated)) {
    const graded = fixedRevenueOnly(scenario);
    assert.equal(graded.status, "failed", `fixed revenue answer must fail generated ${scenario.id}`);
    assert.equal(graded.generated, true);
  }
  const cartPlan = getAtlasJsEvaluationPlan("pilot-cart-total");
  const fixedCartOnly = (scenario) => evaluateAtlasJsScenario(cartPlan.pilot, scenario, {
    type: "result",
    result: evalResult({ observation: { type: "number", value: 40 } }),
  });
  for (const scenario of cartPlan.scenarios.filter((s) => s.generated)) {
    assert.equal(fixedCartOnly(scenario).status, "failed", `fixed cart answer must fail generated ${scenario.id}`);
  }
  const domPlan = getAtlasJsEvaluationPlan("pilot-dom-counter");
  const snapshotFor = (qty, total) => `<main id="shop"><p id="qty">${qty}</p><p id="cart-total">${total}</p></main>`;
  const fixedDomOnly = (scenario) => {
    const html = snapshotFor("1", "Total: 40 €");
    return evaluateAtlasJsScenario(domPlan.pilot, scenario, {
      type: "result",
      result: evalResult({
        observation: { type: "undefined", value: null },
        snapshotHtml: html,
        elements: [],
        domReadings: [{ id: "qty", exists: true, text: "1" }, { id: "cart-total", exists: true, text: "Total: 40 €" }],
      }),
    });
  };
  for (const scenario of domPlan.scenarios.filter((s) => s.generated)) {
    assert.equal(fixedDomOnly(scenario).status, "failed", `fixed DOM values must fail generated ${scenario.id}`);
  }

  // Invalid seeds are rejected rather than silently coerced.
  for (const badSeed of [-1, 1.5, null, "42", 0x100000000, Number.NaN]) {
    assert.throws(() => getAtlasJsEvaluationPlan("pilot-revenue", { seed: badSeed }), /seed/i, String(badSeed));
  }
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

test("evaluation summary requires exactly one valid result per expected scenario and rejects every inconsistency as not-evaluated", () => {
  const pilot = getAtlasJsPilot("pilot-revenue");
  const base = (scenarioId, label, overrides = {}) => ({
    scenarioId,
    label,
    status: "passed",
    reasonCode: null,
    expectedDisplay: "1",
    observedDisplay: "1",
    explanation: "Expected 1, obtained 1.",
    technical: "",
    generated: false,
    ...overrides,
  });
  const results = pilot.scenarios.map((scenario) => base(scenario.id, scenario.label));
  const allPassed = summarizeAtlasJsEvaluation(pilot, results, { codeRevision: 4 });
  assert.equal(allPassed.status, "passed");
  assert.equal(allPassed.passedCount, 5);
  assert.equal(allPassed.total, 5);
  assert.equal(allPassed.contract, ATLAS_JS_EVALUATION_CONTRACT);
  assert.equal(allPassed.referentialVersion, ATLAS_JS_EVALUATION_REFERENTIAL);
  assert.equal(allPassed.codeRevision, 4);
  assert.equal(allPassed.integrity.ok, true);
  assert.match(allPassed.explanation, /no skill is credited/i);
  // Caller meta cannot overwrite canonical trusted summary fields.
  const overridden = summarizeAtlasJsEvaluation(pilot, results, { status: "failed", passedCount: 99, total: 1, codeRevision: 5 });
  assert.equal(overridden.status, "passed");
  assert.equal(overridden.passedCount, 5);
  assert.equal(overridden.total, 5);
  assert.equal(overridden.codeRevision, 5);

  const failedResult = base(pilot.scenarios[1].id, pilot.scenarios[1].label, {
    status: "failed",
    reasonCode: "value-mismatch",
    expectedDisplay: "2",
    observedDisplay: "3",
    explanation: "Test failed — expected 2, obtained 3.",
  });
  const failedResults = results.map((r, i) => (i === 1 ? failedResult : r));
  const failed = summarizeAtlasJsEvaluation(pilot, failedResults);
  assert.equal(failed.status, "failed");
  assert.equal(failed.passedCount, 4);
  assert.equal(failed.failedCount, 1);
  assert.match(failed.explanation, /No skill is credited/);

  const notEvalResult = base(pilot.scenarios[0].id, pilot.scenarios[0].label, {
    status: "not-evaluated",
    reasonCode: "out-of-scope",
    expectedDisplay: "3",
    observedDisplay: "not evaluated",
    explanation: "Not evaluated — outside the supported synchronous subset.",
  });
  const notEvaluatedResults = results.map((r, i) => (i === 0 ? notEvalResult : r));
  const notEvaluated = summarizeAtlasJsEvaluation(pilot, notEvaluatedResults);
  assert.equal(notEvaluated.status, "not-evaluated");
  assert.equal(notEvaluated.notEvaluatedCount, 1);
  assert.equal(notEvaluated.reasonCode, "out-of-scope");
  assert.match(notEvaluated.explanation, /No test is considered passed/);

  const assertIntegrityFailure = (label, summary, expectedTotal = 5) => {
    assert.equal(summary.status, "not-evaluated", label);
    assert.equal(summary.integrity.ok, false, label);
    assert.equal(summary.passedCount, 0, label);
    assert.equal(summary.failedCount, 0, label);
    assert.equal(summary.notEvaluatedCount, expectedTotal, label);
    assert.equal(summary.total, expectedTotal, label);
    assert.equal(summary.reasonCode, "technical", label);
    assert.match(summary.explanation, /integrity check/i, label);
    assert.ok(Array.isArray(summary.results) && summary.results.length === expectedTotal, label);
    assert.ok(summary.results.every((r) => r.status === "not-evaluated"), label);
  };

  // Missing results, extra results, unknown ids, duplicates, malformed arrays/objects.
  assertIntegrityFailure("missing", summarizeAtlasJsEvaluation(pilot, results.slice(0, 4)));
  assertIntegrityFailure("missing first", summarizeAtlasJsEvaluation(pilot, results.slice(1)));
  assertIntegrityFailure("extra", summarizeAtlasJsEvaluation(pilot, [...results, base("extra", "Extra")]));
  assertIntegrityFailure("duplicate replacing expected", summarizeAtlasJsEvaluation(pilot, results.map((r, i) => (i === 4 ? { ...results[0] } : r))));
  assertIntegrityFailure("unknown id", summarizeAtlasJsEvaluation(pilot, results.map((r, i) => (i === 4 ? { ...r, scenarioId: "unknown-scenario" } : r))));
  assertIntegrityFailure("non-array", summarizeAtlasJsEvaluation(pilot, { 0: results[0] }));
  assertIntegrityFailure("null array", summarizeAtlasJsEvaluation(pilot, null));
  assertIntegrityFailure("result null", summarizeAtlasJsEvaluation(pilot, [null, ...results.slice(1)]));
  assertIntegrityFailure("result string", summarizeAtlasJsEvaluation(pilot, ["passed", ...results.slice(1)]));
  assertIntegrityFailure("result array", summarizeAtlasJsEvaluation(pilot, [[], ...results.slice(1)]));
  assertIntegrityFailure("empty result", summarizeAtlasJsEvaluation(pilot, [{}, ...results.slice(1)]));

  const malformedResultCases = [
    ["status ok", { status: "ok" }],
    ["unknown status", { status: "unknown" }],
    ["status non-string", { status: 1 }],
    ["passed with reasonCode", { status: "passed", reasonCode: "value-mismatch" }],
    ["passed without observation", { status: "passed", observedDisplay: "not evaluated" }],
    ["passed with failure explanation", { status: "passed", explanation: "Test failed — expected 1." }],
    ["passed with not-evaluated explanation", { status: "passed", explanation: "Not evaluated — nope." }],
    ["failed with null reason", { status: "failed", reasonCode: null }],
    ["failed with not-evaluated reasonCode", { status: "failed", reasonCode: "out-of-scope" }],
    ["failed with timeout reasonCode", { status: "failed", reasonCode: "timeout" }],
    ["failed with not-evaluated explanation", { status: "failed", reasonCode: "value-mismatch", explanation: "Not evaluated — nope." }],
    ["not-evaluated with observation", { status: "not-evaluated", reasonCode: "timeout", observedDisplay: "1" }],
    ["not-evaluated with failure reasonCode", { status: "not-evaluated", reasonCode: "value-mismatch", observedDisplay: "not evaluated", explanation: "Not evaluated — nope." }],
    ["not-evaluated with runtime-error reasonCode", { status: "not-evaluated", reasonCode: "runtime-error", observedDisplay: "not evaluated", explanation: "Not evaluated — nope." }],
    ["not-evaluated with status-like reasonCode", { status: "not-evaluated", reasonCode: "passed", observedDisplay: "not evaluated", explanation: "Not evaluated — nope." }],
    ["not-evaluated with null reason", { status: "not-evaluated", reasonCode: null, observedDisplay: "not evaluated", explanation: "Not evaluated — timeout." }],
    ["missing label", { label: undefined }],
    ["empty label", { label: "" }],
    ["long label", { label: "x".repeat(401) }],
    ["missing explanation", { explanation: undefined }],
    ["empty explanation", { explanation: "" }],
    ["missing technical", { technical: undefined }],
    ["technical non-string", { technical: 5 }],
    ["expected non-string", { expectedDisplay: 1 }],
    ["observed empty", { observedDisplay: "" }],
    ["generated non-boolean", { generated: "yes" }],
    ["unexpected extra field", { extra: true }],
  ];
  for (const [label, overrides] of malformedResultCases) {
    const malformed = { ...results[0], ...overrides };
    if (Object.prototype.hasOwnProperty.call(overrides, "label") && overrides.label === undefined) delete malformed.label;
    if (Object.prototype.hasOwnProperty.call(overrides, "explanation") && overrides.explanation === undefined) delete malformed.explanation;
    if (Object.prototype.hasOwnProperty.call(overrides, "technical") && overrides.technical === undefined) delete malformed.technical;
    assertIntegrityFailure(label, summarizeAtlasJsEvaluation(pilot, [malformed, ...results.slice(1)]));
  }

  // Malformed/duplicate/empty expected scenario lists also fail closed.
  assertIntegrityFailure("duplicate expected ids", summarizeAtlasJsEvaluation(pilot, results, {
    expectedScenarios: [pilot.scenarios[0], pilot.scenarios[0], pilot.scenarios[1], pilot.scenarios[2], pilot.scenarios[3]],
  }), 1);
  assertIntegrityFailure("malformed expected list", summarizeAtlasJsEvaluation(pilot, results, { expectedScenarios: [{ id: "bad id!" }] }), 0);
  const missingExpectedList = summarizeAtlasJsEvaluation(null, results);
  assert.equal(missingExpectedList.status, "not-evaluated");
  assert.equal(missingExpectedList.integrity.ok, false);

  // Plan-aware fixed + generated summaries require all eight results exactly once.
  const plan = getAtlasJsEvaluationPlan("pilot-revenue", { seed: 7 });
  const planResults = plan.scenarios.map((scenario) => base(scenario.id, scenario.label, { generated: scenario.generated === true }));
  const planSummary = summarizeAtlasJsEvaluation(plan.pilot, planResults, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    codeRevision: 9,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
  });
  assert.equal(planSummary.status, "passed");
  assert.equal(planSummary.total, 8);
  assert.equal(planSummary.passedCount, 8);
  assert.equal(planSummary.seed, 7);
  assert.equal(planSummary.fixedScenarioCount, 5);
  assert.equal(planSummary.generatedScenarioCount, 3);
  assert.equal(planSummary.results.filter((r) => r.generated).length, 3);
  assert.equal(planSummary.codeRevision, 9);
  const missingGenerated = summarizeAtlasJsEvaluation(plan.pilot, planResults.slice(0, 7), {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
  });
  assertIntegrityFailure("missing generated", missingGenerated, 8);
  const extraGenerated = summarizeAtlasJsEvaluation(plan.pilot, [...planResults, base("generated-4", "Extra")], {
    expectedScenarios: plan.scenarios,
  });
  assertIntegrityFailure("extra generated", extraGenerated, 8);
  const duplicateGenerated = summarizeAtlasJsEvaluation(plan.pilot, [planResults[0], ...planResults.slice(0, 7)], {
    expectedScenarios: plan.scenarios,
  });
  assertIntegrityFailure("duplicate generated", duplicateGenerated, 8);
  const notEvalGenerated = summarizeAtlasJsEvaluation(plan.pilot, planResults.map((r, i) => (i === 7 ? { ...r, status: "not-evaluated", reasonCode: "timeout", observedDisplay: "not evaluated", explanation: "Not evaluated — timeout." } : r)), {
    expectedScenarios: plan.scenarios,
  });
  assert.equal(notEvalGenerated.status, "not-evaluated");
  assert.equal(notEvalGenerated.integrity.ok, true);
  assert.equal(notEvalGenerated.notEvaluatedCount, 1);
  assert.equal(notEvalGenerated.reasonCode, "timeout");

  const skipped = createSkippedScenarioResult(pilot, pilot.scenarios[2], notEvalResult);
  assert.equal(skipped.status, "not-evaluated");
  assert.equal(skipped.reasonCode, "out-of-scope");
  assert.equal(skipped.generated, false);
  assert.match(skipped.explanation, /Not evaluated/);

  // Summaries never carry pedagogical credit markers.
  for (const summary of [allPassed, failed, notEvaluated, missingGenerated, missingExpectedList]) {
    assert.ok(!("passed" in summary) && !("credit" in summary) && !("skills" in summary));
    assert.ok(!/mastery|skill credited|passport updated/i.test(summary.statusLabel));
  }
});
