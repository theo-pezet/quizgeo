// ATLAS Module 4: contract, isolated runtime (real QuickJS), corrector, storage.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import * as C from "./forms-curriculum.mjs";
import * as P from "./forms-protocol.mjs";
import * as S from "./forms-storage.mjs";
import { createAtlasState, exportAtlasBackup, mergeAtlasBackup, serializeAtlasBackup, validateAtlasState } from "./contract.mjs";
import { createAtlasMemoryStore } from "./storage.mjs";

const runner = await createNodeFormsRunner();
const item = (name) => C.getFormsItem("atlas.forms-" + name);
const SEEDS = [0, 1, 7919, 123456789, 0xffffffff];

async function observe(exercise, seed, code) {
  const observations = [];
  for (const scenario of C.buildFormsPlan(exercise, seed)) {
    const answer = await runner.evaluateForm({ code, document: exercise.document, actions: scenario.actions, observeIds: scenario.observeIds });
    assert.equal(answer.type, "result", answer.reason);
    assert.notEqual(answer.result.status, "out_of_scope", answer.result.validation.message);
    observations.push(C.observeFormsResult(scenario, answer.result));
  }
  return observations;
}
const grade = async (exercise, seed, code) => C.gradeForms(exercise, seed, await observe(exercise, seed, code));
const failed = (g) => g.checks.filter((c) => !c.passed).map((c) => c.id);

// ---- Referential --------------------------------------------------------

// A published version never changes: a different brief, page, scenario, model or
// check needs a new version next to the old one, not a new fingerprint here.
const FINGERPRINTS = {
  "atlas.forms-checkout@1": "b3ad5641574a7398e924fe560027d42e",
  "atlas.forms-debugging@1": "44197c4adbbafb1bb0ea95009aefe204",
  "atlas.forms-errors@1": "760b65f527af5c6e16cdc9e824e8ce26",
  "atlas.forms-reading@1": "2ed3cd9d4f1a261c37e3a070a5a0ae88",
  "atlas.forms-state@1": "5488e326cbe6560795e9f98c35d1329d",
  "atlas.forms-submission@1": "0512c0e0ddce15da4553e12009d3b95a",
  "atlas.forms-validating@1": "381c2c9d68b1fa0315c79b2b50e422f8",
};
function fingerprint(exercise) {
  const { solution, solutionNote, hints, concept, example, ...frozen } = exercise; // teaching text may be corrected
  const facts = { ...frozen, model: undefined, scenarios: undefined, plans: SEEDS.map((seed) => C.buildFormsPlan(exercise, seed)) };
  return createHash("sha256").update(JSON.stringify(facts, (_, v) => (v === undefined ? null : v))).digest("hex").slice(0, 32);
}

test("both copies of the forms contract are identical", () => {
  const read = (p) => readFileSync(new URL(p, import.meta.url));
  assert.ok(read("./forms-protocol.mjs").equals(read("../../prototypes/atlas-js-isolation-poc/shared/forms-protocol.mjs")));
});

test("published exercises are frozen: v1 fingerprints", () => {
  assert.deepEqual(Object.fromEntries(C.FORMS_ITEMS.map((i) => [`${i.id}@${i.version}`, fingerprint(i)])), FINGERPRINTS);
});

test("every exercise is well formed, and every skill can be proven", () => {
  assert.equal(C.FORMS_ITEMS.length, 7);
  const covered = new Set();
  for (const i of C.FORMS_ITEMS) {
    assert.ok(P.validateFormsDocument(i.document), i.id);
    assert.ok(i.solution.length <= P.FORMS_LIMITS.codeChars);
    assert.deepEqual(Object.keys(i.skillChecks).sort(), [...i.skills].sort());
    for (const [skill, checks] of Object.entries(i.skillChecks)) {
      covered.add(skill);
      assert.ok(checks.length && checks.every((c) => i.checks[c]), `${i.id} ${skill}`);
    }
    const plan = C.buildFormsPlan(i, 5);
    assert.deepEqual([...new Set(plan.map((s) => s.check))].sort(), Object.keys(i.checks).sort());
    assert.ok(plan.some((s) => s.generated), "at least one scenario depends on the seed");
    assert.deepEqual(C.buildFormsPlan(i, 5), plan, "same seed, same plan");
    assert.notDeepEqual(C.buildFormsPlan(i, 6), plan);
    assert.ok(plan.length <= S.FORMS_STORAGE_LIMITS.scenarios && plan.every((s) => s.see.length <= S.FORMS_STORAGE_LIMITS.seeKeys && s.actions.length <= P.FORMS_LIMITS.actions));
  }
  assert.deepEqual([...covered].sort(), Object.keys(C.FORMS_SKILLS).sort());
});

