// ATLAS JS EVALUATION 01 — trusted host-side experimental pilot corrector.
//
// Contract atlas-js-evaluation@1 distinguishes:
//   - free execution in the workspace (atlas-js-execution-contract@1),
//   - evaluation of a solution (this module + the isolated evaluation command),
//   - individual pedagogical pilot tests,
//   - technical observations returned by the Runner,
//   - the pedagogical result computed ONLY here, on the Academy origin, by
//     comparing bounded technical observations with expected values that are
//     never sent to the Worker/Runner/learner code.
//
// The three pilot exercises are experimental technical pilots outside the
// durable curriculum. No skill is credited, nothing is written to the ATLAS
// database, no passport evidence is produced, no save format changes and no
// code/result is persisted. Local tests are not a tamper-proof certification.
//
// Exposed technical status "ok" is never enough to pass: a test passes only
// when validation is in-scope, execution completed, the observation type is
// valid and the observed value/state equals the expected one; the whole pilot
// passes only when every required test passes and none is not-evaluated.

import { sanitizeHtml, parseHtml, walk, textContent } from "./html.mjs";
import { ATLAS_JS_DEMO_HTML, ATLAS_JS_DEMO_CSS } from "./js-demo.mjs";
import { buildAtlasJsDocument } from "./js-document.mjs";
import { friendlyJsError, technicalJsError } from "./js-diagnostics.mjs";

export const ATLAS_JS_EVALUATION_CONTRACT = "atlas-js-evaluation@1";
export const ATLAS_JS_EVALUATION_REFERENTIAL = "atlas-js-evaluation-pilot@1";
export const ATLAS_JS_EVALUATION_STATUSES = Object.freeze(["passed", "failed", "not-evaluated"]);
export const ATLAS_JS_EVALUATION_STATUS_LABELS = Object.freeze({
  passed: "Pilot tests passed",
  failed: "Pilot tests failed",
  "not-evaluated": "Not evaluated",
});

const DOM_OBSERVE_IDS = Object.freeze(["qty", "cart-total"]);
const DOM_ZERO_TEXT = Object.freeze({ qty: "0", "cart-total": "Total: 0 €" });

