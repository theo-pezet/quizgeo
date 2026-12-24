// ATLAS Module 3 - JavaScript DOM & Events: permanent Node tests for the
// progressive curriculum content, versioned referentials (current durable @5,
// frozen durable @4 and experimental @1/@2/@3 history), reproducible fixed/generated DOM
// scenarios, trusted host-side grading, sanitized snapshot concordance,
// technical/out-of-scope distinctions and integrity-hardened summaries.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { validateSynchronousSource, JS_SYNC_SUBSET_CONTRACT } from "../../prototypes/atlas-js-isolation-poc/shared/js-subset.mjs";
import { validateHostPortMessage, validateDocumentModel } from "../../prototypes/atlas-js-isolation-poc/shared/protocol.mjs";
import { parseHtml, sanitizeHtml, walk, textContent } from "./html.mjs";
import {
  ATLAS_JS_DOM_CONTRACT,
  ATLAS_JS_DOM_MODULE_ID,
  ATLAS_JS_DOM_VERSION,
  ATLAS_JS_DOM_POLICY,
  ATLAS_JS_DOM_SUPERSEDED_VERSION,
  ATLAS_JS_DOM_SUPERSEDED_POLICY,
  ATLAS_JS_DOM_SUPERSEDED_VERSION_V3,
  ATLAS_JS_DOM_SUPERSEDED_POLICY_V3,
  ATLAS_JS_DOM_SUPERSEDED_VERSION_V2,
  ATLAS_JS_DOM_SUPERSEDED_POLICY_V2,
  ATLAS_JS_DOM_SUPERSEDED_VERSION_V1,
  ATLAS_JS_DOM_SUPERSEDED_POLICY_V1,
  ATLAS_JS_DOM_DEFAULT_SEED,
  ATLAS_JS_DOM_DURABLE_CREDIT,
  ATLAS_JS_DOM_GATES,
  ATLAS_JS_DOM_SKILLS,
  ATLAS_JS_DOM_DOCUMENT,
  ATLAS_JS_DOM_HTML,
  ATLAS_JS_DOM_ACTIVITIES,
  ATLAS_JS_DOM_PROJECT,
  ATLAS_JS_DOM_WORK_ITEMS,
  ATLAS_JS_DOM_MODULE,
  ATLAS_JS_DOM_REFERENTIALS,
  getAtlasJsDomItem,
  getAtlasJsDomReferential,
  domCurriculumDisplayList,
  isValidAtlasJsDomSeed,
  getAtlasJsDomPlan,
  evaluateAtlasJsDomScenario,
  createAtlasJsDomSkippedResult,
  summarizeAtlasJsDomEvaluation,
  classifyAtlasJsDomExecution,
} from "./js-dom-curriculum.mjs";
import { ATLAS_SKILLS, ATLAS_WORK_ITEMS } from "./content.mjs";
import { ATLAS_EVALUATION_REFERENTIALS } from "./contract.mjs";
import { ATLAS_JS_CURRICULUM_REFERENTIALS, ATLAS_JS_CURRICULUM_SKILLS, ATLAS_JS_MODULE2_WORK_ITEMS } from "./js-curriculum-content.mjs";

const EXPECTED_ITEMS = [
  ["atlas.js-dom-selecting", "Selecting page elements", "web.js-dom-select.apply"],
  ["atlas.js-dom-updating", "Updating page content", "web.js-dom-text.apply"],
  ["atlas.js-dom-classes", "Changing visual states", "web.js-dom-classes.apply"],
  ["atlas.js-dom-events", "Handling click events", "web.js-dom-events.apply"],
  ["atlas.js-dom-state", "Managing interactive state", "web.js-dom-state.apply"],
  ["atlas.js-dom-debugging", "Debugging DOM interactions", "web.js-dom-debugging.apply"],
];
const EXPECTED_FIXED = {
  "atlas.js-dom-selecting": 3,
  "atlas.js-dom-updating": 3,
  "atlas.js-dom-classes": 3,
  "atlas.js-dom-events": 5,
  "atlas.js-dom-state": 6,
  "atlas.js-dom-debugging": 9,
  "atlas.js-dom-interactive-cart": 10,
};
const EXPECTED_GENERATED = {
  "atlas.js-dom-selecting": 3,
  "atlas.js-dom-updating": 3,
  "atlas.js-dom-classes": 3,
  "atlas.js-dom-events": 3,
  "atlas.js-dom-state": 3,
  "atlas.js-dom-debugging": 3,
  "atlas.js-dom-interactive-cart": 5,
};

function itemCodeFields(item) {
  return [item.starterCode, item.solutionCode, item.guidedExample?.code ?? ""].join("\n");
}

function elementIdsFromDocument(document) {
  const ids = new Set();
  function visit(node) {
    if (node.type === "element") {
      if (node.attrs?.id) ids.add(node.attrs.id);
      for (const child of node.children ?? []) visit(child);
    }
  }
  for (const node of document.nodes) visit(node);
  return ids;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function snapshotFromScenario(scenario) {
  const allIds = [...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])];
  return `<main id="snapshot-root">${allIds.map((id) => {
    const classes = scenario.expectedClasses[id]?.join(" ") ?? "";
    const text = scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : "";
    return `<p id="${id}"${classes ? ` class="${classes}"` : ""}>${escapeHtml(text)}</p>`;
  }).join("")}</main>`;
}

function okValidation() {
  return { ok: true, code: "in-scope", message: `Source accepted by the synchronous subset validator (${JS_SYNC_SUBSET_CONTRACT}).`, line: null, column: null };
}

function responseForScenario(scenario, overrides = {}) {
  const snapshotHtml = overrides.snapshotHtml ?? snapshotFromScenario(scenario);
  const domReadings = overrides.domReadings ?? scenario.observeIds.map((id) => ({ id, exists: true, text: scenario.expectedTexts[id] }));
  const { snapshotHtml: _ignoredSnapshot, domReadings: _ignoredReadings, result: resultOverrides, ...envelopeOverrides } = overrides;
  return {
    type: "result",
    ...envelopeOverrides,
    result: {
      v: 1,
      type: "result",
      id: "js-eval-1",
      kind: "evaluation",
      status: "ok",
      validation: okValidation(),
      observation: { type: "undefined", value: null },
      domReadings,
      console: [],
      snapshotHtml,
      elements: [],
      error: null,
      timings: { executeMs: 1, totalMs: 2 },
      ...(resultOverrides ?? {}),
    },
  };
}

function passingResults(item, plan) {
  return plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, responseForScenario(scenario)));
}

function summarizePassing(itemId = "atlas.js-dom-interactive-cart", meta = {}) {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId);
  return summarizeAtlasJsDomEvaluation(item, passingResults(item, plan), {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 0,
    ...meta,
  });
}