test("no scenario is already satisfied by the untouched page", () => {
  for (const i of C.FORMS_ITEMS) for (const seed of SEEDS) for (const s of C.buildFormsPlan(i, seed)) {
    assert.ok(s.expected.some((step, n) => !s.untouched[n] || step.some((v, k) => v !== undefined && v !== s.untouched[n][k])), `${i.id} ${s.id}`);
  }
});

// ---- Corrector against real programs -------------------------------------

test("every solution passes for many seeds", async () => {
  for (const i of C.FORMS_ITEMS) for (const seed of SEEDS) assert.deepEqual(failed(await grade(i, seed, i.solution)), [], `${i.id} seed ${seed}`);
});

test("starters, empty programs and the examples earn no check and no skill", async () => {
  for (const i of C.FORMS_ITEMS) for (const code of [i.starter, "", "const page = document;"]) {
    const g = await grade(i, 3, code);
    assert.equal(g.passed, false);
    assert.deepEqual(failed(g), Object.keys(i.checks), i.id);
    assert.ok(Object.values(g.skills).every((ok) => !ok));
  }
});

// [exercise, name, text in the solution, replacement, checks that must fail]
const MUTANTS = [
  ["reading", "values read before typing", '  event.preventDefault();\n  confirmation.textContent = "Thank you, " + nameField.value', '  event.preventDefault();\n  confirmation.textContent = "Thank you, " + early', ["page-stays", "latest-values"], 'const early = document.querySelector("#name").value;\n'],
  ["reading", "forgets preventDefault", "  event.preventDefault();\n", "", ["page-stays", "latest-values"]],
  ["reading", "hard-coded answer", '"Thank you, " + nameField.value + ". News will go to " + emailField.value + "."', '"Thank you, Ada. News will go to ada@example.com."', ["latest-values"]],
  ["reading", "wrong event", '"submit"', '"click"', ["page-stays", "latest-values"]],
  ["validating", "accepts any text with @", "return oneAt &&", 'return text.indexOf("@") !== -1 ||', ["email-checked"]],
  ["validating", "spaces count as a name", "nameField.value.trim()", "nameField.value", ["empty-refused"]],
  ["validating", "errors never leave", 'nameError.textContent = nameOk ? "" : "Enter your name.";', 'if (!nameOk) { nameError.textContent = "Enter your name."; }', ["fixed-accepted"]],
  ["validating", "allows two @", " && at === text.lastIndexOf(\"@\")", "", ["email-checked"]],
  ["validating", "allows a space", 'text.indexOf(" ") === -1 && ', "", ["email-checked"]],
  ["validating", "allows a final dot", " && dot < text.length - 1", "", ["email-checked"]],
  ["errors", "no focus", "    street.focus();\n", "", ["focus-first"]],
  ["errors", "no aria-invalid", '  field.setAttribute("aria-invalid", "true");\n', "", ["errors-marked"]],
  ["errors", "errors stay while typing", 'clearError(street, streetError);', "", ["clears-on-edit"]],
  ["state", "not computed on load", "terms.addEventListener(\"change\", update);\nupdate();", 'terms.addEventListener("change", update);', ["total-follows"]],
  ["state", "forgets delivery changes", 'delivery.addEventListener("change", update);\n', "", ["total-follows"]],
  ["state", "accepts 11", "count <= 10", "count <= 11", ["quantity-guard"]],
  ["state", "accepts halves", " && count % 1 === 0", "", ["quantity-guard"]],
  ["state", "button ignores the quantity", "!(valid && terms.checked)", "!terms.checked", ["button-guard"]],
  ["submission", "can be sent twice", "  setSent(true);\n", "", ["sent-once"]],
  ["submission", "sends spaces", "message.value.trim()", "message.value", ["empty-refused"]],
  ["submission", "edit keeps the form closed", '  setSent(false);\n  status', "  status", ["edit-again"]],
  ["debugging", "joins text", "Number(quantity.value)", "quantity.value", ["adds-numbers"]],
  ["debugging", "error stays", '  error.textContent = "";\n', "", ["error-handled"]],
  ["checkout", "placed twice", "    placed = true;\n", "", ["order-once"]],
  ["checkout", "address asked for pickup", "address.disabled || address.value", "address.value", ["address-rule"]],
  ["checkout", "accepts 11", "count > 10", "count > 11", ["live-total"]],
  ["checkout", "gift wrap ignored", "(gift.checked ? 3 : 0)", "0", ["live-total"]],
  ["checkout", "email errors stay", "  clearError(email, emailError);\n", "", ["errors-cleared"]],
];
test("plausible wrong programs fail the check that targets their mistake", async () => {
  for (const [name, label, from, to, expected, before = ""] of MUTANTS) {
    const exercise = item(name);
    assert.ok(exercise.solution.includes(from), `${name}: ${label} no longer matches the solution`);
    for (const seed of SEEDS) {
      const g = await grade(exercise, seed, before + exercise.solution.replace(from, to));
      assert.equal(g.passed, false, `${name}: ${label}`);
      for (const check of expected) assert.ok(failed(g).includes(check), `${name}: ${label} should fail ${check}, failed ${failed(g)}`);
    }
  }
});