export const ATLAS_JS_PILOTS = Object.freeze([
  Object.freeze({
    id: "pilot-revenue",
    title: "Pilot 1 — E-commerce revenue indicator",
    mode: "return",
    entry: "computeRevenue",
    usesDemoDocument: false,
    observeIds: Object.freeze([]),
    starterCode: "function computeRevenue(price, quantity) {\n  return 0;\n}\n",
    prompt: "Write a function computeRevenue(price, quantity) that returns the revenue as a number: price multiplied by quantity. Inputs are non-negative numbers. No rounding or formatting is required.",
    scenarios: Object.freeze([
      Object.freeze({ id: "standard", label: "Standard order: price 12.5, quantity 4", args: Object.freeze([12.5, 4]), clicks: Object.freeze([]), expectedNumber: 50 }),
      Object.freeze({ id: "zero-quantity", label: "Zero quantity: price 19.5, quantity 0", args: Object.freeze([19.5, 0]), clicks: Object.freeze([]), expectedNumber: 0 }),
      Object.freeze({ id: "zero-price", label: "Zero price: price 0, quantity 7", args: Object.freeze([0, 7]), clicks: Object.freeze([]), expectedNumber: 0 }),
      Object.freeze({ id: "decimal-price", label: "Decimal price: price 2.5, quantity 3", args: Object.freeze([2.5, 3]), clicks: Object.freeze([]), expectedNumber: 7.5 }),
      Object.freeze({ id: "large-order", label: "Large order: price 100, quantity 100", args: Object.freeze([100, 100]), clicks: Object.freeze([]), expectedNumber: 10000 }),
    ]),
  }),
  Object.freeze({
    id: "pilot-cart-total",
    title: "Pilot 2 — Cart collection total",
    mode: "return",
    entry: "cartTotal",
    usesDemoDocument: false,
    observeIds: Object.freeze([]),
    starterCode: "function cartTotal(items) {\n  return 0;\n}\n",
    prompt: "Write a function cartTotal(items) that returns the total amount of a cart as a number. items is an array of objects with numeric price and quantity properties; the total is the sum of price * quantity for every item. An empty cart totals 0.",
    scenarios: Object.freeze([
      Object.freeze({ id: "two-items", label: "Two items: (12.5 × 2) + (5 × 3)", args: Object.freeze([Object.freeze([Object.freeze({ price: 12.5, quantity: 2 }), Object.freeze({ price: 5, quantity: 3 })])]), clicks: Object.freeze([]), expectedNumber: 40 }),
      Object.freeze({ id: "empty-cart", label: "Empty cart", args: Object.freeze([Object.freeze([])]), clicks: Object.freeze([]), expectedNumber: 0 }),
      Object.freeze({ id: "single-item", label: "Single item: 7 × 4", args: Object.freeze([Object.freeze([Object.freeze({ price: 7, quantity: 4 })])]), clicks: Object.freeze([]), expectedNumber: 28 }),
      Object.freeze({ id: "zero-quantity-item", label: "Item with zero quantity: (9 × 0) + (2.5 × 2)", args: Object.freeze([Object.freeze([Object.freeze({ price: 9, quantity: 0 }), Object.freeze({ price: 2.5, quantity: 2 })])]), clicks: Object.freeze([]), expectedNumber: 5 }),
      Object.freeze({ id: "three-items", label: "Three items: (1.5 × 2) + (2.5 × 2) + (3 × 3)", args: Object.freeze([Object.freeze([Object.freeze({ price: 1.5, quantity: 2 }), Object.freeze({ price: 2.5, quantity: 2 }), Object.freeze({ price: 3, quantity: 3 })])]), clicks: Object.freeze([]), expectedNumber: 17 }),
    ]),
  }),
  Object.freeze({
    id: "pilot-dom-counter",
    title: "Pilot 3 — DOM counter and total after controlled clicks",
    mode: "dom",
    entry: null,
    usesDemoDocument: true,
    observeIds: DOM_OBSERVE_IDS,
    starterCode: "const addButton = document.querySelector('#add-item');\naddButton.addEventListener('click', function () {\n  // Update #qty and #cart-total after each controlled click.\n});\n",
    prompt: "Using the built-in Harbor & Pine demo document, write a script that registers a click listener on #add-item. On each click, #qty must display the number of clicks as text and #cart-total must display 'Total: ' + (clicks * 40) + ' €'. Before any click, #qty is '0' and #cart-total is 'Total: 0 €'.",
    scenarios: Object.freeze([
      Object.freeze({ id: "zero-clicks", label: "No click: counter 0 and total 0 €", args: Object.freeze([]), clicks: Object.freeze([]), expectedDom: DOM_ZERO_TEXT }),
      Object.freeze({ id: "one-click", label: "One controlled click on #add-item", args: Object.freeze([]), clicks: Object.freeze(["add-item"]), expectedDom: Object.freeze({ qty: "1", "cart-total": "Total: 40 €" }) }),
      Object.freeze({ id: "three-clicks", label: "Three controlled clicks on #add-item", args: Object.freeze([]), clicks: Object.freeze(["add-item", "add-item", "add-item"]), expectedDom: Object.freeze({ qty: "3", "cart-total": "Total: 120 €" }) }),
    ]),
  }),
]);

const PILOT_BY_ID = new Map(ATLAS_JS_PILOTS.map((pilot) => [pilot.id, pilot]));

export function pilotDisplayList() {
  return ATLAS_JS_PILOTS.map((pilot) => ({ id: pilot.id, title: pilot.title, entry: pilot.entry, mode: pilot.mode }));
}

export function getAtlasJsPilot(id) {
  return PILOT_BY_ID.get(id) ?? null;
}

function expectedDisplayFor(pilot, scenario) {
  if (pilot.mode === "dom") {
    return DOM_OBSERVE_IDS.map((id) => `${id} = ${JSON.stringify(scenario.expectedDom[id])}`).join(", ");
  }
  return String(scenario.expectedNumber);
}