test("Module 3 content: six progressive English Harbor & Pine DOM activities and an interactive cart mini-project", () => {
  assert.equal(ATLAS_JS_DOM_CONTRACT, "atlas-js-dom-curriculum@1");
  assert.equal(ATLAS_JS_DOM_MODULE_ID, "module3-javascript-dom-events");
  assert.equal(ATLAS_JS_DOM_VERSION, "atlas-js-module3@5");
  assert.equal(ATLAS_JS_DOM_POLICY, "atlas-js-module3-durable@5");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION, "atlas-js-module3@4");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY, "atlas-js-module3-durable@4");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION_V3, "atlas-js-module3@3");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY_V3, "atlas-js-module3-experimental@3");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION_V2, "atlas-js-module3@2");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY_V2, "atlas-js-module3-experimental@2");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_VERSION_V1, "atlas-js-module3@1");
  assert.equal(ATLAS_JS_DOM_SUPERSEDED_POLICY_V1, "atlas-js-module3-experimental@1");
  assert.equal(ATLAS_JS_DOM_DURABLE_CREDIT, true);
  assert.equal(ATLAS_JS_DOM_DEFAULT_SEED, 20261220);
  assert.deepEqual([...ATLAS_JS_DOM_GATES], ["sync-subset", "observations-valid"]);
  assert.equal(ATLAS_JS_DOM_ACTIVITIES.length, 6);
  assert.equal(ATLAS_JS_DOM_WORK_ITEMS.length, 7);
  assert.equal(ATLAS_JS_DOM_MODULE.id, ATLAS_JS_DOM_MODULE_ID);
  assert.equal(ATLAS_JS_DOM_MODULE.number, 3);
  assert.equal(ATLAS_JS_DOM_MODULE.projectId, "atlas.js-dom-interactive-cart");
  assert.deepEqual([...ATLAS_JS_DOM_MODULE.activityIds], EXPECTED_ITEMS.map(([id]) => id));
  assert.deepEqual([...ATLAS_JS_DOM_MODULE.workItemIds], [...EXPECTED_ITEMS.map(([id]) => id), "atlas.js-dom-interactive-cart"]);
  assert.deepEqual([...ATLAS_JS_DOM_ACTIVITIES.map((item) => item.id)], EXPECTED_ITEMS.map(([id]) => id));
  assert.deepEqual([...ATLAS_JS_DOM_ACTIVITIES.map((item) => item.title)], EXPECTED_ITEMS.map(([, title]) => title));
  assert.deepEqual([...ATLAS_JS_DOM_ACTIVITIES.map((item) => item.skill)], EXPECTED_ITEMS.map(([, , skill]) => skill));
  assert.deepEqual(Object.keys(ATLAS_JS_DOM_SKILLS).sort(), EXPECTED_ITEMS.map(([, , skill]) => skill).sort());
  assert.equal(ATLAS_JS_DOM_PROJECT.kind, "project");
  assert.equal(ATLAS_JS_DOM_PROJECT.entry, null);
  assert.deepEqual([...ATLAS_JS_DOM_PROJECT.skills], [
    "web.js-dom-select.apply",
    "web.js-dom-text.apply",
    "web.js-dom-classes.apply",
    "web.js-dom-events.apply",
    "web.js-dom-state.apply",
  ]);
  assert.equal(domCurriculumDisplayList().length, 7);
  assert.equal(getAtlasJsDomItem("atlas.js-dom-selecting").number, 1);
  assert.equal(getAtlasJsDomItem("atlas.js-dom-interactive-cart").kind, "project");
  assert.equal(getAtlasJsDomItem("missing"), null);
  assert.ok(Object.isFrozen(ATLAS_JS_DOM_ACTIVITIES) && Object.isFrozen(ATLAS_JS_DOM_WORK_ITEMS) && Object.isFrozen(ATLAS_JS_DOM_MODULE));
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) assert.ok(Object.isFrozen(item));

  for (const [index, item] of ATLAS_JS_DOM_WORK_ITEMS.entries()) {
    assert.equal(item.moduleId, ATLAS_JS_DOM_MODULE_ID);
    assert.equal(item.version, 5);
    assert.equal(item.number, index + 1);
    assert.match(item.id, /^atlas\.js-dom-[a-z0-9-]+$/);
    assert.equal(item.evaluationRef, `atlas:${item.id}@5`);
    assert.equal(item.entry, null);
    assert.deepEqual([...item.entryFunctions], []);
    for (const field of ["title", "summary", "brief", "explanation", "solutionExplanation"]) {
      assert.equal(typeof item[field], "string", `${item.id}.${field}`);
      assert.ok(item[field].trim().length >= (field === "title" ? 5 : 40), `${item.id}.${field} is documented`);
    }
    for (const field of ["objectives", "prerequisites", "tasks", "hints"]) {
      assert.ok(Array.isArray(item[field]), `${item.id}.${field}`);
      assert.ok(item[field].length >= (field === "hints" ? 3 : field === "prerequisites" ? 1 : 2), `${item.id}.${field} length`);
      assert.ok(item[field].every((value) => typeof value === "string" && value.trim().length > 0), `${item.id}.${field} strings`);
    }
    assert.equal(item.hints.length, 3);
    assert.equal(new Set(item.hints).size, 3, `${item.id}: progressive distinct hints`);
    assert.ok(item.guidedExample && item.guidedExample.title && item.guidedExample.code && item.guidedExample.note && item.guidedExample.expectedOutput, `${item.id}: guided example`);
    assert.ok(item.starterCode && item.solutionCode && item.starterCode !== item.solutionCode, `${item.id}: starter differs from solution`);
    assert.ok(/Harbor & Pine|catalogue|cart|storefront|workshop|product/i.test(`${item.title} ${item.summary} ${item.brief} ${item.explanation}`), `${item.id}: Harbor & Pine context`);
    assert.equal(item.scenarioCounts.fixed, EXPECTED_FIXED[item.id], `${item.id}: fixed scenario count`);
    assert.equal(item.scenarioCounts.generated, EXPECTED_GENERATED[item.id], `${item.id}: generated scenario count`);
    assert.equal(item.tests.length >= 2, true);
    assert.equal(new Set(item.tests.map((entry) => entry.id)).size, item.tests.length);
    for (const testEntry of item.tests) assert.ok(testEntry.id && testEntry.label && testEntry.description);
    const skills = item.skills ?? [item.skill];
    for (const skill of skills) assert.ok(ATLAS_JS_DOM_SKILLS[skill], `${item.id}: known durable DOM skill ${skill}`);
    assert.deepEqual(Object.keys(item.skillChecks).sort(), [...skills].sort());
    for (const skill of skills) {
      assert.ok(item.skillChecks[skill].length > 0);
      for (const checkId of item.skillChecks[skill]) assert.ok(item.tests.some((entry) => entry.id === checkId), `${item.id}: ${skill} maps known check ${checkId}`);
    }
    const code = itemCodeFields(item);
    assert.ok(!/\b(innerHTML|outerHTML|querySelectorAll|setTimeout|setInterval|setAttribute|appendChild|removeChild|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|Promise|async|await|eval|Function)\b/.test(code), `${item.id}: code stays inside the synchronous DOM-free-of-browser-APIs subset`);
    for (const field of ["starterCode", "solutionCode"]) {
      const result = validateSynchronousSource(item[field]);
      assert.equal(result.ok, true, `${item.id}.${field}: ${result.code}: ${result.message}`);
      assert.equal(result.code, "in-scope");
    }
    const guided = validateSynchronousSource(item.guidedExample.code);
    assert.equal(guided.ok, true, `${item.id}.guidedExample: ${guided.code}: ${guided.message}`);
    assert.match(item.solutionCode, /document\.querySelector/);
  }
  assert.match(ATLAS_JS_DOM_ACTIVITIES[0].solutionCode, /p\.subtitle/);
  assert.match(ATLAS_JS_DOM_ACTIVITIES[0].solutionCode, /querySelector\('h2'\)/);
  assert.match(ATLAS_JS_DOM_ACTIVITIES[2].solutionCode, /classList\.(add|remove|toggle)/);
  assert.match(ATLAS_JS_DOM_ACTIVITIES[3].solutionCode, /addEventListener\('click'/);
  assert.match(ATLAS_JS_DOM_ACTIVITIES[5].starterCode, /quantity = quantity - 1/);
  assert.match(ATLAS_JS_DOM_PROJECT.solutionCode, /reset-cart/);
  assert.match(ATLAS_JS_DOM_PROJECT.solutionCode, /quantity \* UNIT_PRICE/);
  assert.ok(!/wire transfer|credit card|payment API|fetch\(/i.test(ATLAS_JS_DOM_PROJECT.solutionCode));

  // The fixture is a valid bounded virtual document and contains no script.
  assert.equal(validateDocumentModel(ATLAS_JS_DOM_DOCUMENT) !== null, true);
  const ids = elementIdsFromDocument(ATLAS_JS_DOM_DOCUMENT);
  for (const id of ["shop-title", "shop-subtitle", "product", "product-name", "product-price", "stock-status", "add-item", "remove-item", "reset-cart", "cart", "cart-title", "cart-status", "cart-quantity", "cart-total", "cart-note"]) {
    assert.ok(ids.has(id), `fixture id ${id}`);
  }
  assert.ok(!/<script/i.test(ATLAS_JS_DOM_HTML));
});