test("other correct ways of writing the code pass", async () => {
  const alternatives = [
    ["reading", `document.getElementById("signup").addEventListener("submit", send);
function send(event) {
  const values = [document.getElementById("name").value, document.getElementById("email").value];
  document.getElementById("confirmation").textContent = "Thank you, " + values[0] + ". News will go to " + values[1] + ".";
  event.preventDefault();
}`],
    ["debugging", `let total = 0;
document.querySelector("form").addEventListener("submit", function (event) {
  event.preventDefault();
  const n = parseInt(document.querySelector("#quantity").value, 10);
  const ok = n >= 1;
  document.querySelector("#quantity-error").textContent = ok ? "" : "Enter 1 or more.";
  if (ok) {
    total += n;
    document.querySelector("#basket").textContent = "Basket: " + String(total);
  }
});`],
  ];
  for (const [name, code] of alternatives) for (const seed of SEEDS) assert.deepEqual(failed(await grade(item(name), seed, code)), [], name);
});

test("a check is lost if one of its scenarios fails, and a failure explains itself", async () => {
  const g = await grade(item("reading"), 1, 'const form = document.querySelector("#sign-up");\nform.addEventListener("submit", function () {});');
  assert.deepEqual(g.checks.map((c) => c.passed), [false, false]);
  assert.equal(g.results[0].failure.name, "TypeError");
  assert.equal(g.results[0].failure.line, 2);
  const wrong = await grade(item("reading"), 1, item("reading").solution.replace("Thank you", "Thanks"));
  assert.match(wrong.results[0].expected, /Thank you/);
  assert.match(wrong.results[0].actual, /Thanks/);
  assert.match(wrong.results[0].where, /^After /);
});

test("grading refuses facts that do not fit the exercise", async () => {
  const exercise = item("reading");
  const good = await observe(exercise, 4, exercise.solution);
  assert.ok(C.gradeForms(exercise, 4, good).passed);
  assert.equal(C.gradeForms(exercise, 5, good).passed, false, "facts of another seed do not pass");
  for (const bad of [null, [], good.slice(1), [...good, good[0]], good.map(() => ({ passed: true })), good.map((o) => ({ steps: o.steps.slice(0, 1) })), good.map((o) => ({ steps: o.steps.map((s) => s.slice(1)) }))]) {
    assert.throws(() => C.gradeForms(exercise, 4, bad), /do not match/);
  }
  for (const seed of [-1, 1.5, 2 ** 32, "1", null]) assert.throws(() => C.buildFormsPlan(exercise, seed), /invalid seed/);
});

