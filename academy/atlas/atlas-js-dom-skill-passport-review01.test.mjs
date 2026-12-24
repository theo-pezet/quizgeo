// ATLAS JS DOM SKILL PASSPORT REVIEW 01 — permanent Node tests for
// JSDOM-PASS-001: no-op / state-preservation-only evidence must not credit
// web.js-dom-select.apply in the Module 3 project, bounded seed campaign,
// corrected @5 mapping, frozen @4 readability with an explicit historical
// eligibility rule, legitimate partial/autonomous proof preservation and
// backup round-trips. No stored result is rewritten.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  createAtlasState,
  exportAtlasBackup,
  parseAtlasBackup,
  mergeAtlasBackup,
  creditedSkills,
  atlasEvidence,
  ATLAS_EVIDENCE_POLICY,
} from "./contract.mjs";
import {
  ATLAS_JS_DOM_ACTIVITIES,
  ATLAS_JS_DOM_DEFAULT_SEED,
  ATLAS_JS_DOM_HISTORICAL_REEVALUATION_REASON,
  ATLAS_JS_DOM_POLICY,
  ATLAS_JS_DOM_PROJECT,
  ATLAS_JS_DOM_REFERENTIALS,
  ATLAS_JS_DOM_SUPERSEDED_POLICY,
  ATLAS_JS_DOM_SUPERSEDED_POLICY_V3,
  ATLAS_JS_DOM_SUPERSEDED_VERSION,
  ATLAS_JS_DOM_SUPERSEDED_VERSION_V3,
  ATLAS_JS_DOM_VERSION,
  ATLAS_JS_DOM_WORK_ITEMS,
  evaluateAtlasJsDomScenario,
  getAtlasJsDomHistoricalCreditEligibility,
  getAtlasJsDomItem,
  getAtlasJsDomPlan,
  getAtlasJsDomReferential,
  summarizeAtlasJsDomEvaluation,
} from "./js-dom-curriculum.mjs";
import {
  applyAtlasJsCheck,
  createAtlasJsAttemptFromSummary,
  createAtlasJsData,
  validateAtlasJsData,
} from "./js-storage.mjs";

const T0 = "2026-12-24T09:00:00.000Z";
const T1 = "2026-12-24T09:01:00.000Z";
const T2 = "2026-12-24T09:02:00.000Z";
const PROJECT_ID = "atlas.js-dom-interactive-cart";
const AFFECTED_SEEDS = [0, 14, 15, 20, 35, 37, 41, 50, 54, 65, 66, 69, 86, 93, 99, 103, 127];

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function documentSnapshotForNoop(scenario) {
  const byId = new Map();
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    if (node.type === "element" && typeof node.attrs?.id === "string" && !byId.has(node.attrs.id)) byId.set(node.attrs.id, node);
    for (const child of node.children ?? []) walk(child);
  };
  for (const root of scenario.document?.nodes ?? []) walk(root);
  const textOf = (node) => {
    if (!node || typeof node !== "object") return "";
    if (node.type === "text") return String(node.text ?? "");
    return (node.children ?? []).map(textOf).join("");
  };
  const ids = [...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])];
  const snapshotHtml = `<main id="snap">${ids.map((id) => {
    const node = byId.get(id);
    if (!node) return "";
    const cls = typeof node.attrs?.class === "string" ? node.attrs.class.trim() : "";
    return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${escapeHtml(textOf(node))}</p>`;
  }).join("")}</main>`;
  const domReadings = scenario.observeIds.map((id) => {
    const node = byId.get(id);
    return { id, exists: Boolean(node), text: node ? textOf(node) : "" };
  });
  return { snapshotHtml, domReadings };
}

// Exact no-op evaluation response: the learner code executes successfully but
// leaves the initial virtual DOM fixture untouched for every scenario.
function noopResponse(scenario) {
  const { snapshotHtml, domReadings } = documentSnapshotForNoop(scenario);
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "jsdom-pass-review01-noop", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings,
      console: [],
      snapshotHtml,
      elements: [],
      error: null,
      timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function expectedResponse(scenario) {
  const ids = [...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])];
  const snapshotHtml = `<main id="snap">${ids.map((id) => {
    const cls = scenario.expectedClasses[id]?.join(" ") || "";
    const text = scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : "";
    return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${escapeHtml(text)}</p>`;
  }).join("")}</main>`;
  return {
    type: "result",
    result: {
      v: 1, type: "result", id: "jsdom-pass-review01-expected", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: scenario.observeIds.map((id) => ({ id, exists: true, text: scenario.expectedTexts[id] })),
      console: [],
      snapshotHtml,
      elements: [],
      error: null,
      timings: { executeMs: 1, totalMs: 2 },
    },
  };
}

function planMeta(plan) {
  return {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
    solutionConsulted: false,
    solutionConsultations: 0,
  };
}

function noopResults(itemId, seed, version = undefined) {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId, { seed, ...(version === undefined ? {} : { version }) });
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, noopResponse(scenario)));
  return { item, plan, results };
}