function observedDomDisplay(readings) {
  if (!Array.isArray(readings) || readings.length === 0) return "(no DOM readings)";
  return readings
    .map((reading) => {
      if (!reading.exists) return `${reading.id} = (missing)`;
      const text = String(reading.text);
      const clipped = text.length > 80 ? text.slice(0, 77) + "..." : text;
      return `${reading.id} = ${JSON.stringify(clipped)}`;
    })
    .join(", ");
}

function formatObservation(observation) {
  if (!observation || typeof observation !== "object") return "(no observation)";
  const { type, value } = observation;
  if (type === "number") return typeof value === "number" ? String(value) : String(value);
  if (type === "string") return "string " + JSON.stringify(String(value).length > 80 ? String(value).slice(0, 77) + "..." : String(value));
  if (type === "boolean") return value ? "true" : "false";
  if (type === "null") return "null";
  if (type === "undefined") return "undefined";
  return `${String(type)} ${String(value)}`;
}

function baseScenarioResult(pilot, scenario) {
  return {
    scenarioId: scenario.id,
    label: scenario.label,
    status: "not-evaluated",
    reasonCode: "technical",
    expectedDisplay: expectedDisplayFor(pilot, scenario),
    observedDisplay: "not evaluated",
    explanation: "Not evaluated.",
    technical: "",
  };
}

function notEvaluated(pilot, scenario, reasonCode, explanation, technical = "") {
  return {
    ...baseScenarioResult(pilot, scenario),
    status: "not-evaluated",
    reasonCode,
    observedDisplay: "not evaluated",
    explanation,
    technical: String(technical).slice(0, 400),
  };
}

function validationNotEvaluated(pilot, scenario, validation) {
  const code = validation && typeof validation.code === "string" ? validation.code : "out-of-scope";
  const rawMessage = validation && typeof validation.message === "string" ? validation.message : "Source rejected by the synchronous subset validator.";
  const lineInfo = validation && Number.isInteger(validation.line) ? ` (line ${validation.line}${Number.isInteger(validation.column) ? `, column ${validation.column}` : ""})` : "";
  const prefix = code === "syntax-error"
    ? "Not evaluated — syntax error: "
    : code === "code-too-large"
      ? "Not evaluated — source too large: "
      : "Not evaluated — outside the supported synchronous subset: ";
  return notEvaluated(pilot, scenario, code, prefix + rawMessage + lineInfo);
}

// Host-side cross-check: the Worker's domReadings must match the sanitized
// snapshot the host itself parses. A mismatch is a protocol/technical failure,
// never a test failure or a pass, and never trusts the Runner blindly.
export function verifyDomSnapshotReadings(snapshotHtml, domReadings, observeIds) {
  if (typeof snapshotHtml !== "string" || !Array.isArray(domReadings)) return { ok: false, reason: "missing snapshot or readings" };
  if (domReadings.length !== observeIds.length) return { ok: false, reason: "reading count does not match observed ids" };
  const readings = new Map();
  for (let i = 0; i < domReadings.length; i++) {
    const reading = domReadings[i];
    if (!reading || reading.id !== observeIds[i]) return { ok: false, reason: "reading order/id mismatch" };
    readings.set(reading.id, reading);
  }
  let parsed;
  try {
    parsed = parseHtml(sanitizeHtml(snapshotHtml).html).root;
  } catch {
    return { ok: false, reason: "snapshot could not be parsed by the ATLAS sanitizer" };
  }
  for (const id of observeIds) {
    let found = null;
    walk(parsed, (node) => {
      if (!found && node.type === "element" && node.attrs?.id === id) found = node;
    });
    const reading = readings.get(id);
    if (!reading) return { ok: false, reason: `missing reading for ${id}` };
    if (reading.exists !== Boolean(found)) return { ok: false, reason: `existence mismatch for ${id}` };
    const expectedText = found ? textContent(found).slice(0, 2000) : "";
    if (reading.text !== expectedText) return { ok: false, reason: `snapshot/reading text mismatch for ${id}` };
  }
  return { ok: true };
}