test("Module 3 referentials and isolation: versioned @5 durable refs, frozen @4 durable and @1/@2/@3 experimental traceability, Module 2 unchanged", () => {
  assert.equal(Object.keys(ATLAS_JS_DOM_REFERENTIALS).length, 35);
  assert.ok(Object.isFrozen(ATLAS_JS_DOM_REFERENTIALS));
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    const ref = getAtlasJsDomReferential(item.id);
    assert.ok(ref);
    assert.equal(ref, ATLAS_JS_DOM_REFERENTIALS[item.evaluationRef]);
    assert.equal(getAtlasJsDomReferential(item, 5), ref);
    assert.equal(ref.activityId, item.id);
    assert.equal(ref.version, 5);
    assert.equal(ref.moduleId, ATLAS_JS_DOM_MODULE_ID);
    assert.equal(ref.edition, ATLAS_JS_DOM_VERSION);
    assert.equal(ref.policy, ATLAS_JS_DOM_POLICY);
    assert.equal(ref.evaluationRef, item.evaluationRef);
    assert.equal(ref.durableCredit, true);
    assert.equal(ref.persisted, true);
    assert.deepEqual([...ref.checks], item.tests.map((entry) => entry.id));
    assert.deepEqual([...ref.gates], ["sync-subset", "observations-valid"]);
    assert.deepEqual([...ref.skills], item.skills ?? [item.skill]);
    assert.equal(ref.fixedScenarioCount, item.scenarioCounts.fixed);
    assert.equal(ref.generatedScenarioCount, item.scenarioCounts.generated);
    assert.ok(Object.isFrozen(ref) && Object.isFrozen(ref.checks) && Object.isFrozen(ref.gates) && Object.isFrozen(ref.skills) && Object.isFrozen(ref.skillChecks));

    // Historical @4 persisted durable and @3 persisted experimental plus
    // @2/@1 non-persisted previews stay queryable and frozen with their
    // original edition/policy/checks/mappings.
    for (const legacyVersion of [1, 2, 3, 4]) {
      const legacy = getAtlasJsDomReferential(item.id, legacyVersion);
      assert.ok(legacy, `${item.id}: @${legacyVersion} traceability retained`);
      assert.equal(legacy, ATLAS_JS_DOM_REFERENTIALS[`atlas:${item.id}@${legacyVersion}`]);
      assert.equal(legacy.activityId, item.id);
      assert.equal(legacy.version, legacyVersion);
      assert.equal(legacy.moduleId, ATLAS_JS_DOM_MODULE_ID);
      const edition = legacyVersion === 4 ? ATLAS_JS_DOM_SUPERSEDED_VERSION
        : legacyVersion === 3 ? ATLAS_JS_DOM_SUPERSEDED_VERSION_V3
          : legacyVersion === 2 ? ATLAS_JS_DOM_SUPERSEDED_VERSION_V2
            : ATLAS_JS_DOM_SUPERSEDED_VERSION_V1;
      const policy = legacyVersion === 4 ? ATLAS_JS_DOM_SUPERSEDED_POLICY
        : legacyVersion === 3 ? ATLAS_JS_DOM_SUPERSEDED_POLICY_V3
          : legacyVersion === 2 ? ATLAS_JS_DOM_SUPERSEDED_POLICY_V2
            : ATLAS_JS_DOM_SUPERSEDED_POLICY_V1;
      assert.equal(legacy.edition, edition);
      assert.equal(legacy.policy, policy);
      assert.equal(legacy.evaluationRef, `atlas:${item.id}@${legacyVersion}`);
      assert.equal(legacy.durableCredit, legacyVersion === 4, `@${legacyVersion} durable eligibility`);
      assert.equal(legacy.persisted, legacyVersion >= 3);
      assert.deepEqual([...legacy.checks], [...ref.checks]);
      assert.deepEqual([...legacy.skills], [...ref.skills]);
      assert.deepEqual([...legacy.gates], [...ref.gates]);
      if (item.id === ATLAS_JS_DOM_PROJECT.id && legacyVersion <= 4) {
        assert.deepEqual(legacy.skillChecks["web.js-dom-select.apply"], ["cart-empty-state"], "frozen @1-@4 project selection mapping preserved for JSDOM-PASS-001");
        assert.deepEqual(ref.skillChecks["web.js-dom-select.apply"], ["cart-empty-state", "cart-add-updates"], "current @5 project selection mapping requires effective demonstration");
        for (const [skill, list] of Object.entries(legacy.skillChecks)) {
          if (skill !== "web.js-dom-select.apply") assert.deepEqual(list, ref.skillChecks[skill], `${item.id}@${legacyVersion} ${skill}`);
        }
      } else {
        assert.deepEqual(legacy.skillChecks, ref.skillChecks);
      }
      assert.equal(legacy.fixedScenarioCount, ref.fixedScenarioCount);
      assert.equal(legacy.generatedScenarioCount, ref.generatedScenarioCount);
      assert.ok(Object.isFrozen(legacy) && Object.isFrozen(legacy.checks) && Object.isFrozen(legacy.gates) && Object.isFrozen(legacy.skills) && Object.isFrozen(legacy.skillChecks));
      assert.notEqual(legacy, ref);
    }
    assert.equal(getAtlasJsDomReferential(item.id, 6), null);
    assert.equal(getAtlasJsDomReferential(item.id, 0), null);
    assert.equal(getAtlasJsDomReferential(item.id, "1"), null);
  }
  assert.equal(getAtlasJsDomReferential("missing"), null);
  assert.equal(getAtlasJsDomReferential(null), null);

  // Current Module 3 skills enter the durable passport registry without
  // altering HTML/CSS or Module 2 catalogs.
  assert.equal(Object.keys(ATLAS_SKILLS).length, 24);
  assert.equal(ATLAS_WORK_ITEMS.length, 14);
  for (const skill of Object.keys(ATLAS_JS_DOM_SKILLS)) {
    assert.equal(Object.hasOwn(ATLAS_SKILLS, skill), true, `${skill} enters the durable passport`);
    assert.equal(Object.hasOwn(ATLAS_JS_CURRICULUM_SKILLS, skill), false, `${skill} must not alter Module 2 skills`);
  }
  assert.equal(Object.keys(ATLAS_EVALUATION_REFERENTIALS).length, 14);
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    for (const version of [1, 2, 3, 4, 5]) {
      assert.equal(Object.hasOwn(ATLAS_EVALUATION_REFERENTIALS, `atlas:${item.id}@${version}`), false);
      assert.equal(Object.hasOwn(ATLAS_JS_CURRICULUM_REFERENTIALS, `atlas:${item.id}@${version}`), false);
    }
  }
  assert.equal(ATLAS_JS_MODULE2_WORK_ITEMS.length, 7);
  assert.equal(Object.keys(ATLAS_JS_CURRICULUM_REFERENTIALS).length, 21);

  const source = readFileSync(new URL("./js-dom-curriculum.mjs", import.meta.url), "utf8");
  assert.ok(!/\b(createAtlasAttempt|saveCheck|addHelp|saveDraft|indexedDB\.open|localStorage\.|sessionStorage\.|fetch\s*\()/.test(source), "Module 3 content/grading must not implement persistence, network or storage");
  assert.ok(!/from\s+["']\.\/(?:storage|contract|js-storage|js-curriculum|js-curriculum-content)\.mjs["']/.test(source), "Module 3 must not import persistence/contract/Module 2 content modules");
  assert.equal(classifyAtlasJsDomExecution("run").evaluated, false);
  assert.equal(classifyAtlasJsDomExecution("click").outcome, "free-execution");
  assert.equal(classifyAtlasJsDomExecution("evaluation"), null);
});

test("Module 3 plans: fixed + generated reproducible click scenarios, host-side expectations and protocol-valid requests", () => {
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    const plan = getAtlasJsDomPlan(item.id);
    const repeat = getAtlasJsDomPlan(item.id, { seed: ATLAS_JS_DOM_DEFAULT_SEED });
    const otherSeed = getAtlasJsDomPlan(item.id, { seed: (ATLAS_JS_DOM_DEFAULT_SEED + 1) >>> 0 });
    assert.equal(plan.contract, ATLAS_JS_DOM_CONTRACT);
    assert.equal(plan.moduleVersion, ATLAS_JS_DOM_VERSION);
    assert.equal(plan.referentialVersion, item.evaluationRef);
    assert.equal(plan.evaluationRef, item.evaluationRef);
    assert.equal(plan.policy, ATLAS_JS_DOM_POLICY);
    assert.equal(plan.durableCredit, true);
    assert.equal(plan.persisted, true);
    const legacyPlan4 = getAtlasJsDomPlan(item.id, { version: 4 });
    assert.equal(legacyPlan4.moduleVersion, ATLAS_JS_DOM_SUPERSEDED_VERSION);
    assert.equal(legacyPlan4.policy, ATLAS_JS_DOM_SUPERSEDED_POLICY);
    assert.equal(legacyPlan4.durableCredit, true);
    assert.equal(legacyPlan4.persisted, true);
    if (item.id === ATLAS_JS_DOM_PROJECT.id) {
      assert.deepEqual(legacyPlan4.referential.skillChecks["web.js-dom-select.apply"], ["cart-empty-state"]);
      assert.deepEqual(legacyPlan4.item.skillChecks["web.js-dom-select.apply"], ["cart-empty-state"]);
    }
    const legacyPlan3 = getAtlasJsDomPlan(item.id, { version: 3 });
    assert.equal(legacyPlan3.moduleVersion, ATLAS_JS_DOM_SUPERSEDED_VERSION_V3);
    assert.equal(legacyPlan3.policy, ATLAS_JS_DOM_SUPERSEDED_POLICY_V3);
    assert.equal(legacyPlan3.durableCredit, false);
    assert.equal(legacyPlan3.persisted, true);
    const legacyPlan2 = getAtlasJsDomPlan(item.id, { version: 2 });
    assert.equal(legacyPlan2.durableCredit, false);
    assert.equal(legacyPlan2.persisted, false);
    assert.equal(plan.seed, ATLAS_JS_DOM_DEFAULT_SEED);
    assert.equal(plan.document, ATLAS_JS_DOM_DOCUMENT);
    assert.equal(plan.fixedScenarioCount, item.scenarioCounts.fixed);
    assert.equal(plan.generatedScenarioCount, item.scenarioCounts.generated);
    assert.equal(plan.scenarios.length, plan.fixedScenarioCount + plan.generatedScenarioCount);
    assert.deepEqual(plan.scenarios.map((scenario) => scenario.clicks), repeat.scenarios.map((scenario) => scenario.clicks), `${item.id}: same seed reproduces scenarios`);
    assert.deepEqual(plan.scenarios, repeat.scenarios);
    assert.notDeepEqual(
      plan.scenarios.filter((scenario) => scenario.generated).map((scenario) => scenario.clicks),
      otherSeed.scenarios.filter((scenario) => scenario.generated).map((scenario) => scenario.clicks),
      `${item.id}: another seed changes generated click sequences`,
    );
    const fixed = plan.scenarios.filter((scenario) => !scenario.generated);
    const generated = plan.scenarios.filter((scenario) => scenario.generated);
    assert.equal(fixed.length, plan.fixedScenarioCount);
    assert.equal(generated.length, plan.generatedScenarioCount);
    assert.equal(new Set(plan.scenarios.map((scenario) => scenario.id)).size, plan.scenarios.length);
    const fixedKeys = new Set(fixed.map((scenario) => scenario.clicks.join(">")));
    for (const scenario of plan.scenarios) {
      assert.equal(scenario.entry, null);
      assert.deepEqual([...scenario.args], []);
      assert.ok(plan.referential.checks.includes(scenario.checkId), `${item.id}/${scenario.id}: known checkId`);
      assert.ok(Array.isArray(scenario.clicks) && scenario.clicks.length <= 12);
      assert.ok(scenario.document && typeof scenario.document === "object", `${item.id}/${scenario.id}: scenario fixture document`);
      assert.equal(validateDocumentModel(scenario.document) !== null, true, `${item.id}/${scenario.id}: fixture document passes protocol validation`);
      assert.equal(typeof scenario.fixtureLabel, "string");
      assert.ok(scenario.fixtureLabel.length > 0);
      assert.ok(scenario.fixtureData && typeof scenario.fixtureData === "object");
      const ids = elementIdsFromDocument(scenario.document);
      assert.ok(scenario.clicks.every((target) => typeof target === "string" && ids.has(target)), `${item.id}/${scenario.id}: click targets exist in fixture`);
      assert.ok(scenario.observeIds.length > 0 && scenario.observeIds.length <= 8);
      assert.equal(new Set(scenario.observeIds).size, scenario.observeIds.length);
      for (const id of scenario.observeIds) {
        assert.ok(ids.has(id), `${item.id}/${scenario.id}: observed id ${id} exists`);
        assert.equal(typeof scenario.expectedTexts[id], "string", `${item.id}/${scenario.id}: expected text for ${id}`);
      }
      assert.deepEqual(Object.keys(scenario.expectedTexts).sort(), [...scenario.observeIds].sort());
      for (const [id, classes] of Object.entries(scenario.expectedClasses)) {
        assert.ok(ids.has(id), `${item.id}/${scenario.id}: class target ${id} exists`);
        assert.ok(Array.isArray(classes) && classes.length > 0 && classes.length <= 8);
        assert.deepEqual(classes, [...new Set(classes)].sort(), `${item.id}/${scenario.id}: canonical unique class set`);
      }
      const request = {
        v: 1,
        type: "evaluate",
        id: "js-eval-1",
        code: item.solutionCode,
        entry: scenario.entry,
        args: scenario.args,
        clicks: scenario.clicks,
        observeIds: scenario.observeIds,
        document: scenario.document,
      };
      const validated = validateHostPortMessage(request);
      assert.equal(validated.ok, true, `${item.id}/${scenario.id}: ${validated.reason}`);
      const serialized = JSON.stringify(request);
      assert.ok(!serialized.includes("expected"), "expected DOM values must never be sent to the Worker");
      assert.ok(!serialized.includes("checkId"), "check ids must not be sent to the Worker");
      assert.equal(scenario.expectedDisplay, undefined);
    }
    for (const scenario of generated) {
      assert.match(scenario.id, /^generated-\d+$/);
      assert.match(scenario.label, /^Generated \d+: \d+ controlled click/);
      assert.equal(fixedKeys.has(scenario.clicks.join(">")), false, `${item.id}/${scenario.id}: differs from fixed click sequences`);
    }
    assert.ok(new Set(generated.map((scenario) => scenario.clicks.join(">"))).size === generated.length, `${item.id}: generated sequences unique`);
  }

  const events = getAtlasJsDomPlan("atlas.js-dom-events");
  assert.ok(events.scenarios.some((scenario) => scenario.clicks.includes("add-item") && scenario.expectedTexts["cart-status"] === "Item added to cart."));
  assert.ok(events.scenarios.some((scenario) => !scenario.clicks.includes("add-item") && scenario.expectedTexts["cart-status"] === "Cart is empty."));

  const state = getAtlasJsDomPlan("atlas.js-dom-state");
  assert.ok(state.scenarios.some((scenario) => scenario.clicks.length === 0 && scenario.expectedTexts["cart-quantity"] === "Quantity: 0"));
  assert.ok(state.scenarios.some((scenario) => scenario.clicks.every((target) => target === "remove-item") && scenario.expectedTexts["cart-quantity"] === "Quantity: 0"));
  assert.ok(state.scenarios.some((scenario) => scenario.expectedTexts["cart-status"] === "3 items in cart." && scenario.expectedTexts["cart-total"] === "Total: 120 €"));

  const projectItem = ATLAS_JS_DOM_PROJECT;
  const project = getAtlasJsDomPlan(projectItem.id);
  assert.ok(project.scenarios.some((scenario) => scenario.id === "initial-empty" && scenario.expectedTexts["cart-status"] === "Cart is empty." && scenario.expectedClasses.cart.join(" ") === "cart empty"));
  assert.ok(project.scenarios.some((scenario) => scenario.id === "repeated-remove-below-zero" && scenario.expectedTexts["cart-quantity"] === "Quantity: 0" && scenario.expectedTexts["cart-total"] === "Total: 0 €"));
  assert.ok(project.scenarios.some((scenario) => scenario.id === "reset-after-three-adds" && scenario.expectedClasses.cart.join(" ") === "cart empty" && scenario.expectedClasses["cart-note"].join(" ") === "muted note"));
  assert.ok(project.scenarios.some((scenario) => scenario.id === "new-interaction-after-reset" && scenario.expectedTexts["cart-total"] === "Total: 40 €" && scenario.expectedClasses.cart.join(" ") === "cart filled"));
  assert.ok(project.scenarios.some((scenario) => scenario.id === "two-adds-discount" && scenario.expectedClasses.cart.includes("discount") && scenario.expectedClasses["cart-note"].includes("discount")));
  assert.ok(project.scenarios.some((scenario) => scenario.id === "discount-removed-on-remove" && !scenario.expectedClasses.cart.includes("discount") && !scenario.expectedClasses["cart-note"].includes("discount")));
  const projectGenerated = project.scenarios.filter((scenario) => scenario.generated);
  assert.equal(projectGenerated.length, 5);
  assert.ok(projectGenerated.some((scenario) => scenario.clicks.includes("reset-cart")));
  assert.ok(projectGenerated.some((scenario) => scenario.clicks[0] === "remove-item"));
  assert.ok(projectGenerated.some((scenario) => scenario.clicks.filter((target) => target === "add-item").length >= 2));
  assert.ok(projectGenerated.every((scenario) => new Set(project.scenarios.map((entry) => entry.checkId)).has(scenario.checkId)));

  // Static activities now use reproducible fixture variants and preservation
  // checks rather than pretending that no-op clicks add evaluated coverage.
  const selectingPlan = getAtlasJsDomPlan("atlas.js-dom-selecting");
  const selectingGenerated = selectingPlan.scenarios.filter((scenario) => scenario.generated);
  assert.ok(selectingGenerated.every((scenario) => scenario.fixtureLabel !== "default"));
  assert.ok(new Set(selectingGenerated.map((scenario) => scenario.fixtureLabel)).size === selectingGenerated.length);
  assert.ok(new Set(selectingGenerated.map((scenario) => scenario.fixtureData.productName)).size > 1);
  assert.ok(new Set(selectingGenerated.map((scenario) => scenario.fixtureData.cartClasses.join(" "))).size > 1);
  assert.ok(selectingPlan.scenarios.every((scenario) => scenario.expectedTexts["shop-title"] === "Harbor & Pine Workshop" && scenario.expectedTexts["cart-title"] === scenario.fixtureData.cartTitle));
  assert.ok(selectingPlan.scenarios.every((scenario) => scenario.expectedClasses.product.join(" ") === [...scenario.fixtureData.productClasses].sort().join(" ") && scenario.expectedClasses.cart.join(" ") === [...scenario.fixtureData.cartClasses].sort().join(" ")));

  const updatingPlan = getAtlasJsDomPlan("atlas.js-dom-updating");
  const updatingGenerated = updatingPlan.scenarios.filter((scenario) => scenario.generated);
  const updatingNames = new Set(updatingPlan.scenarios.map((scenario) => scenario.fixtureData.productName));
  const updatingStocks = new Set(updatingPlan.scenarios.map((scenario) => scenario.fixtureData.stockStatus));
  assert.ok(updatingNames.size >= 4, "Updating varies product names across reproducible fixtures");
  assert.ok(updatingStocks.size >= 4, "Updating varies stock states across reproducible fixtures");
  assert.ok(updatingPlan.scenarios.every((scenario) => scenario.expectedTexts["product-price"] === "Unit price: 40 €"), "The explicitly requested 40 € constant stays fixed");
  assert.ok(updatingPlan.scenarios.every((scenario) => scenario.expectedTexts["cart-title"] === `Cart for ${scenario.fixtureData.productName}`));
  assert.ok(updatingPlan.scenarios.every((scenario) => scenario.expectedTexts["stock-status"] === `Stock status: ${scenario.fixtureData.stockStatus}`));
  assert.ok(updatingPlan.scenarios.every((scenario) => scenario.expectedTexts["cart-note"] === scenario.fixtureData.cartNote && scenario.expectedTexts["cart-quantity"] === scenario.fixtureData.cartQuantity && scenario.expectedTexts["cart-total"] === scenario.fixtureData.cartTotal && scenario.expectedTexts["cart-status"] === scenario.fixtureData.cartStatus));
  const hardcodedDefaultPasses = updatingPlan.scenarios.filter((scenario) => scenario.expectedTexts["cart-title"] === "Cart for Ash lounge chair" && scenario.expectedTexts["stock-status"] === "Stock status: In stock");
  assert.ok(hardcodedDefaultPasses.length < updatingPlan.scenarios.length, "Hardcoded default name/stock cannot satisfy every Updating fixture");
  assert.ok(updatingPlan.scenarios.some((scenario) => scenario.expectedTexts["cart-note"] !== "Add an item to start."));
  const updatingOtherSeed = getAtlasJsDomPlan("atlas.js-dom-updating", { seed: (ATLAS_JS_DOM_DEFAULT_SEED + 1) >>> 0 });
  assert.notDeepEqual(
    updatingGenerated.map((scenario) => scenario.fixtureLabel),
    updatingOtherSeed.scenarios.filter((scenario) => scenario.generated).map((scenario) => scenario.fixtureLabel),
    "Another seed changes generated Updating fixtures",
  );
  assert.equal(new Set(selectingPlan.scenarios.map((scenario) => scenario.document)).size > 1, true);

  const classesPlan = getAtlasJsDomPlan("atlas.js-dom-classes");
  const classesGenerated = classesPlan.scenarios.filter((scenario) => scenario.generated);
  assert.ok(classesGenerated.every((scenario) => scenario.fixtureLabel !== "default"));
  assert.ok(classesGenerated.every((scenario) => scenario.fixtureData.productClasses.length > 1 && scenario.fixtureData.stockClasses.length > 2 && scenario.fixtureData.cartNoteClasses.length > 2));
  assert.ok(classesPlan.scenarios.every((scenario) => scenario.expectedTexts["product-name"] === scenario.fixtureData.productName && scenario.expectedTexts["stock-status"] === scenario.fixtureData.stockStatus && scenario.expectedTexts["cart-note"] === scenario.fixtureData.cartNote));
  assert.ok(classesPlan.scenarios.every((scenario) => scenario.expectedClasses.product.includes("featured") && scenario.expectedClasses.product.includes("product")));
  assert.ok(classesPlan.scenarios.every((scenario) => !scenario.expectedClasses["stock-status"].includes("muted") && scenario.expectedClasses["stock-status"].includes("available")));
  assert.ok(classesPlan.scenarios.every((scenario) => !scenario.expectedClasses["cart-note"].includes("muted")));
  assert.ok(classesPlan.scenarios.some((scenario) => scenario.expectedClasses.product.length > 2 && scenario.expectedClasses["stock-status"].length > 2 && scenario.expectedClasses.cart.length > 2));

  for (const badSeed of [-1, 1.5, null, "42", 0x100000000, Number.NaN]) {
    assert.throws(() => getAtlasJsDomPlan("atlas.js-dom-selecting", { seed: badSeed }), /seed/i, String(badSeed));
    assert.equal(isValidAtlasJsDomSeed(badSeed), false);
  }
  assert.equal(isValidAtlasJsDomSeed(0), true);
  assert.equal(isValidAtlasJsDomSeed(0xffffffff), true);
  assert.throws(() => getAtlasJsDomPlan("missing"), /Unknown Module 3 activity/i);
});