function noopSummary(itemId, seed) {
  const { item, plan, results } = noopResults(itemId, seed);
  return { summary: summarizeAtlasJsDomEvaluation(item, results, planMeta(plan)), plan, results };
}

function aggregateStatus(statuses) {
  if (statuses.includes("not-evaluated")) return "not-evaluated";
  if (statuses.includes("failed")) return "failed";
  return "passed";
}

function legacyV4ProjectAttempt({ id, seed, results, at = T1, codeRevisionId = `rev-${id}` }) {
  const item = getAtlasJsDomItem(PROJECT_ID);
  const ref = getAtlasJsDomReferential(item, 4);
  assert.ok(ref);
  const passedCount = results.filter((result) => result.status === "passed").length;
  const failedCount = results.filter((result) => result.status === "failed").length;
  const notEvaluatedCount = results.filter((result) => result.status === "not-evaluated").length;
  const gates = {
    "sync-subset": results.some((result) => result.status === "not-evaluated" && ["out-of-scope", "syntax-error", "code-too-large"].includes(result.reasonCode)) ? "failed" : notEvaluatedCount > 0 ? "not-evaluated" : "passed",
    "observations-valid": notEvaluatedCount > 0 ? "not-evaluated" : "passed",
  };
  const checkStatuses = Object.fromEntries(ref.checks.map((checkId) => [
    checkId,
    aggregateStatus(results.filter((result) => result.checkId === checkId).map((result) => result.status)),
  ]));
  const gatesPassed = Object.values(gates).every((status) => status === "passed");
  const skills = ref.skills.map((skill) => {
    const mapped = ref.skillChecks[skill];
    const statuses = mapped.map((checkId) => checkStatuses[checkId] ?? "not-evaluated");
    let status;
    if (!gatesPassed) status = "not-evaluated";
    else if (statuses.some((entry) => entry === "not-evaluated")) status = "not-evaluated";
    else if (statuses.every((entry) => entry === "passed")) status = "demonstrated";
    else status = "not-demonstrated";
    return { id: skill, status };
  });
  return {
    id,
    activityId: PROJECT_ID,
    version: 4,
    evaluationRef: `atlas:${PROJECT_ID}@4`,
    contract: "atlas-js-dom-curriculum@1",
    moduleVersion: ATLAS_JS_DOM_SUPERSEDED_VERSION,
    policy: ATLAS_JS_DOM_SUPERSEDED_POLICY,
    at,
    seed,
    codeRevisionId,
    status: notEvaluatedCount > 0 ? "not-evaluated" : passedCount === results.length ? "passed" : "failed",
    outcome: notEvaluatedCount > 0 ? "not-evaluated" : passedCount === results.length ? "independent" : passedCount > 0 ? "partial" : "failed",
    assistance: "independent",
    hintsUsed: 0,
    solutionConsulted: false,
    solutionConsultations: 0,
    assistanceEventIds: [],
    passedCount,
    failedCount,
    notEvaluatedCount,
    total: results.length,
    fixedScenarioCount: results.filter((result) => !result.generated).length,
    generatedScenarioCount: results.filter((result) => result.generated).length,
    reasonCode: null,
    gates,
    checks: [
      ...Object.entries(gates).map(([gateId, status]) => ({ id: gateId, kind: "gate", status })),
      ...ref.checks.map((checkId) => ({ id: checkId, kind: "check", status: checkStatuses[checkId] })),
    ],
    skills,
    results: results.map((result) => ({
      scenarioId: result.scenarioId,
      label: result.label,
      status: result.status,
      reasonCode: result.reasonCode,
      expectedDisplay: result.expectedDisplay,
      observedDisplay: result.observedDisplay,
      explanation: result.explanation,
      technical: result.technical ?? "",
      generated: result.generated,
      checkId: result.checkId,
    })),
  };
}