// ---- Isolated runtime ----------------------------------------------------

const page = item("reading").document;
const once = (code, actions = []) => runner.evaluateForm({ code, document: page, actions, observeIds: ["name", "confirmation"] }).then((a) => a.result ?? a);

test("endless loops, recursion, memory and output are stopped", async () => {
  const cases = { timeout: "while (true) {}", stack: "function f() { return f() + 1; }\nf();", memory: 'const list = [];\nfor (let i = 0; i < 100000000; i++) { list.push("item " + i); }', output_limit: 'for (let i = 0; i < 1000; i++) { console.log("line"); }', dom_limit: 'for (let i = 0; i < 1000000; i++) { document.querySelector("#name"); }' };
  for (const [status, code] of Object.entries(cases)) {
    const r = await once(code);
    assert.equal(r.status, status, JSON.stringify(r.error));
    assert.equal(r.document, null);
  }
  // An endless loop inside a listener is stopped as well, and cannot be caught.
  const r = await once('document.querySelector("#signup").addEventListener("submit", function (event) { event.preventDefault(); while (true) {} });', [{ type: "submit", target: "signup", value: null }]);
  assert.equal(r.status, "timeout");
});

test("learner code reaches neither the host nor the bridge", async () => {
  const names = ["fetch", "XMLHttpRequest", "WebSocket", "postMessage", "self", "window", "localStorage", "indexedDB", "importScripts", "setTimeout", "process", "require", "__atlas_forms_op", "__atlas_forms_query", "__atlas_forms_listen", "__atlas_forms_log"];
  for (const name of names) {
    const r = await once(`console.log(typeof ${name});`);
    if (r.status === "out_of_scope") continue; // refused before running: also unreachable
    assert.equal(r.status, "ok", `${name} ${JSON.stringify(r.error)}`);
    assert.equal(r.console[0].args[0].value, "undefined", name);
  }
  for (const code of ['eval("1");', 'Function("return 1")();', "(function () {}).constructor('return 1')();", "}); document; (function () {", "})(); while (true) {} (function () {", 'import("x");', "globalThis.document = 1;"]) {
    assert.notEqual((await once(code)).status, "ok", code);
  }
});

test("page APIs outside the contract say so instead of failing silently", async () => {
  for (const code of ['document.querySelector("#name").innerHTML = "<b>x</b>";', 'document.createElement("p");', 'document.querySelector("#name").style;', 'document.querySelectorAll("p");']) {
    const r = await once(code);
    assert.equal(r.status, "error", code);
    assert.equal(r.error.name, "UnsupportedApiError", code);
    assert.match(r.error.message, /not available in this workspace/);
  }
  assert.equal((await once('document.querySelector("#name").addEventListener("keydown", function () {});')).error.name, "UnsupportedEventError");
  const text = await once('document.querySelector("#confirmation").textContent = "<img src=x onerror=alert(1)>";');
  assert.equal(text.steps[0].readings[1].text, "<img src=x onerror=alert(1)>", "text stays text");
});

test("what a browser knows is given, or refused with advice: never undefined without a word", async () => {
  const known = await once('const f = document.querySelector("#name"); console.log(f.tagName, f.nodeName);');
  assert.deepEqual(known.console[0].args.map((a) => a.value), ["INPUT", "INPUT"]);
  for (const name of ["closest", "matches", "dataset", "parentElement", "children", "querySelector", "className", "type", "options", "valueAsNumber", "form", "checkValidity", "click", "cloneNode", "hidden", "hasAttribute", "removeChild", "select"]) {
    const r = await once(`console.log(document.querySelector("#name").${name});`);
    assert.equal(r.error?.name, "UnsupportedApiError", name);
    assert.match(r.error.message, new RegExp(`^${name} is not available in this workspace\\. [A-Z].*\\.$`), name);
  }
  for (const name of ["body", "title", "documentElement", "getElementsByClassName", "createTextNode"]) assert.equal((await once(`console.log(document.${name});`)).error?.name, "UnsupportedApiError", name);
  const messages = await once('console.error("a"); console.warn("b", 2); console.info("c");');
  assert.deepEqual(messages.console.map((c) => c.args.map((a) => a.value)), [["a"], ["b", 2], ["c"]]);
  // Read-only, as in a browser, and nothing new can be reached through them.
  assert.equal((await once('document.querySelector("#name").tagName = "SCRIPT";')).status, "error");
});