// Grade ONE scenario response in the trusted host corrector. The response is
// the client envelope {type:"result", result} or any error/reset/rejected
// envelope. The expected value is checked here and never sent to the Worker.
export function evaluateAtlasJsScenario(pilot, scenario, response) {
  if (!pilot || !scenario) return notEvaluated(pilot ?? {}, scenario ?? {}, "technical", "Not evaluated — missing pilot definition.");
  if (!response || response.type !== "result" || !response.result) {
    const message = typeof response?.message === "string" ? response.message : "The Runner did not return an evaluation result.";
    return notEvaluated(pilot, scenario, "technical", "Not evaluated — the isolated Runner did not complete this test: " + message, String(response?.reason ?? response?.type ?? ""));
  }
  const result = response.result;
  if (result.kind !== "evaluation") {
    return notEvaluated(pilot, scenario, "protocol", "Not evaluated — the Runner returned an unexpected result kind.");
  }
  const validation = result.validation;
  if (result.status === "out_of_scope") {
    return validationNotEvaluated(pilot, scenario, validation);
  }
  if (!validation || validation.ok !== true) {
    if (validation && validation.code === "not-run") {
      return notEvaluated(pilot, scenario, result.status || "technical", "Not evaluated — the test did not complete in the Runner" + (result.error ? ": " + friendlyJsError(result.error) : "."), technicalJsError(result.error));
    }
    return validationNotEvaluated(pilot, scenario, validation);
  }
  if (result.status === "error") {
    const explanation = "Test failed — the solution raised an error: " + friendlyJsError(result.error);
    return {
      ...baseScenarioResult(pilot, scenario),
      status: "failed",
      reasonCode: "runtime-error",
      observedDisplay: "error (" + String(result.error?.name ?? "Error") + ")",
      explanation,
      technical: technicalJsError(result.error),
    };
  }
  if (result.status !== "ok") {
    return notEvaluated(
      pilot,
      scenario,
      result.status,
      `Not evaluated — execution did not complete (${result.status}): ${friendlyJsError(result.error) || "technical failure"}`,
      technicalJsError(result.error),
    );
  }

  if (pilot.mode === "return") {
    const observation = result.observation;
    if (!observation || observation.type !== "number" || typeof observation.value !== "number" || !Number.isFinite(observation.value)) {
      const got = formatObservation(observation);
      return {
        ...baseScenarioResult(pilot, scenario),
        status: "failed",
        reasonCode: "type-mismatch",
        observedDisplay: got,
        explanation: `Test failed — expected a finite number (${scenario.expectedNumber}), obtained ${got}.`,
      };
    }
    const observed = observation.value;
    const expected = scenario.expectedNumber;
    const observedDisplay = String(observed);
    if (observed === expected) {
      return {
        ...baseScenarioResult(pilot, scenario),
        status: "passed",
        reasonCode: null,
        observedDisplay,
        explanation: `Expected ${expected}, obtained ${observed}.`,
      };
    }
    return {
      ...baseScenarioResult(pilot, scenario),
      status: "failed",
      reasonCode: "value-mismatch",
      observedDisplay,
      explanation: `Test failed — expected ${expected}, obtained ${observed}.`,
    };
  }

  // DOM pilot: snapshot/readings cross-check + exact expected text comparison.
  const observeIds = pilot.observeIds;
  const readingCheck = verifyDomSnapshotReadings(result.snapshotHtml, result.domReadings, observeIds);
  if (!readingCheck.ok) {
    return notEvaluated(pilot, scenario, "protocol", `Not evaluated — technical DOM observation rejected by the host corrector (${readingCheck.reason}).`);
  }
  const observedDisplay = observedDomDisplay(result.domReadings);
  const mismatches = [];
  for (const id of observeIds) {
    const reading = result.domReadings.find((entry) => entry.id === id);
    const expected = scenario.expectedDom[id];
    const actual = reading && reading.exists ? reading.text : "(missing)";
    if (!reading || !reading.exists || actual !== expected) {
      mismatches.push(`${id}: expected ${JSON.stringify(expected)}, obtained ${JSON.stringify(actual)}`);
    }
  }
  if (mismatches.length === 0) {
    return {
      ...baseScenarioResult(pilot, scenario),
      status: "passed",
      reasonCode: null,
      observedDisplay,
      explanation: `Expected ${expectedDisplayFor(pilot, scenario)}; obtained ${observedDisplay}.`,
    };
  }
  return {
    ...baseScenarioResult(pilot, scenario),
    status: "failed",
    reasonCode: "value-mismatch",
    observedDisplay,
    explanation: "Test failed — " + mismatches.join("; ") + ".",
  };
}