function dataWithLegacyV4Attempt(attempt) {
  const data = createAtlasJsData();
  const item = getAtlasJsDomItem(PROJECT_ID);
  data.module3.drafts[PROJECT_ID] = { code: item.solutionCode, updatedAt: attempt.at };
  data.module3.revisions[PROJECT_ID] = [{ id: attempt.codeRevisionId, at: attempt.at, kind: "check", code: item.solutionCode }];
  data.module3.attempts.push(attempt);
  return data;
}

test("JSDOM-PASS-001: @5 current edition and frozen @4/@3/@2/@1 referentials preserve the corrected mapping", () => {
  assert.equal(ATLAS_JS_DOM_VERSION, "atlas-js-module3@5");
  assert.equal(ATLAS_JS_DOM_POLICY, "atlas-js-module3-durable@5");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION, "atlas-js-module3@4");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY, "atlas-js-module3-durable@4");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION_V3, "atlas-js-module3@3");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY_V3, "atlas-js-module3-experimental@3");
  assert.equal(Object.keys(ATLAS_JS_DOM_REFERENTIALS).length, 35);
  const currentProject = getAtlasJsDomItem(PROJECT_ID);
  const currentRef = getAtlasJsDomReferential(currentProject);
  assert.equal(currentProject.version, 5);
  assert.equal(currentRef.version, 5);
  assert.equal(currentRef.durableCredit, true);
  assert.equal(currentRef.persisted, true);
  assert.deepEqual([...currentRef.skillChecks["web.js-dom-select.apply"]], ["cart-empty-state", "cart-add-updates"]);
  for (const version of [1, 2, 3, 4]) {
    const frozen = getAtlasJsDomReferential(currentProject, version);
    assert.ok(frozen);
    assert.equal(frozen.version, version);
    assert.equal(frozen.durableCredit, version === 4);
    assert.equal(frozen.persisted, version >= 3);
    assert.deepEqual([...frozen.skillChecks["web.js-dom-select.apply"]], ["cart-empty-state"]);
  }
  // The five other applied project skills keep the same mappings; only the
  // vulnerable selection mapping is corrected in @5.
  for (const skill of currentRef.skills.filter((id) => id !== "web.js-dom-select.apply")) {
    assert.deepEqual([...currentRef.skillChecks[skill]], [...getAtlasJsDomReferential(currentProject, 4).skillChecks[skill]]);
  }
  assert.equal(getAtlasJsDomItem(PROJECT_ID).evaluationRef, `atlas:${PROJECT_ID}@5`);
  assert.ok(ATLAS_EVIDENCE_POLICY.javascriptRule.includes("atlas-js-module3@5"));
  assert.ok(ATLAS_EVIDENCE_POLICY.javascriptRule.includes("JSDOM-PASS-001"));
});

test("JSDOM-PASS-001 campaign: no-op code credits no Module 3 skill across seeds 0..127 for all seven items", () => {
  const affected = [];
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    for (let seed = 0; seed < 128; seed += 1) {
      const { summary } = noopSummary(item.id, seed);
      assert.deepEqual([...summary.demonstratedSkills], [], `${item.id} seed ${seed}`);
      if (item.id === PROJECT_ID && summary.checks.find((check) => check.id === "cart-empty-state").status === "passed") {
        affected.push(seed);
      }
    }
  }
  assert.deepEqual(affected, AFFECTED_SEEDS, "the 17 cart-empty-state no-op seeds are still bounded and accounted for");
  assert.equal(ATLAS_JS_DOM_ACTIVITIES.length, 6);
  assert.equal(ATLAS_JS_DOM_WORK_ITEMS.length, 7);
});