test("Module 3 host grading: all official scenarios pass, snapshot/class mismatch fails pedagogically, summary follows durable @5 policy", () => {
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    const plan = getAtlasJsDomPlan(item.id);
    const results = passingResults(item, plan);
    assert.ok(results.every((result) => result.status === "passed" && result.reasonCode === null), item.id);
    const summary = summarizeAtlasJsDomEvaluation(item, results, {
      expectedScenarios: plan.scenarios,
      seed: plan.seed,
      fixedScenarioCount: plan.fixedScenarioCount,
      generatedScenarioCount: plan.generatedScenarioCount,
      hintsUsed: 0,
    });
    assert.equal(summary.status, "passed", item.id);
    assert.equal(summary.outcome, "independent", item.id);
    assert.equal(summary.integrity.ok, true);
    assert.equal(summary.total, plan.scenarios.length);
    assert.equal(summary.passedCount, plan.scenarios.length);
    assert.equal(summary.failedCount, 0);
    assert.equal(summary.notEvaluatedCount, 0);
    assert.equal(summary.durableCredit, true);
    assert.equal(summary.persisted, true);
    assert.equal(summary.policy, ATLAS_JS_DOM_POLICY);
    assert.equal(summary.referentialVersion, item.evaluationRef);
    assert.ok(summary.explanation.includes("local durable policy"));
    assert.ok(summary.explanation.includes("confirmed saved attempt"));
    assert.ok(summary.explanation.includes("historical @4 attempts remain readable under JSDOM-PASS-001 eligibility"));
    assert.ok(summary.explanation.includes("historical @1/@2/@3 attempts remain experimental history"));
    assert.equal(summary.checks.length, 2 + item.tests.length);
    assert.deepEqual(summary.checks.slice(0, 2).map((check) => check.id), ["sync-subset", "observations-valid"]);
    assert.ok(summary.checks.every((check) => check.status === "passed"));
    assert.deepEqual([...summary.demonstratedSkills].sort(), [...(item.skills ?? [item.skill])].sort());
    assert.equal(summary.skills.length, (item.skills ?? [item.skill]).length);
    assert.ok(summary.skills.every((skill) => skill.status === "demonstrated"));
  }

  // A wrong expected text (snapshot and readings consistent) is a pedagogical
  // failure, not a protocol failure and not a pass.
  const projectItem = ATLAS_JS_DOM_PROJECT;
  const projectPlan = getAtlasJsDomPlan(projectItem.id);
  const single = projectPlan.scenarios.find((scenario) => scenario.id === "single-add");
  const wrongText = "Total: 0 €";
  const badSnapshot = snapshotFromScenario(single).replace("Total: 40 €", wrongText);
  const wrongTextResponse = responseForScenario(single, {
    snapshotHtml: badSnapshot,
    domReadings: single.observeIds.map((id) => ({ id, exists: true, text: id === "cart-total" ? wrongText : single.expectedTexts[id] })),
  });
  const wrongTextGraded = evaluateAtlasJsDomScenario(projectItem, single, wrongTextResponse);
  assert.equal(wrongTextGraded.status, "failed");
  assert.equal(wrongTextGraded.reasonCode, "value-mismatch");
  assert.match(wrongTextGraded.explanation, /#cart-total/);

  // A wrong class on the sanitized snapshot fails the scenario even when all
  // observed texts are right.
  const twoAdds = projectPlan.scenarios.find((scenario) => scenario.id === "two-adds-discount");
  const wrongClassSnapshot = snapshotFromScenario(twoAdds).replace('class="cart discount filled"', 'class="cart filled"');
  const wrongClassGraded = evaluateAtlasJsDomScenario(projectItem, twoAdds, responseForScenario(twoAdds, { snapshotHtml: wrongClassSnapshot }));
  assert.equal(wrongClassGraded.status, "failed");
  assert.equal(wrongClassGraded.reasonCode, "value-mismatch");
  assert.match(wrongClassGraded.explanation, /#cart classes/);

  // Readings that disagree with the sanitized snapshot are a technical
  // protocol rejection, never a pedagogical failure or success.
  const protocolResponse = responseForScenario(single, {
    domReadings: single.observeIds.map((id) => ({ id, exists: true, text: id === "cart-total" ? "tampered" : single.expectedTexts[id] })),
  });
  const protocolGraded = evaluateAtlasJsDomScenario(projectItem, single, protocolResponse);
  assert.equal(protocolGraded.status, "not-evaluated");
  assert.equal(protocolGraded.reasonCode, "protocol");
  assert.match(protocolGraded.explanation, /snapshot\/reading text mismatch/);

  // Partial project: wrong single-add reading fails checks mapped to it and
  // still demonstrates the unaffected skills. From @5 selection also requires
  // cart-add-updates (effective Add state, not only preserved initial state),
  // so selection is blocked here while classes/state retain partial credit.
  const results = passingResults(projectItem, projectPlan).map((result) => result.scenarioId === "single-add" ? wrongTextGraded : result);
  const partial = summarizeAtlasJsDomEvaluation(projectItem, results, {
    expectedScenarios: projectPlan.scenarios,
    seed: projectPlan.seed,
    fixedScenarioCount: projectPlan.fixedScenarioCount,
    generatedScenarioCount: projectPlan.generatedScenarioCount,
    hintsUsed: 0,
  });
  assert.equal(partial.status, "failed");
  assert.equal(partial.outcome, "partial");
  assert.equal(partial.integrity.ok, true);
  const checkStatuses = Object.fromEntries(partial.checks.map((check) => [check.id, check.status]));
  assert.equal(checkStatuses["cart-add-updates"], "failed");
  assert.equal(checkStatuses["sync-subset"], "passed");
  assert.equal(checkStatuses["observations-valid"], "passed");
  assert.deepEqual([...partial.demonstratedSkills].sort(), [
    "web.js-dom-classes.apply",
    "web.js-dom-state.apply",
  ]);
  assert.equal(partial.skills.find((skill) => skill.id === "web.js-dom-select.apply").status, "not-demonstrated");
  assert.equal(partial.skills.find((skill) => skill.id === "web.js-dom-text.apply").status, "not-demonstrated");
  assert.equal(partial.skills.find((skill) => skill.id === "web.js-dom-events.apply").status, "not-demonstrated");
  assert.ok(partial.explanation.includes("Partial completion"));

  // Every official starter is a non-passing answer; in particular the broken
  // debugging starter does not silently validate.
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    assert.notEqual(item.starterCode, item.solutionCode);
    assert.match(item.explanation + item.brief + item.tasks.join(" "), /Harbor|cart|product|page|storefront/i);
  }
});