export function createSkippedScenarioResult(pilot, scenario, previous) {
  const reasonCode = previous?.reasonCode ?? "technical";
  const message = previous?.explanation ? ` Not run because an earlier test was not evaluated (${previous.explanation}).` : "";
  return notEvaluated(pilot, scenario, reasonCode, "Not evaluated — this test was not run." + message);
}

export function summarizeAtlasJsEvaluation(pilot, results, meta = {}) {
  const safeResults = Array.isArray(results) ? results : [];
  const total = pilot.scenarios.length;
  let passedCount = 0;
  let failedCount = 0;
  let notEvaluatedCount = 0;
  for (const result of safeResults) {
    if (result.status === "passed") passedCount += 1;
    else if (result.status === "failed") failedCount += 1;
    else notEvaluatedCount += 1;
  }
  if (safeResults.length < total) notEvaluatedCount += total - safeResults.length;
  let status;
  let explanation;
  if (notEvaluatedCount > 0) {
    status = "not-evaluated";
    explanation = `Not evaluated — ${notEvaluatedCount} of ${total} pilot tests could not be evaluated under ${ATLAS_JS_EVALUATION_CONTRACT}. No test is considered passed and nothing is credited.`;
  } else if (passedCount === total) {
    status = "passed";
    explanation = `All ${total} pilot tests matched the expected values in the trusted local corrector. This is an experimental pilot result only: no skill is credited, nothing is saved and the passport is unchanged.`;
  } else {
    status = "failed";
    explanation = `Pilot tests failed — ${passedCount} of ${total} tests matched, ${failedCount} did not match. No skill is credited and nothing is saved.`;
  }
  const firstNotEvaluated = safeResults.find((result) => result.status === "not-evaluated");
  return {
    contract: ATLAS_JS_EVALUATION_CONTRACT,
    referentialVersion: ATLAS_JS_EVALUATION_REFERENTIAL,
    pilotId: pilot.id,
    pilotTitle: pilot.title,
    total,
    passedCount,
    failedCount,
    notEvaluatedCount,
    status,
    statusLabel: ATLAS_JS_EVALUATION_STATUS_LABELS[status],
    explanation,
    results: safeResults.map((result) => ({ ...result })),
    reasonCode: status === "not-evaluated" ? firstNotEvaluated?.reasonCode ?? "technical" : null,
    ...meta,
  };
}

export function getAtlasJsEvaluationPlan(pilotId) {
  const pilot = getAtlasJsPilot(pilotId);
  if (!pilot) throw Error("Unknown experimental pilot exercise.");
  let documentModel;
  if (pilot.usesDemoDocument) {
    const built = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
    if (!built.ok) throw Error(built.error || "The built-in pilot document is outside the experimental subset.");
    documentModel = built.document;
  }
  const scenarios = pilot.scenarios.map((scenario) => ({
    id: scenario.id,
    label: scenario.label,
    entry: pilot.entry,
    args: scenario.args,
    clicks: scenario.clicks,
    observeIds: pilot.observeIds,
    document: documentModel,
    expectedNumber: scenario.expectedNumber,
    expectedDom: scenario.expectedDom,
  }));
  return {
    contract: ATLAS_JS_EVALUATION_CONTRACT,
    referentialVersion: ATLAS_JS_EVALUATION_REFERENTIAL,
    pilot,
    scenarios,
    previewCss: ATLAS_JS_DEMO_CSS,
  };
}