test("JSDOM-PASS-001: no-op project seeds 0 and default are stored @5 attempts but credit nothing", () => {
  for (const seed of [0, ATLAS_JS_DOM_DEFAULT_SEED]) {
    const { summary, plan, results } = noopSummary(PROJECT_ID, seed);
    assert.equal(summary.status, "failed", `seed ${seed}`);
    assert.notEqual(summary.outcome, "passed", `seed ${seed}`);
    assert.equal(summary.integrity.ok, true, `seed ${seed}`);
    assert.deepEqual([...summary.demonstratedSkills], [], `seed ${seed}`);
    const attempt = createAtlasJsAttemptFromSummary(summary, {
      id: `jsdom-pass-001-noop-v5-${seed}`,
      at: T1,
      codeRevisionId: `jsdom-pass-001-noop-v5-rev-${seed}`,
      assistanceEventIds: [],
    });
    assert.equal(attempt.version, 5);
    assert.equal(attempt.evaluationRef, `atlas:${PROJECT_ID}@5`);
    const data = createAtlasJsData();
    const item = getAtlasJsDomItem(PROJECT_ID);
    applyAtlasJsCheck(data, { activityId: PROJECT_ID, code: "const unused = 1;", attempt, at: T1 });
    assert.equal(validateAtlasJsData(data), true, `seed ${seed}`);
    assert.equal(data.module3.attempts.length, 1);
    const state = { ...createAtlasState(), javascript: data };
    assert.deepEqual(creditedSkills(state), {}, `seed ${seed}: no-op receives no credit`);
    const evidence = atlasEvidence(state);
    assert.equal(evidence.totals.skillsCredited, 0, `seed ${seed}`);
    assert.equal(evidence.experimental.length, 0, `seed ${seed}`);
    assert.equal(evidence.attempts.length, 1, `seed ${seed}`);
    const row = evidence.attempts[0];
    assert.equal(row.module, "module3");
    assert.equal(row.version, 5);
    assert.equal(row.durable, true);
    assert.equal(row.experimental, false);
    assert.deepEqual(row.creditedSkills, [], `seed ${seed}`);
    assert.deepEqual(row.historicalIneligibleSkills, [], `seed ${seed}`);
    assert.ok(results.length === plan.scenarios.length, `seed ${seed}`);
    for (const skill of ["web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply", "web.js-dom-events.apply", "web.js-dom-state.apply"]) {
      assert.equal(evidence.skills[skill].status, "not-yet", `${seed} ${skill}`);
      assert.equal(evidence.skills[skill].independent, 0, `${seed} ${skill}`);
    }
  }
});

test("JSDOM-PASS-001: historical @4 false-credit attempt stays readable and stored intact but cannot credit selection; new @5 evaluation is required", () => {
  const { plan, results } = noopResults(PROJECT_ID, 0, 4);
  assert.equal(plan.moduleVersion, "atlas-js-module3@4");
  const attempt = legacyV4ProjectAttempt({
    id: "jsdom-pass-001-v4-noop-seed-0",
    seed: 0,
    results,
    codeRevisionId: "jsdom-pass-001-v4-noop-rev",
  });
  // The old @4 stored skill/check results still say selection was demonstrated:
  // we must neither rewrite them nor silently credit that skill.
  assert.equal(attempt.version, 4);
  assert.equal(attempt.policy, ATLAS_JS_DOM_SUPERSEDED_POLICY);
  assert.equal(attempt.skills.find((skill) => skill.id === "web.js-dom-select.apply").status, "demonstrated");
  assert.equal(attempt.checks.find((check) => check.id === "cart-empty-state").status, "passed");
  const storedSnapshot = JSON.stringify(attempt);
  const data = dataWithLegacyV4Attempt(attempt);
  assert.equal(validateAtlasJsData(data), true, "historical @4 attempt remains valid under its frozen referential");
  const state = { ...createAtlasState(), javascript: data };
  assert.deepEqual(creditedSkills(state), {}, "JSDOM-PASS-001 historical @4 false credit is removed from projection");
  const evidence = atlasEvidence(state);
  assert.equal(evidence.experimental.length, 0, "@4 is durable history, not @1/@2/@3 experimental history");
  assert.equal(evidence.totals.skillsCredited, 0);
  assert.equal(evidence.attempts.length, 1);
  const row = evidence.attempts[0];
  assert.equal(row.version, 4);
  assert.equal(row.evaluationRef, `atlas:${PROJECT_ID}@4`);
  assert.equal(row.durable, true);
  assert.equal(row.experimental, false);
  assert.deepEqual(row.creditedSkills, []);
  assert.deepEqual(row.historicalIneligibleSkills, ["web.js-dom-select.apply"]);
  assert.deepEqual(row.needsReevaluation, ["web.js-dom-select.apply"]);
  assert.equal(row.historicalIneligibleReasons["web.js-dom-select.apply"], ATLAS_JS_DOM_HISTORICAL_REEVALUATION_REASON);
  assert.equal(evidence.skills["web.js-dom-select.apply"].status, "not-yet");
  assert.deepEqual(getAtlasJsDomHistoricalCreditEligibility(attempt, getAtlasJsDomReferential(getAtlasJsDomItem(PROJECT_ID), 4), "web.js-dom-select.apply"), {
    eligible: false,
    reason: ATLAS_JS_DOM_HISTORICAL_REEVALUATION_REASON,
  });
  // Stored facts are never rewritten by projection or backup round-trips.
  assert.equal(JSON.stringify(data.module3.attempts[0]), storedSnapshot);
  const backup = exportAtlasBackup(state, T2);
  const parsed = parseAtlasBackup(structuredClone(backup));
  assert.equal(JSON.stringify(parsed.data.javascript.module3.attempts[0]), storedSnapshot);
  assert.equal(validateAtlasJsData(parsed.data.javascript), true);
  assert.deepEqual(creditedSkills(parsed.data), {});
  const restored = mergeAtlasBackup(createAtlasState(), backup);
  assert.equal(JSON.stringify(restored.state.javascript.module3.attempts[0]), storedSnapshot);
  assert.deepEqual(creditedSkills(restored.state), {});
  const restoredEvidence = atlasEvidence(restored.state);
  assert.deepEqual(restoredEvidence.attempts[0].needsReevaluation, ["web.js-dom-select.apply"]);
  assert.equal(restoredEvidence.totals.skillsCredited, 0);
  const again = mergeAtlasBackup(restored.state, backup);
  assert.equal(again.report.totals.added, 0);
  assert.deepEqual(again.state, restored.state);
});