test("each evaluation starts from a fresh page and a fresh context", async () => {
  const code = 'const name = document.querySelector("#name");\nconsole.log(name.value === "");\nname.value = "left over";';
  for (let i = 0; i < 3; i++) assert.equal((await once(code)).console[0].args[0].value, true);
});

test("gestures follow what a user can do", async () => {
  const sub = item("submission");
  const run = (code, actions) => runner.evaluateForm({ code, document: sub.document, actions, observeIds: ["message", "status"] }).then((a) => a.result);
  const count = 'let n = 0;\ndocument.querySelector("#request").addEventListener("submit", function (event) { event.preventDefault(); n = n + 1; document.querySelector("#status").textContent = "" + n; });\n';
  const enter = { type: "submit", target: "request", value: null };
  assert.equal((await run(count, [enter, enter])).steps[2].readings[1].text, "2");
  const off = await run(count + 'document.querySelector("#send").disabled = true;', [enter, { type: "click", target: "send", value: null }]);
  assert.deepEqual(off.steps.map((s) => s.submitted), [null, null, null], "a disabled button blocks click and Enter");
  // { once: true } was ignored: the function ran at each click.
  const single = await run('let n = 0;\ndocument.querySelector("#send").addEventListener("click", function (event) { event.preventDefault(); n = n + 1; document.querySelector("#status").textContent = event.type + n + event.currentTarget.id; }, { once: true });', Array(3).fill({ type: "click", target: "send", value: null }));
  assert.equal(single.steps[1].readings[1].text, "click1send");
  assert.equal(single.steps.at(-1).readings[1].text, "click1send");
  const lost = await run("", [enter, enter]);
  assert.deepEqual(lost.steps.map((s) => s.submitted), [null, "unprevented"], "the page would be gone");
  const locked = await run('document.querySelector("#message").disabled = true;', [{ type: "input", target: "message", value: "hello" }]);
  assert.equal(locked.steps[1].readings[0].value, "");
});

test("a live session keeps its state, then refuses events once ended", () => {
  const debug = item("debugging");
  const first = runner.runForm({ code: debug.solution, document: debug.document }).result;
  assert.equal(first.status, "ok");
  const act = (runId, action) => runner.formEvent({ runId, action }).result;
  act(first.id, { type: "input", target: "quantity", value: "2" });
  act(first.id, { type: "submit", target: "basket-form", value: null });
  const again = act(first.id, { type: "submit", target: "basket-form", value: null });
  assert.match(JSON.stringify(again.document), /Basket: 4/);
  runner.runForm({ code: debug.starter, document: debug.document });
  assert.equal(act(first.id, { type: "submit", target: "basket-form", value: null }).error.name, "NoActiveSessionError");
});

// ---- Contract ------------------------------------------------------------

test("requests outside the contract are refused", () => {
  const base = { v: 1, type: "evaluate-form", id: "a", code: "", document: page, actions: [], observeIds: [] };
  assert.ok(P.validateFormsRequest(base).ok);
  const doc = (nodes) => ({ contract: P.FORMS_CONTRACT, nodes });
  const el = (tag, attrs = {}, children = []) => ({ type: "element", tag, attrs, children });
  const bad = {
    version: { ...base, v: 2 }, type: { ...base, type: "evaluate" }, extra: { ...base, expected: 1 }, id: { ...base, id: "a b" },
    code: { ...base, code: "x".repeat(P.FORMS_LIMITS.codeChars + 1) }, action: { ...base, actions: [{ type: "keydown", target: "name", value: null }] },
    many: { ...base, actions: Array(13).fill({ type: "submit", target: "signup", value: null }) }, twice: { ...base, observeIds: ["a", "a"] },
    script: { ...base, document: doc([el("script")]) }, img: { ...base, document: doc([el("img", { src: "x" })]) }, onclick: { ...base, document: doc([el("p", { onclick: "x" })]) },
    formaction: { ...base, document: doc([el("form", { novalidate: "", action: "https://example.com" })]) }, native: { ...base, document: doc([el("form")]) },
    password: { ...base, document: doc([el("input", { type: "password" })]) }, file: { ...base, document: doc([el("input", { type: "file" })]) },
    ids: { ...base, document: doc([el("p", { id: "a" }), el("p", { id: "a" })]) }, proto: { ...base, document: doc([el("p", { constructor: "x" })]) }, tagProto: { ...base, document: doc([el("constructor")]) },
  };
  for (const [name, request] of Object.entries(bad)) assert.equal(P.validateFormsRequest(request).ok, false, name);
});

