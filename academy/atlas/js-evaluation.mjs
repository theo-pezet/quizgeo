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
import { stream } from "../sim/prng.mjs";

export const ATLAS_JS_EVALUATION_CONTRACT = "atlas-js-evaluation@1";
export const ATLAS_JS_EVALUATION_REFERENTIAL = "atlas-js-evaluation-pilot@1";
export const ATLAS_JS_EVALUATION_DEFAULT_SEED = 20261220;
export const ATLAS_JS_EVALUATION_GENERATED_COUNTS = Object.freeze({
  "pilot-revenue": 3,
  "pilot-cart-total": 3,
  "pilot-dom-counter": 3,
});
export const ATLAS_JS_EVALUATION_STATUSES = Object.freeze(["passed", "failed", "not-evaluated"]);
export const ATLAS_JS_EVALUATION_STATUS_LABELS = Object.freeze({
  passed: "Pilot tests passed",
  failed: "Pilot tests failed",
  "not-evaluated": "Not evaluated",
});

const DOM_OBSERVE_IDS = Object.freeze(["qty", "cart-total"]);
const DOM_ZERO_TEXT = Object.freeze({ qty: "0", "cart-total": "Total: 0 €" });
const SUMMARY_RESULT_KEYS = new Set([
  "scenarioId", "label", "status", "reasonCode", "expectedDisplay", "observedDisplay", "explanation", "technical", "generated",
]);
const FAILURE_REASON_CODES = new Set(["value-mismatch", "type-mismatch", "runtime-error"]);
const NOT_EVALUATED_REASON_CODES = new Set([
  "out-of-scope", "syntax-error", "code-too-large", "timeout", "stopped", "memory", "stack",
  "output_limit", "microtask_limit", "dom_limit", "runner_error", "protocol", "technical", "not-run", "error",
]);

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

export function isValidAtlasJsEvaluationSeed(seed) {
  return Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff;
}

function normalizeEvaluationSeed(seed) {
  if (seed === undefined) return ATLAS_JS_EVALUATION_DEFAULT_SEED;
  if (!isValidAtlasJsEvaluationSeed(seed)) {
    throw Error("Evaluation seed must be an unsigned 32-bit integer.");
  }
  return seed;
}

// Generated scenarios are bounded, deterministic for a given seed, and their
// expected values are computed here in the trusted host corrector. They are
// kept alongside (never instead of) the five/five/three fixed scenarios. They
// improve pedagogical coverage and resist constant/fixed-only lookup answers;
// they are not presented as a tamper-proof anti-cheat device: evaluation is
// entirely local and the generator/seed are public.
function generateRevenueScenarios(seed) {
  const rand = stream(seed, "atlas-js-evaluation.pilot-revenue.generated@1");
  const fixedExpected = new Set([50, 0, 7.5, 10000]);
  const seen = new Set();
  const out = [];
  let attempts = 0;
  const count = ATLAS_JS_EVALUATION_GENERATED_COUNTS["pilot-revenue"];
  while (out.length < count && attempts < 500) {
    attempts += 1;
    // Quarter-euro prices and integer quantities keep binary products exact
    // for every mathematically equivalent legitimate solution.
    const price = (1 + Math.floor(rand() * 396)) / 4; // 0.25 .. 99.00
    const quantity = 1 + Math.floor(rand() * 24); // 1 .. 24
    const expected = price * quantity;
    if (fixedExpected.has(expected) || seen.has(expected)) continue;
    seen.add(expected);
    const index = out.length + 1;
    out.push(Object.freeze({
      id: `generated-${index}`,
      label: `Generated ${index}: price ${price}, quantity ${quantity}`,
      args: Object.freeze([price, quantity]),
      clicks: Object.freeze([]),
      expectedNumber: expected,
      generated: true,
    }));
  }
  if (out.length !== count) throw Error("Generated revenue scenarios could not be built within bounds.");
  return out;
}