test("JSDOM-PASS-001: authentic @4 native backup restores stored facts intact without false credit and requires @5 reevaluation", () => {
  const fixture = JSON.parse(readFileSync(new URL("../tests/fixtures/atlas-js/dom-v4-native-backup-v2.json", import.meta.url), "utf8"));
  const parsed = parseAtlasBackup(fixture);
  const attempt = parsed.data.javascript.module3.attempts[0];
  assert.equal(attempt.version, 4);
  assert.equal(attempt.evaluationRef, `atlas:${PROJECT_ID}@4`);
  assert.equal(attempt.moduleVersion, "atlas-js-module3@4");
  assert.equal(attempt.policy, "atlas-js-module3-durable@4");
  assert.equal(attempt.seed, 0);
  assert.equal(attempt.skills.find((skill) => skill.id === "web.js-dom-select.apply").status, "demonstrated");
  assert.equal(attempt.checks.find((check) => check.id === "cart-empty-state").status, "passed");
  const attemptSnapshot = JSON.stringify(attempt);
  assert.equal(validateAtlasJsData(parsed.data.javascript), true);
  assert.deepEqual(creditedSkills(parsed.data), {}, "authentic @4 JSDOM-PASS-001 false credit is never projected");
  const evidence = atlasEvidence(parsed.data);
  assert.equal(evidence.attempts.length, 1);
  assert.equal(evidence.attempts[0].evaluationRef, `atlas:${PROJECT_ID}@4`);
  assert.deepEqual(evidence.attempts[0].creditedSkills, []);
  assert.deepEqual(evidence.attempts[0].historicalIneligibleSkills, ["web.js-dom-select.apply"]);
  assert.deepEqual(evidence.attempts[0].needsReevaluation, ["web.js-dom-select.apply"]);
  assert.equal(evidence.attempts[0].historicalIneligibleReasons["web.js-dom-select.apply"], ATLAS_JS_DOM_HISTORICAL_REEVALUATION_REASON);
  assert.equal(evidence.totals.skillsCredited, 0);
  const restored = mergeAtlasBackup(createAtlasState(), fixture);
  assert.equal(validateAtlasJsData(restored.state.javascript), true);
  assert.equal(JSON.stringify(restored.state.javascript.module3.attempts[0]), attemptSnapshot);
  assert.deepEqual(creditedSkills(restored.state), {});
  assert.deepEqual(atlasEvidence(restored.state).attempts[0].needsReevaluation, ["web.js-dom-select.apply"]);
  const doubleImport = mergeAtlasBackup(restored.state, fixture);
  assert.equal(doubleImport.report.totals.added, 0);
  assert.deepEqual(doubleImport.state, restored.state);
});