test("results must answer the request exactly", async () => {
  const request = { v: 1, type: "evaluate-form", id: "r", code: "", document: page, actions: [{ type: "focus", target: "name", value: null }], observeIds: ["name"] };
  const raw = { ...(await runner.evaluateForm({ code: "", document: page, actions: request.actions, observeIds: ["name"] })).result, id: "r" };
  const ok = (change, req = request) => { const r = structuredClone(raw); change(r); return P.validateFormsResult(r, req).ok; };
  assert.ok(ok(() => {}));
  const bad = {
    id: (r) => { r.id = "other"; }, kind: (r) => { r.kind = "form-run"; }, extra: (r) => { r.passed = true; }, status: (r) => { r.status = "passed"; },
    short: (r) => { r.steps.pop(); }, long: (r) => { r.steps.push(r.steps[0]); }, reading: (r) => { r.steps[0].readings[0].id = "email"; },
    ghost: (r) => { r.steps[0].readings[0].exists = false; }, early: (r) => { r.steps[0].submitted = "unprevented"; }, error: (r) => { r.error = { name: "E", message: "m", line: null, column: null }; },
    failure: (r) => { r.status = "timeout"; }, document: (r) => { r.document.nodes[0].tag = "script"; }, focus: (r) => { r.focus = "<b>"; }, timing: (r) => { r.timings.totalMs = -1; },
  };
  for (const [name, change] of Object.entries(bad)) assert.equal(ok(change), false, name);
});

test("typed values are cleaned as a browser does", () => {
  for (const [type, raw, value] of [["text", "a\nb", "ab"], ["email", " a@b.c ", "a@b.c"], ["number", "3", "3"], ["number", "-2.5", "-2.5"], ["number", "abc", ""], ["number", "1.", ""], ["number", "+1", ""], ["number", "", ""], ["number", "0x10", ""]]) {
    assert.equal(P.sanitizeFormValue(type, raw), value, `${type} ${JSON.stringify(raw)}`);
  }
});

// ---- Storage -------------------------------------------------------------

const at = (n) => new Date(Date.UTC(2026, 11, 25, 10, 0, n)).toISOString();
const reading = item("reading");
const passing = await observe(reading, 4, reading.solution);
const failing = await observe(reading, 4, reading.starter);
const attempt = (data, observations, n, seed = 4) => S.saveFormsAttempt(data, { activityId: reading.id, code: "x", seed, observations, at: at(n) });
const status = (data) => S.formsEvidence(data).skills["web.forms-read.apply"].status;

test("evidence: independent, with help, and never removed by a later failure", () => {
  const alone = S.createFormsData();
  attempt(alone, failing, 1);
  assert.equal(status(alone), "not-yet");
  attempt(alone, passing, 2);
  S.saveFormsAssistance(alone, { activityId: reading.id, kind: "hint", index: 1, at: at(3) });
  attempt(alone, failing, 4);
  assert.equal(status(alone), "independent");
  const helped = S.createFormsData();
  S.saveFormsAssistance(helped, { activityId: reading.id, kind: "solution", at: at(5) });
  attempt(helped, passing, 1); // the clock went back: help still counts
  assert.equal(status(helped), "with-help");
  assert.ok(S.validateFormsData(alone) && S.validateFormsData(helped));
});

