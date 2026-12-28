// Many checks in Modules 2 and 3 never stop ATLAS from saving, and never cost
// anything in the passport.
import assert from "node:assert/strict";
import test from "node:test";
import { createNodeFormsRunner } from "../tests/forms-node-runtime.mjs";
import { atlasEvidence, createAtlasState, exportAtlasBackup, mergeAtlasBackup, previewAtlasImportOutcome, parseAtlasBackup, supersededJsAttempts, utf8ByteLength, validateAtlasStateStructure } from "./contract.mjs";
import * as C from "./forms-curriculum.mjs";
import * as S from "./forms-storage.mjs";
import { ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS as HELP, ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";
import { evaluateAtlasJsCurriculumScenario, getAtlasJsCurriculumPlan, summarizeAtlasJsCurriculumEvaluation } from "./js-curriculum.mjs";
import { ATLAS_JS_DOM_WORK_ITEMS, evaluateAtlasJsDomScenario, getAtlasJsDomPlan, summarizeAtlasJsDomEvaluation } from "./js-dom-curriculum.mjs";
import { appendAtlasJsAssistanceEvent, applyAtlasJsCheck, createAtlasJsAttemptFromSummary, createAtlasJsData, createStoredAtlasJsAssistanceEvent } from "./js-storage.mjs";
import { ATLAS_LIMITS } from "./limits.mjs";
import { latestWorkDate, makeRoom } from "./storage.mjs";

const size = (state) => utf8ByteLength(JSON.stringify(state));
const T = Date.UTC(2026, 11, 25);
const iso = (n) => new Date(T + n * 60000).toISOString();
const answer = (observation, extra = {}) => ({
  type: "result",
  result: {
    v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok", validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
    observation, domReadings: [], console: [], snapshotHtml: null, elements: null, error: null, timings: { executeMs: 1, totalMs: 2 }, ...extra,
  },
});
const page = (s, good) => {
  const ids = [...new Set([...s.observeIds, ...Object.keys(s.expectedClasses)])];
  const text = (id) => (good && s.observeIds.includes(id) ? s.expectedTexts[id] : "");
  return answer({ type: "undefined", value: null }, {
    domReadings: s.observeIds.map((id) => ({ id, exists: true, text: text(id) })), elements: [],
    snapshotHtml: `<main id="snap">${ids.map((id) => `<p id="${id}"${s.expectedClasses[id]?.length ? ` class="${s.expectedClasses[id].join(" ")}"` : ""}>${text(id).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`).join("")}</main>`,
  });
};
const MODULES = [
  { items: ATLAS_JS_MODULE2_WORK_ITEMS, plan: getAtlasJsCurriculumPlan, grade: evaluateAtlasJsCurriculumScenario, sum: summarizeAtlasJsCurriculumEvaluation, reply: (s, good) => answer(good ? { type: s.expectedType, value: s.expectedValue } : { type: "string", value: "wrong" }) },
  { items: ATLAS_JS_DOM_WORK_ITEMS, plan: getAtlasJsDomPlan, grade: evaluateAtlasJsDomScenario, sum: summarizeAtlasJsDomEvaluation, reply: page },
];
const summaries = new Map();
for (const m of MODULES) for (const item of m.items) for (const good of [true, false]) for (const help of [0, 1]) {
  const plan = m.plan(item.id);
  summaries.set(`${item.id} ${good} ${help}`, m.sum(item, plan.scenarios.map((s) => m.grade(item, s, m.reply(s, good))), {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: help, solutionConsulted: false, solutionConsultations: 0,
  }));
}

let n = 0, notes = "", owner = "";
// One check on every exercise of Modules 2 and 3. With help from round 20 on.
function round(state, r, good) {
  state.javascript ??= createAtlasJsData();
  for (const m of MODULES) for (const item of m.items) {
    const at = iso(++n), help = r >= 20 ? [`help${owner}-${item.id}`] : [];
    if (r === 20) appendAtlasJsAssistanceEvent(state.javascript, createStoredAtlasJsAssistanceEvent({ id: help[0], itemId: item.id, kind: HELP.hint, hintIndex: 1, at, sequence: 0 }));
    const attempt = createAtlasJsAttemptFromSummary(summaries.get(`${item.id} ${good} ${help.length}`), { id: `a${n}`, at, codeRevisionId: `r${n}`, assistanceEventIds: help });
    applyAtlasJsCheck(state.javascript, { activityId: item.id, code: `${item.solutionCode}\n// ${r}${notes}`, attempt, at });
  }
}
const both = (state) => [state.javascript, state.javascript.module3];
const passport = (state) => Object.fromEntries(Object.entries(atlasEvidence(state).skills).map(([id, s]) => [id, [s.status, s.firstEvidenceAt, s.lastEvidenceAt, s.lastAttemptAt]]));
const PASS_ROUNDS = [5, 6, 7, 22, 23];

test("sixty checks on every exercise: saving and the backup stay possible, the passport does not change", () => {
  const full = createAtlasState(), light = createAtlasState();
  n = 0;
  for (let r = 0; r < 60; r++) round(full, r, PASS_ROUNDS.includes(r));
  assert.ok(size(full) > ATLAS_LIMITS.stateBytes, "without a shorter history, this work could no longer be saved");
  n = 0;
  for (let r = 0; r < 60; r++) { round(light, r, PASS_ROUNDS.includes(r)); makeRoom(light); }
  validateAtlasStateStructure(light);
  assert.ok(size(light) <= ATLAS_LIMITS.largeStateBytes + 200000, String(size(light)));
  assert.deepEqual(parseAtlasBackup(JSON.parse(JSON.stringify(exportAtlasBackup(light)))).data.javascript, light.javascript);
  for (const [a, b] of both(light).map((c, i) => [c, both(full)[i]])) {
    assert.deepEqual(a.drafts, b.drafts);
    assert.deepEqual(a.assistanceEvents, b.assistanceEvents);
    assert.deepEqual(a.attempts, b.attempts.filter((x) => a.attempts.some((y) => y.id === x.id)), "what stays is untouched, in the same order");
  }
  // Read without the size check of the whole document: the facts are compared, not the limit.
  const slim = { ...createAtlasState(), javascript: { ...full.javascript, revisions: full.javascript.revisions } };
  const trimmed = structuredClone(slim);
  for (const c of both(trimmed)) { const drop = supersededJsAttempts(c, 25); c.attempts = c.attempts.filter((a) => !drop.has(a)); for (const [id, list] of Object.entries(c.revisions)) c.revisions[id] = list.filter((v) => c.attempts.some((a) => a.codeRevisionId === v.id)); }
  assert.deepEqual(passport(light), passport(trimmed));
  for (const [status, first] of Object.values(passport(light)).filter(([s]) => s !== "none")) assert.deepEqual([status, first < iso(14 * 6 + 1)], ["independent", true]);
});

test("the first and last evidence stay, whatever comes after", () => {
  const state = createAtlasState();
  n = 0;
  for (let r = 0; r < 24; r++) round(state, r, PASS_ROUNDS.includes(r));
  for (const container of both(state)) {
    const before = structuredClone(container), drop = supersededJsAttempts(container, 1);
    assert.deepEqual(container, before, "nothing is changed here");
    const id = container.attempts[0].activityId;
    const kept = container.attempts.filter((a) => a.activityId === id && !drop.has(a));
    assert.deepEqual(kept.map((a) => a.outcome), ["independent", "independent", "with-help", "with-help"], "first and last pass on your own, then with guidance; the last one is also the newest");
    const old = structuredClone(container);
    old.attempts.forEach((a) => { a.version = 1; a.evaluationRef = a.evaluationRef.replace(/@\d+$/, "@1"); });
    assert.equal(supersededJsAttempts(old, 1).size, 0, "an older edition is never shortened");
  }
});

test("plans and grades kept in memory never hide a changed record", async () => {
  const state = createAtlasState();
  n = 0;
  round(state, 0, true);
  validateAtlasStateStructure(state);
  validateAtlasStateStructure(state);
  for (const container of both(state)) {
    for (const change of [(a) => { a.results[0].expectedDisplay += "x"; }, (a) => { a.results[0].label += "x"; }, (a) => { a.seed = a.seed + 1; a.results.at(-1).scenarioId += "x"; }, (a) => { a.results[0].checkId = a.results.at(-1).checkId + "x"; }]) {
      const attempt = container.attempts.at(-1), before = structuredClone(attempt);
      change(attempt);
      assert.throws(() => validateAtlasStateStructure(state), /attempt/i);
      container.attempts[container.attempts.length - 1] = before;
    }
  }
  validateAtlasStateStructure(state);

  const runner = await createNodeFormsRunner(), item = C.FORMS_ALL_ITEMS[0], forms = S.createFormsData(), facts = [];
  for (const s of C.buildFormsPlan(item, 4)) facts.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: C.withHarness(item.solution, s.append), document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
  S.saveFormsAttempt(forms, { activityId: item.id, code: item.solution, seed: 4, observations: facts, at: iso(1) });
  const [good] = forms.attempts, empty = facts.map(() => ({ error: "TypeError" }));
  assert.equal(S.formsVerdict(forms, good).passed, true);
  assert.deepEqual(S.formsVerdict(forms, good), S.formsVerdict(forms, structuredClone(good)));
  assert.equal(S.formsVerdict(forms, { ...good, observations: facts.slice(1) }).known, false, "facts that do not fit are still refused");
  assert.equal(S.formsVerdict(forms, { ...good, observations: empty }).passed, false);
  S.saveFormsAssistance(forms, { activityId: item.id, kind: "hint", index: 1, at: iso(0) });
  assert.equal(S.formsVerdict(forms, good).outcome, "independent", "a later hint never rewrites a historical attempt");
  const nextId = S.saveFormsAttempt(forms, { activityId: item.id, code: item.solution, seed: 4, observations: facts, at: iso(2) });
  assert.equal(S.formsVerdict(forms, forms.attempts.find((a) => a.id === nextId)).outcome, "with-help", "the known assistance applies to a new attempt");
});

test("every ATLAS exercise checked many times: the whole document can still be exported", async () => {
  const runner = await createNodeFormsRunner();
  const seen = new Map();
  for (const item of C.FORMS_ALL_ITEMS) {
    const facts = C.isRuleItem(item) ? C.observeRules(item, item.solution) : [];
    for (const s of C.isRuleItem(item) ? [] : C.buildFormsPlan(item, 4)) facts.push(C.observeFormsResult(s, (await runner.evaluateForm({ code: C.withHarness(item.solution, s.append), document: s.document ?? item.document, actions: s.actions, observeIds: s.observeIds })).result));
    seen.set(item, facts);
  }
  const state = createAtlasState();
  state.forms = S.createFormsData();
  n = 0;
  for (let r = 0; r < 40; r++) {
    round(state, r, r % 3 === 0);
    for (const [item, observations] of seen) S.saveFormsAttempt(state.forms, { activityId: item.id, code: `${item.solution}\n// ${r}`, seed: 4, observations, at: iso(++n) });
    makeRoom(state);
  }
  validateAtlasStateStructure(state);
  exportAtlasBackup(state);
  assert.ok(size(state) <= ATLAS_LIMITS.veryLargeStateBytes, String(size(state)));
});

test("two devices, each with a long history, can still be put together", () => {
  const device = (first, passRound) => {
    const state = createAtlasState();
    n = first;
    owner = `-${first}`;
    for (let r = 0; r < 40; r++) { round(state, r, r === passRound); makeRoom(state); }
    return state;
  };
  notes = " my own notes".repeat(300);
  const here = device(0, 3), there = device(5000, 25);
  notes = owner = "";
  assert.ok(size(here) + size(there) > ATLAS_LIMITS.stateBytes, "together, they are above the limit");
  const { state, report } = mergeAtlasBackup(here, JSON.parse(JSON.stringify(exportAtlasBackup(there))));
  assert.ok(size(state) <= ATLAS_LIMITS.veryLargeStateBytes, String(size(state)));
  assert.ok(report.dropped > 0, "what was left out is counted");
  assert.equal(previewAtlasImportOutcome(here, exportAtlasBackup(there)).dropped, report.dropped, "and announced before the import");
  exportAtlasBackup(state);
  for (const [id, [status, first]] of Object.entries(passport(here))) {
    if (status !== "none") assert.deepEqual(passport(state)[id].slice(0, 2), [status, first], id);
  }
  // The newest evidence of the other device is there too.
  for (const [id, [status, , last]] of Object.entries(passport(there))) if (status !== "none") assert.equal(passport(state)[id][2], last, id);
});

test("new work is never dated before what the exercise already holds", () => {
  const state = createAtlasState();
  n = 0;
  round(state, 0, true);
  const id = state.javascript.attempts[0].activityId, last = state.javascript.attempts[0].at;
  assert.equal(latestWorkDate(state, id, iso(-9999)), last);
  assert.equal(latestWorkDate(state, id, iso(9999)), iso(9999), "a normal clock is used as it is");
  assert.equal(latestWorkDate(state, "atlas.html-document", iso(-9999)), iso(-9999), "another exercise does not count");
  const later = iso(500);
  appendAtlasJsAssistanceEvent(state.javascript, createStoredAtlasJsAssistanceEvent({ id: "h", itemId: id, kind: HELP.hint, hintIndex: 1, at: later, sequence: 0 }));
  assert.equal(latestWorkDate(state, id, iso(1)), later, "help already opened counts too");
  assert.equal(latestWorkDate(null, id, last), last);
});