test("JSDOM-PASS-001: legitimate @4 autonomous and partial proofs remain credited, including unaffected skills and effective selection", () => {
  const item = getAtlasJsDomItem(PROJECT_ID);
  const plan = getAtlasJsDomPlan(PROJECT_ID, { seed: 0, version: 4 });
  const passing = plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, expectedResponse(scenario)));
  const fullAttempt = legacyV4ProjectAttempt({
    id: "jsdom-pass-001-v4-full-seed-0",
    seed: 0,
    results: passing,
    codeRevisionId: "jsdom-pass-001-v4-full-rev",
  });
  const fullData = dataWithLegacyV4Attempt(fullAttempt);
  assert.equal(validateAtlasJsData(fullData), true);
  const fullState = { ...createAtlasState(), javascript: fullData };
  assert.deepEqual(creditedSkills(fullState), {
    "web.js-dom-select.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-text.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-classes.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-events.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-state.apply": { independent: true, withHelp: false, attempts: 1 },
  });
  assert.deepEqual(atlasEvidence(fullState).attempts[0].historicalIneligibleSkills, []);
  assert.equal(atlasEvidence(fullState).attempts[0].needsReevaluation.length, 0);

  // Partial @4 proof that really updates the cart on Add/discount scenarios
  // (fails only Reset) preserves selection + text + classes, while events and
  // state remain uncredited: no all-or-nothing retrofit.
  const resetIds = new Set(plan.scenarios.filter((scenario) => scenario.checkId === "cart-reset").map((scenario) => scenario.id));
  const partialResults = plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(
    item,
    scenario,
    resetIds.has(scenario.id) ? noopResponse(scenario) : expectedResponse(scenario),
  ));
  const partialAttempt = legacyV4ProjectAttempt({
    id: "jsdom-pass-001-v4-partial-seed-0",
    seed: 0,
    results: partialResults,
    codeRevisionId: "jsdom-pass-001-v4-partial-rev",
  });
  const partialData = dataWithLegacyV4Attempt(partialAttempt);
  assert.equal(validateAtlasJsData(partialData), true);
  const partialState = { ...createAtlasState(), javascript: partialData };
  assert.deepEqual(creditedSkills(partialState), {
    "web.js-dom-select.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-text.apply": { independent: true, withHelp: false, attempts: 1 },
    "web.js-dom-classes.apply": { independent: true, withHelp: false, attempts: 1 },
  });
  const partialEvidence = atlasEvidence(partialState);
  assert.deepEqual(partialEvidence.attempts[0].historicalIneligibleSkills, []);
  assert.equal(partialEvidence.skills["web.js-dom-events.apply"].status, "not-yet");
  assert.equal(partialEvidence.skills["web.js-dom-state.apply"].status, "not-yet");

  // A new @5 full attempt credits normally using the corrected mapping.
  const plan5 = getAtlasJsDomPlan(PROJECT_ID, { seed: 0 });
  const results5 = plan5.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, expectedResponse(scenario)));
  const summary5 = summarizeAtlasJsDomEvaluation(item, results5, planMeta(plan5));
  assert.equal(summary5.status, "passed");
  assert.ok(summary5.demonstratedSkills.includes("web.js-dom-select.apply"));
  const attempt5 = createAtlasJsAttemptFromSummary(summary5, {
    id: "jsdom-pass-001-v5-full", at: T1, codeRevisionId: "jsdom-pass-001-v5-full-rev", assistanceEventIds: [],
  });
  const data5 = createAtlasJsData();
  applyAtlasJsCheck(data5, { activityId: PROJECT_ID, code: item.solutionCode, attempt: attempt5, at: T1 });
  assert.equal(validateAtlasJsData(data5), true);
  assert.deepEqual(Object.keys(creditedSkills({ ...createAtlasState(), javascript: data5 })).sort(), [
    "web.js-dom-classes.apply", "web.js-dom-events.apply", "web.js-dom-select.apply", "web.js-dom-state.apply", "web.js-dom-text.apply",
  ]);
});