test("Module 3 grading distinguishes out-of-scope, runtime errors, timeout/Stop, protocol and malformed results", () => {
  const item = getAtlasJsDomItem("atlas.js-dom-events");
  const plan = getAtlasJsDomPlan(item.id);
  const scenario = plan.scenarios[0];

  const outOfScopeValidation = { ok: false, code: "out-of-scope", message: "Identifier \"Promise\" is outside the supported synchronous subset.", line: 1, column: 7 };
  const outOfScopeResponse = responseForScenario(scenario, { result: { status: "out_of_scope", validation: outOfScopeValidation, snapshotHtml: null, elements: null, domReadings: [] } });
  const outOfScope = evaluateAtlasJsDomScenario(item, scenario, outOfScopeResponse);
  assert.equal(outOfScope.status, "not-evaluated");
  assert.equal(outOfScope.reasonCode, "out-of-scope");
  assert.match(outOfScope.explanation, /outside the supported synchronous subset/);
  const outOfScopeSummary = summarizeAtlasJsDomEvaluation(item, [outOfScope, ...plan.scenarios.slice(1).map((entry) => createAtlasJsDomSkippedResult(item, entry, outOfScope))], {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
  });
  assert.equal(outOfScopeSummary.status, "not-evaluated");
  assert.equal(outOfScopeSummary.outcome, "not-evaluated");
  assert.equal(outOfScopeSummary.demonstratedSkills.length, 0);
  assert.equal(outOfScopeSummary.checks.find((check) => check.id === "sync-subset").status, "failed");
  assert.equal(outOfScopeSummary.checks.find((check) => check.id === "observations-valid").status, "not-evaluated");
  assert.ok(outOfScopeSummary.skills.every((skill) => skill.status === "not-evaluated"));

  const unsupportedResponse = responseForScenario(scenario, { result: { status: "error", error: { name: "UnsupportedApiError", message: "Unsupported API: Element.innerHTML is not available in this isolated prototype.", line: 1, column: 1 }, snapshotHtml: null, elements: null, domReadings: [] } });
  const unsupported = evaluateAtlasJsDomScenario(item, scenario, unsupportedResponse);
  assert.equal(unsupported.status, "not-evaluated");
  assert.equal(unsupported.reasonCode, "out-of-scope");
  assert.match(unsupported.explanation, /outside the supported DOM\/virtual-DOM subset/);

  const runtimeErrorResponse = responseForScenario(scenario, { result: { status: "error", error: { name: "TypeError", message: "cannot read property 'textContent' of null", line: 2, column: 3 }, snapshotHtml: null, elements: null, domReadings: [] } });
  const runtimeError = evaluateAtlasJsDomScenario(item, scenario, runtimeErrorResponse);
  assert.equal(runtimeError.status, "failed");
  assert.equal(runtimeError.reasonCode, "runtime-error");
  assert.match(runtimeError.explanation, /raised an error/);

  const timeoutResponse = responseForScenario(scenario, { result: { status: "timeout", error: { name: "TimeoutError", message: "Execution timed out.", line: 1, column: 1 }, snapshotHtml: null, elements: null, domReadings: [] } });
  const timeout = evaluateAtlasJsDomScenario(item, scenario, timeoutResponse);
  assert.equal(timeout.status, "not-evaluated");
  assert.equal(timeout.reasonCode, "timeout");
  assert.equal(timeout.observedDisplay, "not evaluated");

  const stoppedResponse = responseForScenario(scenario, { result: { status: "stopped", error: { name: "StoppedError", message: "Execution stopped.", line: null, column: null }, snapshotHtml: null, elements: null, domReadings: [] } });
  const stopped = evaluateAtlasJsDomScenario(item, scenario, stoppedResponse);
  assert.equal(stopped.status, "not-evaluated");
  assert.equal(stopped.reasonCode, "stopped");

  const unexpectedKind = evaluateAtlasJsDomScenario(item, scenario, { type: "result", result: { kind: "run", status: "ok" } });
  assert.equal(unexpectedKind.status, "not-evaluated");
  assert.equal(unexpectedKind.reasonCode, "protocol");

  const missingResponse = evaluateAtlasJsDomScenario(item, scenario, { type: "watchdog_timeout", message: "host watchdog" });
  assert.equal(missingResponse.status, "not-evaluated");
  assert.equal(missingResponse.reasonCode, "technical");

  // Summary fails closed on missing/duplicate/extra/unknown/mismatched results.
  const passing = passingResults(item, plan);
  for (const mutate of [
    (list) => list.slice(0, -1),
    (list) => [...list, { ...list[0] }],
    (list) => list.map((entry, index) => index === 0 ? { ...entry, scenarioId: "unknown" } : entry),
    (list) => list.map((entry, index) => index === 0 ? { ...entry, checkId: "wrong-check" } : entry),
    (list) => list.map((entry, index) => index === 0 ? { ...entry, status: "passed", reasonCode: "value-mismatch" } : entry),
    (list) => list.map((entry, index) => index === 0 ? { ...entry, extra: true } : entry),
  ]) {
    const summary = summarizeAtlasJsDomEvaluation(item, mutate(passing), {
      expectedScenarios: plan.scenarios,
      seed: plan.seed,
      fixedScenarioCount: plan.fixedScenarioCount,
      generatedScenarioCount: plan.generatedScenarioCount,
    });
    assert.equal(summary.status, "not-evaluated");
    assert.equal(summary.integrity.ok, false);
    assert.equal(summary.demonstratedSkills.length, 0);
    assert.ok(summary.skills.every((skill) => skill.status === "not-evaluated"));
    assert.equal(summary.checks.find((check) => check.id === "sync-subset").status, "not-evaluated");
  }

  // Assistance is distinct from autonomy; solution consultation always wins.
  const withHint = summarizePassing("atlas.js-dom-interactive-cart", { hintsUsed: 1 });
  assert.equal(withHint.status, "passed");
  assert.equal(withHint.outcome, "with-help");
  assert.equal(withHint.assistance, "with-help");
  assert.equal(withHint.hintsUsed, 1);
  assert.ok(withHint.explanation.includes("1 hint"));
  const withSolution = summarizePassing("atlas.js-dom-interactive-cart", { solutionConsulted: true, solutionConsultations: 2 });
  assert.equal(withSolution.outcome, "with-help");
  assert.equal(withSolution.solutionConsulted, true);
  assert.equal(withSolution.solutionConsultations, 2);
  assert.ok(withSolution.explanation.includes("reference solution consulted"));
  const both = summarizePassing("atlas.js-dom-interactive-cart", { hintsUsed: 3, solutionConsulted: true, solutionConsultations: 1 });
  assert.equal(both.outcome, "with-help");
  assert.equal(both.hintsUsed, 3);
  assert.equal(both.solutionConsultations, 1);
});