function generateCartScenarios(seed) {
  const rand = stream(seed, "atlas-js-evaluation.pilot-cart-total.generated@1");
  const fixedExpected = new Set([40, 0, 28, 5, 17]);
  const seen = new Set();
  const out = [];
  const sizes = [4, 5, 6]; // bounded variable sizes, distinct from fixed carts 0..3
  for (let i = sizes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = sizes[i];
    sizes[i] = sizes[j];
    sizes[j] = tmp;
  }
  const count = ATLAS_JS_EVALUATION_GENERATED_COUNTS["pilot-cart-total"];
  for (let n = 0; n < count; n += 1) {
    let built = null;
    let attempts = 0;
    while (!built && attempts < 500) {
      attempts += 1;
      const size = sizes[n];
      const items = [];
      let total = 0;
      for (let k = 0; k < size; k += 1) {
        let price = (1 + Math.floor(rand() * 160)) / 4; // 0.25 .. 40.00 (quarters)
        let quantity = Math.floor(rand() * 8); // 0 .. 7
        if (k === 0) {
          quantity = 1 + Math.floor(rand() * 7); // positive first line keeps total > 0
          if (Number.isInteger(price)) price += 0.25; // guarantee a decimal price
        }
        if (k === size - 1) quantity = 0; // guaranteed zero-quantity line
        const item = Object.freeze({ price, quantity });
        items.push(item);
        total += price * quantity;
      }
      if (fixedExpected.has(total) || seen.has(total)) continue;
      seen.add(total);
      const index = n + 1;
      built = Object.freeze({
        id: `generated-${index}`,
        label: `Generated ${index}: ${size} items with decimal prices and a zero-quantity item`,
        args: Object.freeze([Object.freeze(items)]),
        clicks: Object.freeze([]),
        expectedNumber: total,
        generated: true,
      });
    }
    if (!built) throw Error("Generated cart scenarios could not be built within bounds.");
    out.push(built);
  }
  return out;
}