test("a stored record cannot claim a result", () => {
  const data = S.createFormsData();
  attempt(data, failing, 1);
  const claim = structuredClone(data);
  claim.attempts[0].passed = true;
  assert.throws(() => S.validateFormsData(claim), /invalid attempt/);
  const future = structuredClone(data);
  Object.assign(future.attempts[0], { version: 9, evaluationRef: `atlas:${reading.id}@9`, observations: passing });
  assert.ok(S.validateFormsData(future), "kept");
  assert.equal(S.formsEvidence(future).unrecognised, 1);
  assert.equal(status(future), "none", "not credited");
  assert.throws(() => S.saveFormsAttempt(data, { activityId: reading.id, code: "", seed: 4, observations: [], at: at(2) }), /do not match/);
});

test("history is bounded and keeps the evidence", () => {
  const data = S.createFormsData();
  const first = attempt(data, passing, 0);
  for (let n = 1; n < 60; n++) attempt(data, failing, n);
  assert.equal(data.attempts.length, S.FORMS_STORAGE_LIMITS.attemptsPerWork);
  assert.ok(data.attempts.some((a) => a.id === first));
  assert.equal(data.revisions[reading.id].length, S.FORMS_STORAGE_LIMITS.revisionsPerWork);
  assert.ok(S.validateFormsData(data));
});

test("typing is grouped into one revision; tests always keep theirs", () => {
  const data = S.createFormsData();
  for (const [n, code] of [[0, "a"], [10, "ab"], [20, "abc"]]) S.saveFormsDraft(data, { activityId: reading.id, code, at: at(n) });
  assert.deepEqual(data.revisions[reading.id].map((r) => r.code), ["abc"]);
  attempt(data, failing, 30);
  S.saveFormsDraft(data, { activityId: reading.id, code: "abcd", at: at(31) });
  assert.deepEqual(data.revisions[reading.id].map((r) => r.kind), ["autosave", "check", "autosave"]);
});

test("the section is optional: documents without it do not change", () => {
  const doc = createAtlasState();
  assert.equal(Object.hasOwn(doc, "forms"), false);
  assert.equal(validateAtlasState(doc), true);
  const forms = S.createFormsData();
  attempt(forms, passing, 1);
  assert.equal(validateAtlasState({ ...doc, forms }), true);
  assert.throws(() => validateAtlasState({ ...doc, forms: { ...forms, version: S.FORMS_STATE_VERSION + 1 } }), { name: "AtlasNewerVersionError" });
  assert.throws(() => validateAtlasState({ ...doc, forms: { ...forms, extra: 1 } }));
});

test("backup round trip: added once, then duplicates, and conflicts keep this device", () => {
  const forms = S.createFormsData();
  attempt(forms, passing, 1);
  S.saveFormsAssistance(forms, { activityId: reading.id, kind: "hint", index: 1, at: at(2) });
  const source = { ...createAtlasState(), forms };
  const backup = JSON.parse(serializeAtlasBackup(exportAtlasBackup(source)));
  const merged = mergeAtlasBackup(createAtlasState(), backup).state;
  assert.deepEqual(merged.forms, forms);
  assert.equal(status(merged.forms), "independent");
  const again = S.mergeFormsData(merged.forms, forms);
  assert.equal(again.report.totals.added, 0);
  assert.equal(again.report.totals.conflicts, 0);
  assert.deepEqual(again.data, merged.forms);
  const altered = structuredClone(forms);
  altered.attempts[0].observations = failing;
  altered.drafts[reading.id].code = "other";
  const conflict = S.mergeFormsData(forms, altered);
  assert.equal(conflict.report.totals.conflicts, 2);
  assert.deepEqual(conflict.data, forms);
});

test("a store that cannot save never confirms", async () => {
  const store = createAtlasMemoryStore({ problem: "blocked" });
  const result = await store.updateForms((data, now) => S.saveFormsDraft(data, { activityId: reading.id, code: "x", at: now }));
  assert.equal(result.ok, false);
  assert.equal(store.confirmedSnapshot().forms, undefined);
});