test("REVIEW 01 DOM-003: summary validates the canonical plan, item version, seed and complete result set", () => {
  const item = getAtlasJsDomItem("atlas.js-dom-updating");
  const plan = getAtlasJsDomPlan(item.id);
  const results = passingResults(item, plan);
  const baseMeta = {
    expectedScenarios: plan.scenarios,
    plan,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
  };
  const canonicalPass = summarizeAtlasJsDomEvaluation(item, results, baseMeta);
  assert.equal(canonicalPass.status, "passed");
  assert.equal(canonicalPass.integrity.ok, true);
  assert.equal(canonicalPass.total, results.length);
  // Canonical derivation also works when callers only give the seed or omit meta.
  assert.equal(summarizeAtlasJsDomEvaluation(item, results).status, "passed");
  assert.equal(summarizeAtlasJsDomEvaluation(item, results, { seed: plan.seed }).status, "passed");
  assert.equal(summarizeAtlasJsDomEvaluation(item, results, {
    expectedScenarios: plan.scenarios.map((scenario) => ({ id: scenario.id, label: scenario.label, generated: scenario.generated, checkId: scenario.checkId })),
    seed: plan.seed,
  }).status, "passed");

  const rejected = [
    ["empty expected plan", [], { expectedScenarios: [], seed: plan.seed, fixedScenarioCount: 0, generatedScenarioCount: 0 }],
    ["one-scenario truncated result/plan", [results[0]], { expectedScenarios: [plan.scenarios[0]], seed: plan.seed, fixedScenarioCount: 1, generatedScenarioCount: 0 }],
    ["truncated supplied plan with full results", results, { expectedScenarios: plan.scenarios.slice(0, -1) }],
    ["extra supplied scenario", results, { expectedScenarios: [...plan.scenarios, { ...plan.scenarios[0], id: "extra-scenario" }] }],
    ["duplicate supplied scenario id", results, { expectedScenarios: [...plan.scenarios, plan.scenarios[0]] }],
    ["wrong supplied scenario checkId", results, { expectedScenarios: plan.scenarios.map((scenario, index) => index === 0 ? { ...scenario, checkId: "dom-text-price" } : scenario) }],
    ["wrong plan module version", results, { plan: { ...plan, moduleVersion: "atlas-js-module3@9" } }],
    ["wrong plan policy", results, { plan: { ...plan, policy: "atlas-js-module3-experimental@9" } }],
    ["wrong plan seed", results, { plan: { ...plan, seed: (plan.seed + 1) >>> 0 } }],
    ["wrong evaluation seed for default results", results, { seed: (plan.seed + 1) >>> 0, expectedScenarios: plan.scenarios }],
    ["wrong plan scenarios", results, { plan: { ...plan, scenarios: plan.scenarios.slice(0, -1) } }],
    ["wrong fixed count metadata", results, { fixedScenarioCount: plan.fixedScenarioCount + 1 }],
    ["wrong generated count metadata", results, { generatedScenarioCount: plan.generatedScenarioCount + 1 }],
    ["old item version", results, { ...baseMeta, plan: undefined, expectedScenarios: undefined }],
    ["missing canonical result", results.slice(0, -1), {}],
    ["extra canonical result", [...results, { ...results[0] }], {}],
    ["duplicate canonical result id", results.map((result, index) => index === 1 ? { ...result, scenarioId: results[0].scenarioId } : result), {}],
    ["unknown canonical result id", results.map((result, index) => index === 0 ? { ...result, scenarioId: "unknown" } : result), {}],
    ["label mismatch", results.map((result, index) => index === 0 ? { ...result, label: "Altered label" } : result), {}],
    ["generated flag mismatch", results.map((result, index) => index === 0 ? { ...result, generated: true } : result), {}],
    ["result checkId mismatch", results.map((result, index) => index === 0 ? { ...result, checkId: "dom-text-price" } : result), {}],
  ];
  for (const [label, list, meta] of rejected) {
    let testItem = item;
    let testList = list;
    let testMeta = meta;
    if (label === "old item version") {
      testItem = { ...item, version: 1, evaluationRef: `atlas:${item.id}@1` };
      testList = results;
      testMeta = { seed: plan.seed };
    }
    const summary = summarizeAtlasJsDomEvaluation(testItem, testList, testMeta);
    assert.equal(summary.status, "not-evaluated", label);
    assert.equal(summary.outcome, "not-evaluated", label);
    assert.equal(summary.integrity.ok, false, label);
    assert.equal(summary.passedCount, 0, label);
    assert.deepEqual([...summary.demonstratedSkills], [], label);
    assert.ok(summary.skills.every((skill) => skill.status === "not-evaluated"), label);
  }

  // Historical @1/@2/@3/@4 referential versions are traceable but cannot be
  // presented as the current @5 canonical plan.
  for (const legacyVersion of [1, 2, 3, 4]) {
    const legacyRef = getAtlasJsDomReferential(item.id, legacyVersion);
    assert.equal(legacyRef.evaluationRef, `atlas:atlas.js-dom-updating@${legacyVersion}`);
    assert.equal(legacyRef.version, legacyVersion);
    const legacyEdition = legacyVersion === 1 ? ATLAS_JS_DOM_SUPERSEDED_VERSION_V1
      : legacyVersion === 2 ? ATLAS_JS_DOM_SUPERSEDED_VERSION_V2
        : legacyVersion === 3 ? ATLAS_JS_DOM_SUPERSEDED_VERSION_V3 : ATLAS_JS_DOM_SUPERSEDED_VERSION;
    const legacyPolicy = legacyVersion === 1 ? ATLAS_JS_DOM_SUPERSEDED_POLICY_V1
      : legacyVersion === 2 ? ATLAS_JS_DOM_SUPERSEDED_POLICY_V2
        : legacyVersion === 3 ? ATLAS_JS_DOM_SUPERSEDED_POLICY_V3 : ATLAS_JS_DOM_SUPERSEDED_POLICY;
    const legacyPlan = {
      ...plan,
      moduleVersion: legacyEdition,
      policy: legacyPolicy,
      durableCredit: legacyVersion === 4,
      persisted: legacyVersion >= 3,
      item: { ...item, version: legacyVersion, evaluationRef: legacyRef.evaluationRef },
      evaluationRef: legacyRef.evaluationRef,
      referentialVersion: legacyRef.evaluationRef,
    };
    const legacySummary = summarizeAtlasJsDomEvaluation({ ...item, version: legacyVersion, evaluationRef: legacyRef.evaluationRef }, results, { plan: legacyPlan });
    assert.equal(legacySummary.status, "not-evaluated");
    assert.equal(legacySummary.integrity.ok, false);
  }
});