function generateDomScenarios(seed) {
  const rand = stream(seed, "atlas-js-evaluation.pilot-dom-counter.generated@1");
  const candidates = [2, 4, 5, 6, 7, 8];
  for (let i = candidates.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }
  const count = ATLAS_JS_EVALUATION_GENERATED_COUNTS["pilot-dom-counter"];
  return candidates.slice(0, count).map((clickCount, index) => Object.freeze({
    id: `generated-${index + 1}`,
    label: `Generated ${index + 1}: ${clickCount} controlled clicks on #add-item`,
    args: Object.freeze([]),
    clicks: Object.freeze(Array(clickCount).fill("add-item")),
    expectedDom: Object.freeze({
      qty: String(clickCount),
      "cart-total": `Total: ${clickCount * 40} €`,
    }),
    generated: true,
  }));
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
    generated: scenario.generated === true,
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

function summaryInconsistencyResult(expectedEntry, message) {
  return {
    scenarioId: expectedEntry.id,
    label: expectedEntry.label,
    status: "not-evaluated",
    reasonCode: "technical",
    expectedDisplay: "not evaluated",
    observedDisplay: "not evaluated",
    explanation: `Not evaluated — ${message}.`,
    technical: "",
    generated: expectedEntry.generated === true,
  };
}

function validateSummaryScenarioResult(result, expectedById, seenIds) {
  if (!result || typeof result !== "object" || Array.isArray(result)) return "result is not an object";
  if (typeof result.scenarioId !== "string" || !result.scenarioId) return "missing scenarioId";
  if (!expectedById.has(result.scenarioId)) return `unknown scenario id "${result.scenarioId.slice(0, 64)}"`;
  if (seenIds.has(result.scenarioId)) return `duplicate result for scenario "${result.scenarioId}"`;
  for (const key of Object.keys(result)) {
    if (!SUMMARY_RESULT_KEYS.has(key)) return `unexpected field "${String(key).slice(0, 40)}"`;
  }
  for (const key of ["scenarioId", "label", "status", "reasonCode", "expectedDisplay", "observedDisplay", "explanation", "technical"]) {
    if (!Object.prototype.hasOwnProperty.call(result, key)) return `missing field "${key}"`;
  }
  if (typeof result.label !== "string" || !result.label.length || result.label.length > 400) return "invalid label";
  if (!ATLAS_JS_EVALUATION_STATUSES.includes(result.status)) return `invalid status "${String(result.status).slice(0, 32)}"`;
  if (!(result.reasonCode === null || (typeof result.reasonCode === "string" && result.reasonCode.length > 0 && result.reasonCode.length <= 64))) return "invalid reasonCode";
  if (typeof result.expectedDisplay !== "string" || !result.expectedDisplay.length || result.expectedDisplay.length > 1000) return "invalid expectedDisplay";
  if (typeof result.observedDisplay !== "string" || !result.observedDisplay.length || result.observedDisplay.length > 1000) return "invalid observedDisplay";
  if (typeof result.explanation !== "string" || !result.explanation.length || result.explanation.length > 2000) return "invalid explanation";
  if (typeof result.technical !== "string" || result.technical.length > 400) return "invalid technical";
  if (Object.prototype.hasOwnProperty.call(result, "generated") && typeof result.generated !== "boolean") return "invalid generated flag";
  if (result.status === "passed") {
    if (result.reasonCode !== null) return "passed status requires a null reasonCode";
    if (result.observedDisplay === "not evaluated") return "passed status requires an observation";
    if (/^\s*(not evaluated|test failed)/i.test(result.explanation)) return "passed status conflicts with its explanation";
  } else if (result.status === "failed") {
    if (typeof result.reasonCode !== "string") return "failed status requires a reasonCode";
    if (NOT_EVALUATED_REASON_CODES.has(result.reasonCode)) return "failed status conflicts with its reasonCode";
    if (/^\s*not evaluated/i.test(result.explanation)) return "failed status conflicts with its explanation";
  } else {
    if (typeof result.reasonCode !== "string") return "not-evaluated status requires a reasonCode";
    if (FAILURE_REASON_CODES.has(result.reasonCode) || result.reasonCode === "failed" || result.reasonCode === "passed" || result.reasonCode === "not-evaluated") {
      return "not-evaluated status conflicts with its reasonCode";
    }
    if (result.observedDisplay !== "not evaluated") return "not-evaluated status must not expose an observation";
  }
  return null;
}

// Integrity-hardened summary: a global "passed" requires exactly one valid
// result for every expected scenario (fixed + generated from the plan), with
// coherent status/fields. Unknown ids, duplicates, missing/extra results,
// malformed results or incompatible statuses make the whole summary
// "not-evaluated" (technical) instead of a false success.
export function summarizeAtlasJsEvaluation(pilot, results, meta = {}) {
  const rawMeta = meta && typeof meta === "object" && !Array.isArray(meta) ? meta : {};
  const expectedSource = rawMeta.expectedScenarios ?? rawMeta.scenarios ?? rawMeta.plan?.scenarios ?? (pilot && Array.isArray(pilot.scenarios) ? pilot.scenarios : null);
  const restMeta = { ...rawMeta };
  delete restMeta.expectedScenarios;
  delete restMeta.scenarios;
  delete restMeta.plan;

  let expectedError = null;
  const expected = [];
  if (!Array.isArray(expectedSource)) {
    expectedError = "missing expected scenario list";
  } else {
    const seenExpected = new Set();
    for (const scenario of expectedSource) {
      if (!scenario || typeof scenario !== "object" || Array.isArray(scenario)) { expectedError = "malformed expected scenario"; break; }
      if (typeof scenario.id !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(scenario.id)) { expectedError = "malformed expected scenario id"; break; }
      if (seenExpected.has(scenario.id)) { expectedError = `duplicate expected scenario id "${scenario.id}"`; break; }
      seenExpected.add(scenario.id);
      expected.push({
        id: scenario.id,
        label: typeof scenario.label === "string" && scenario.label.length ? scenario.label.slice(0, 400) : scenario.id,
        generated: scenario.generated === true,
      });
    }
  }
  const expectedById = new Map(expected.map((entry) => [entry.id, entry]));
  let integrityError = expectedError;
  const list = Array.isArray(results) ? results : null;
  if (!integrityError && list === null) integrityError = "results must be an array";
  if (!integrityError && list.length !== expected.length) {
    integrityError = `expected exactly ${expected.length} results for the expected scenarios, received ${list.length}`;
  }
  if (!integrityError) {
    const seenIds = new Set();
    for (const result of list) {
      const shapeError = validateSummaryScenarioResult(result, expectedById, seenIds);
      if (shapeError) {
        integrityError = shapeError;
        break;
      }
      seenIds.add(result.scenarioId);
    }
    if (!integrityError) {
      for (const entry of expected) {
        if (!seenIds.has(entry.id)) {
          integrityError = `missing result for scenario "${entry.id}"`;
          break;
        }
      }
    }
  }

  const baseMetaFields = {
    contract: ATLAS_JS_EVALUATION_CONTRACT,
    referentialVersion: ATLAS_JS_EVALUATION_REFERENTIAL,
    pilotId: pilot?.id ?? "unknown",
    pilotTitle: pilot?.title ?? "Unknown pilot",
  };

  if (integrityError) {
    const safeError = String(integrityError).slice(0, 240);
    const placeholders = expected.map((entry) => summaryInconsistencyResult(entry, `result set failed the integrity check (${safeError})`));
    return {
      ...restMeta,
      ...baseMetaFields,
      seed: restMeta.seed ?? null,
      total: expected.length,
      fixedScenarioCount: restMeta.fixedScenarioCount ?? pilot?.scenarios?.length ?? 0,
      generatedScenarioCount: restMeta.generatedScenarioCount ?? Math.max(0, expected.length - (pilot?.scenarios?.length ?? 0)),
      passedCount: 0,
      failedCount: 0,
      notEvaluatedCount: expected.length,
      status: "not-evaluated",
      statusLabel: ATLAS_JS_EVALUATION_STATUS_LABELS["not-evaluated"],
      explanation: `Not evaluated — the pilot evaluation result set failed the integrity check: ${safeError}. No test is considered passed and nothing is credited.`,
      results: placeholders,
      reasonCode: "technical",
      integrity: { ok: false, error: safeError },
    };
  }

  const normalizedResults = list.map((result) => ({
    scenarioId: result.scenarioId,
    label: result.label,
    status: result.status,
    reasonCode: result.reasonCode,
    expectedDisplay: result.expectedDisplay,
    observedDisplay: result.observedDisplay,
    explanation: result.explanation,
    technical: result.technical,
    generated: result.generated === true,
  }));
  const total = expected.length;
  let passedCount = 0;
  let failedCount = 0;
  let notEvaluatedCount = 0;
  for (const result of normalizedResults) {
    if (result.status === "passed") passedCount += 1;
    else if (result.status === "failed") failedCount += 1;
    else notEvaluatedCount += 1;
  }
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
  const firstNotEvaluated = normalizedResults.find((result) => result.status === "not-evaluated");
  return {
    ...restMeta,
    ...baseMetaFields,
    seed: restMeta.seed ?? null,
    total,
    fixedScenarioCount: restMeta.fixedScenarioCount ?? pilot?.scenarios?.length ?? null,
    generatedScenarioCount: restMeta.generatedScenarioCount ?? Math.max(0, total - (pilot?.scenarios?.length ?? 0)),
    passedCount,
    failedCount,
    notEvaluatedCount,
    status,
    statusLabel: ATLAS_JS_EVALUATION_STATUS_LABELS[status],
    explanation,
    results: normalizedResults,
    reasonCode: status === "not-evaluated" ? firstNotEvaluated?.reasonCode ?? "technical" : null,
    integrity: { ok: true },
  };
}

function generatedScenariosFor(pilot, seed) {
  if (pilot.id === "pilot-revenue") return generateRevenueScenarios(seed);
  if (pilot.id === "pilot-cart-total") return generateCartScenarios(seed);
  if (pilot.id === "pilot-dom-counter") return generateDomScenarios(seed);
  throw Error("No generated scenario family is defined for this experimental pilot.");
}

export function getAtlasJsEvaluationPlan(pilotId, options = {}) {
  const pilot = getAtlasJsPilot(pilotId);
  if (!pilot) throw Error("Unknown experimental pilot exercise.");
  const seed = normalizeEvaluationSeed(options && typeof options === "object" ? options.seed : undefined);
  const generated = generatedScenariosFor(pilot, seed);
  let documentModel;
  if (pilot.usesDemoDocument) {
    const built = buildAtlasJsDocument(ATLAS_JS_DEMO_HTML);
    if (!built.ok) throw Error(built.error || "The built-in pilot document is outside the experimental subset.");
    documentModel = built.document;
  }
  const allScenarioDefinitions = [
    ...pilot.scenarios.map((scenario) => ({ ...scenario, generated: false })),
    ...generated,
  ];
  const scenarios = allScenarioDefinitions.map((scenario) => ({
    id: scenario.id,
    label: scenario.label,
    entry: pilot.entry,
    args: scenario.args,
    clicks: scenario.clicks,
    observeIds: pilot.observeIds,
    document: documentModel,
    expectedNumber: scenario.expectedNumber,
    expectedDom: scenario.expectedDom,
    generated: scenario.generated === true,
  }));
  return {
    contract: ATLAS_JS_EVALUATION_CONTRACT,
    referentialVersion: ATLAS_JS_EVALUATION_REFERENTIAL,
    seed,
    fixedScenarioCount: pilot.scenarios.length,
    generatedScenarioCount: generated.length,
    pilot,
    scenarios,
    previewCss: ATLAS_JS_DEMO_CSS,
  };
}
