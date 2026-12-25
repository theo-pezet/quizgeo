// ATLAS JavaScript persistence contract (ATLAS JS PERSISTENCE 01).
//
// Pure validation and state-transition helpers for the nested `javascript`
// section of the `skilltrail.atlas` v2 document. No browser storage is
// accessed here: storage.mjs serializes every transition in the same
// dedicated IndexedDB transaction as HTML/CSS work. Validation reproduces
// frozen referentials; evidence projection lives in contract.mjs and credits
// only confirmed durable attempts eligible under the current/historical rules.

import { ATLAS_LIMITS } from "./limits.mjs";
import {
  ATLAS_JS_CURRICULUM_CONTRACT,
  ATLAS_JS_MODULE2_WORK_ITEMS,
  ATLAS_JS_MODULE2_VERSION,
  ATLAS_JS_MODULE2_SUPERSEDED_VERSION,
  ATLAS_JS_CURRICULUM_POLICY,
  ATLAS_JS_CURRICULUM_SUPERSEDED_POLICY,
  ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA,
  ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
} from "./js-curriculum-content.mjs";
import { getAtlasJsCurriculumPlan } from "./js-curriculum.mjs";
import { getAtlasJsCurriculumV2Plan } from "./js-curriculum-history.mjs";
import {
  ATLAS_JS_DOM_CONTRACT,
  ATLAS_JS_DOM_VERSION,
  ATLAS_JS_DOM_POLICY,
  ATLAS_JS_DOM_WORK_ITEMS,
  getAtlasJsDomItem,
  getAtlasJsDomReferential,
  getAtlasJsDomPlan,
  formatAtlasJsDomExpectedDisplay,
} from "./js-dom-curriculum.mjs";

export const ATLAS_JS_STATE_SCHEMA = "skilltrail.atlas.javascript";
export const ATLAS_JS_STATE_VERSION = 2;
export const ATLAS_JS_STATE_VERSION_V1 = 1;
export const ATLAS_JS_DOM_STATE_SCHEMA = "skilltrail.atlas.javascript.module3";
export const ATLAS_JS_DOM_STATE_VERSION = 1;
export const ATLAS_JS_STORAGE_CONTRACT = "atlas-js-persistence@2";
export const ATLAS_JS_STORAGE_CONTRACT_V1 = "atlas-js-persistence@1";
export const ATLAS_JS_REVISION_KINDS = Object.freeze(["autosave", "check", "import", "manual", "restore", "start"]);
export const ATLAS_JS_ITEM_IDS = Object.freeze(ATLAS_JS_MODULE2_WORK_ITEMS.map((item) => item.id));
export const ATLAS_JS_DOM_ITEM_IDS = Object.freeze(ATLAS_JS_DOM_WORK_ITEMS.map((item) => item.id));

const ITEM_IDS = new Set(ATLAS_JS_ITEM_IDS);
const DOM_ITEM_IDS = new Set(ATLAS_JS_DOM_ITEM_IDS);
const JS_MODULE_IDS = new Set(["module2", "module3"]);
const JS_ID_RE = /^atlas\.js-[a-z0-9-]+$/;
const STATUSES = ["passed", "failed", "not-evaluated"];
const OUTCOMES = ["independent", "with-help", "partial", "failed", "not-evaluated"];
const GATE_STATUSES = ["passed", "failed", "not-evaluated"];
const GATE_IDS = ["sync-subset", "observations-valid"];
const FAILURE_REASONS = new Set(["value-mismatch", "type-mismatch", "runtime-error"]);
const NOT_EVALUATED_REASONS = new Set([
  "out-of-scope", "syntax-error", "code-too-large", "timeout", "stopped", "memory", "stack",
  "output_limit", "microtask_limit", "dom_limit", "runner_error", "protocol", "technical", "not-run", "error",
]);

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

function clone(value) {
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

function isValidDate(value) {
  if (typeof value !== "string") return false;
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  if (hour > 23 || minute > 59 || second > 59) return false;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return false;
  if (m[8] !== "Z") {
    const [oh, om] = m[8].slice(1).split(":").map(Number);
    if (oh > 23 || om > 59) return false;
  }
  return !Number.isNaN(Date.parse(value));
}

const isBoundedString = (value, min, max) => typeof value === "string" && value.length >= min && value.length <= max;
const cloneData = (data) => clone(data);

// Format expected values exactly as the host curriculum plan does, without
// calling the evaluator or trusting imported display fields.
function formatExpectedDisplay(type, value) {
  if (type === "string") {
    const text = String(value);
    const clipped = text.length > 160 ? text.slice(0, 157) + "..." : text;
    return JSON.stringify(clipped);
  }
  if (type === "boolean") return value ? "true" : "false";
  return String(value);
}

function aggregateResultStatus(results) {
  if (results.length === 0) return "not-evaluated";
  if (results.some((result) => result.status === "not-evaluated")) return "not-evaluated";
  if (results.every((result) => result.status === "passed")) return "passed";
  return "failed";
}

function deriveGatesFromResults(results) {
  const outOfScopeFailure = results.some(
    (result) => result.status === "not-evaluated" && ["out-of-scope", "syntax-error", "code-too-large"].includes(result.reasonCode),
  );
  const notEvaluatedPresent = results.some((result) => result.status === "not-evaluated");
  return {
    "sync-subset": outOfScopeFailure ? "failed" : notEvaluatedPresent ? "not-evaluated" : "passed",
    "observations-valid": notEvaluatedPresent ? "not-evaluated" : "passed",
  };
}

export function createAtlasJsModule3Data() {
  return {
    schema: ATLAS_JS_DOM_STATE_SCHEMA,
    version: ATLAS_JS_DOM_STATE_VERSION,
    drafts: {},
    revisions: {},
    attempts: [],
    assistanceEvents: [],
    preferences: { lastActivityId: null },
  };
}

export function createAtlasJsData() {
  return {
    schema: ATLAS_JS_STATE_SCHEMA,
    version: ATLAS_JS_STATE_VERSION,
    drafts: {},
    revisions: {},
    attempts: [],
    assistanceEvents: [],
    preferences: { lastActivityId: null, lastScope: "module2" },
    module3: createAtlasJsModule3Data(),
  };
}

export function cloneAtlasJsData(data) {
  return clone(data);
}

// Version 1 stored only Module 2 records. Version 2 adds the isolated
// `module3` subsection and the lastScope preference; migration is additive,
// deterministic and in memory. The caller decides when to persist v2.
export function migrateAtlasJsData(data) {
  if (!isRecord(data)) throw Error("ATLAS JavaScript state: expected an object.");
  if (data.schema !== ATLAS_JS_STATE_SCHEMA) throw Error("ATLAS JavaScript state: schema must be " + ATLAS_JS_STATE_SCHEMA);
  if (!Number.isInteger(data.version) || data.version < 1) throw Error("ATLAS JavaScript state: unsupported version " + data.version);
  if (data.version > ATLAS_JS_STATE_VERSION) {
    throw Object.assign(Error("ATLAS JavaScript state: unsupported version " + data.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
  }
  if (data.version === ATLAS_JS_STATE_VERSION) return data;
  if (data.version !== ATLAS_JS_STATE_VERSION_V1) throw Error("ATLAS JavaScript state: no migration is registered from version " + data.version + ".");
  // Validate the historical v1 document under its own schema before any
  // transformation: v1 had only Module 2 collections and { lastActivityId }.
  validateAtlasJsHistoricalV1(data);
  const migrated = clone(data);
  migrated.version = ATLAS_JS_STATE_VERSION;
  const lastActivityId = migrated.preferences.lastActivityId;
  migrated.preferences = { lastActivityId, lastScope: "module2" };
  migrated.module3 = createAtlasJsModule3Data();
  return migrated;
}

function validateAtlasJsHistoricalV1(data) {
  if (!isRecord(data)) throw Error("ATLAS JavaScript state: expected an object.");
  if (data.schema !== ATLAS_JS_STATE_SCHEMA) throw Error("ATLAS JavaScript state: schema must be " + ATLAS_JS_STATE_SCHEMA);
  if (data.version !== ATLAS_JS_STATE_VERSION_V1) throw Error("ATLAS JavaScript state: historical validation requires version 1.");
  const allowed = ["schema", "version", "drafts", "revisions", "attempts", "assistanceEvents", "preferences"];
  if (Object.keys(data).some((k) => !allowed.includes(k))) throw Error("ATLAS JavaScript state v1 has unexpected fields.");
  const seenIds = new Set();
  validateJsContainer(data, { moduleId: "module2", itemIds: ITEM_IDS, seenIds, preferencesVersion: 1 });
  return true;
}

function moduleOfItemId(itemId) {
  if (ITEM_IDS.has(itemId)) return "module2";
  if (DOM_ITEM_IDS.has(itemId)) return "module3";
  return null;
}

function containerFor(data, moduleId) {
  return moduleId === "module3" ? data.module3 : data;
}

function assertJsItem(itemId, context) {
  const moduleId = typeof itemId === "string" ? moduleOfItemId(itemId) : null;
  if (!moduleId) throw Error(`ATLAS JavaScript ${context}: unknown Module 2/Module 3 activity or mini-project.`);
  return moduleId;
}

export function isAtlasJsKnownItem(itemId) {
  return typeof itemId === "string" && Boolean(moduleOfItemId(itemId));
}

export function getAtlasJsModule(itemId) {
  return typeof itemId === "string" ? moduleOfItemId(itemId) : null;
}

export function getAtlasJsAnyItem(itemId) {
  return getAtlasJsCurriculumItem(itemId) ?? getAtlasJsDomItem(itemId);
}

export function newAtlasJsId(prefix = "atlas-js-record") {
  try {
    if (globalThis.crypto?.randomUUID) return `${prefix}-${globalThis.crypto.randomUUID()}`;
  } catch {}
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function validateRevisionRecord(record, workId, seenIds, previousTime) {
  if (!isRecord(record)) throw Error(`ATLAS JavaScript revision for ${workId} must be an object.`);
  const keys = Object.keys(record);
  if (keys.some((k) => !["id", "at", "kind", "code"].includes(k))) throw Error(`ATLAS JavaScript revision for ${workId} has unexpected fields.`);
  if (!isBoundedString(record.id, 1, 200)) throw Error(`ATLAS JavaScript revision for ${workId} has an invalid id.`);
  if (seenIds.has(record.id)) throw Error("ATLAS JavaScript duplicate record id " + record.id);
  seenIds.add(record.id);
  if (!ATLAS_JS_REVISION_KINDS.includes(record.kind)) throw Error(`ATLAS JavaScript revision ${record.id} has an invalid kind.`);
  if (!isValidDate(record.at)) throw Error(`ATLAS JavaScript revision ${record.id} has an invalid date.`);
  const time = Date.parse(record.at);
  if (time < previousTime) throw Error(`ATLAS JavaScript revisions are out of chronological order for ${workId}.`);
  if (typeof record.code !== "string") throw Error(`ATLAS JavaScript revision ${record.id} code must be a string.`);
  if (record.code.length > ATLAS_LIMITS.jsCodeChars) throw Error(`ATLAS JavaScript revision ${record.id} exceeds the supported code size limit.`);
  return time;
}

function validateStoredAssistanceEvent(event) {
  if (!isRecord(event)) throw Error("ATLAS JavaScript assistance event must be an object.");
  const allowed = ["id", "schema", "moduleId", "itemId", "evaluationRef", "itemVersion", "edition", "policy", "kind", "hintIndex", "sequence", "at", "assistance", "durable", "persisted"];
  if (Object.keys(event).some((k) => !allowed.includes(k))) throw Error("ATLAS JavaScript assistance event has unexpected fields.");
  if (!isBoundedString(event.id, 1, 200)) throw Error("ATLAS JavaScript assistance event id missing.");
  if (event.schema !== ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA) throw Error("ATLAS JavaScript assistance event has an unsupported schema.");
  if (!isBoundedString(event.moduleId, 1, 100)) throw Error("ATLAS JavaScript assistance event moduleId missing.");
  if (typeof event.itemId !== "string" || !JS_ID_RE.test(event.itemId)) throw Error("ATLAS JavaScript assistance event itemId invalid.");
  if (!Number.isInteger(event.itemVersion) || event.itemVersion < 1) throw Error("ATLAS JavaScript assistance event itemVersion invalid.");
  if (event.evaluationRef !== `atlas:${event.itemId}@${event.itemVersion}`) throw Error("ATLAS JavaScript assistance event evaluationRef does not match item and version.");
  if (!isBoundedString(event.edition, 1, 100) || !isBoundedString(event.policy, 1, 100)) throw Error("ATLAS JavaScript assistance event edition/policy missing.");
  const jsModule = moduleOfItemId(event.itemId);
  if (!jsModule) throw Error("ATLAS JavaScript assistance event references an unknown Module 2/Module 3 item.");
  const item = jsModule === "module2" ? getAtlasJsCurriculumItem(event.itemId) : getAtlasJsDomItem(event.itemId);
  const referential = jsModule === "module2" ? getAtlasJsCurriculumReferential(item, event.itemVersion) : getAtlasJsDomReferential(item, event.itemVersion);
  if (!referential) throw Error("ATLAS JavaScript assistance event references an unknown frozen item version.");
  if (event.moduleId !== item.moduleId) throw Error("ATLAS JavaScript assistance event moduleId does not match its item.");
  if (event.edition !== referential.edition || event.policy !== referential.policy) throw Error("ATLAS JavaScript assistance event edition/policy does not match its frozen referential.");
  const kinds = Object.values(ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS);
  if (!kinds.includes(event.kind)) throw Error("ATLAS JavaScript assistance event kind invalid.");
  if (event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint) {
    if (!Number.isInteger(event.hintIndex) || event.hintIndex < 1 || event.hintIndex > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS JavaScript hint assistance event index invalid.");
  } else if (event.hintIndex !== null) {
    throw Error("ATLAS JavaScript solution assistance event must not carry a hint index.");
  }
  if (!Number.isInteger(event.sequence) || event.sequence < 0 || event.sequence > 100000) throw Error("ATLAS JavaScript assistance event sequence invalid.");
  if (!isValidDate(event.at)) throw Error("ATLAS JavaScript assistance event date invalid.");
  if (event.assistance !== true || event.persisted !== true) throw Error("ATLAS JavaScript stored assistance event must be marked assistance and persisted.");
  const expectedDurable = jsModule === "module2" ? true : referential.durableCredit === true;
  if (event.durable !== expectedDurable) {
    throw Error(expectedDurable
      ? `ATLAS JavaScript stored ${jsModule === "module2" ? "Module 2" : "Module 3"} assistance event must be marked durable.`
      : `ATLAS JavaScript stored ${jsModule === "module2" ? "Module 2" : "Module 3"} assistance event must not be marked durable.`);
  }
  return event;
}

function validateResultRecord(result, { scenarioIndex, knownCheckIds }) {
  if (!isRecord(result)) throw Error("ATLAS JavaScript attempt result must be an object.");
  const allowed = ["scenarioId", "label", "status", "reasonCode", "expectedDisplay", "observedDisplay", "explanation", "technical", "generated", "checkId"];
  if (Object.keys(result).some((k) => !allowed.includes(k))) throw Error("ATLAS JavaScript attempt result has unexpected fields.");
  if (!isBoundedString(result.scenarioId, 1, 100)) throw Error("ATLAS JavaScript attempt result scenarioId invalid.");
  if (!isBoundedString(result.label, 1, 400)) throw Error("ATLAS JavaScript attempt result label invalid.");
  if (!STATUSES.includes(result.status)) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} status invalid.`);
  if (!(result.reasonCode === null || isBoundedString(result.reasonCode, 1, 64))) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} reasonCode invalid.`);
  if (!isBoundedString(result.expectedDisplay, 1, 1000) || !isBoundedString(result.observedDisplay, 1, 1000)) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} display invalid.`);
  if (!isBoundedString(result.explanation, 1, 2000)) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} explanation invalid.`);
  if (typeof result.technical !== "string" || result.technical.length > 400) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} technical detail invalid.`);
  if (typeof result.generated !== "boolean") throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} generated flag invalid.`);
  if (!isBoundedString(result.checkId, 1, 80)) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} checkId invalid.`);
  if (knownCheckIds && !knownCheckIds.has(result.checkId)) throw Error(`ATLAS JavaScript attempt result ${scenarioIndex} has an unknown checkId for its referential.`);
  if (result.status === "passed") {
    if (result.reasonCode !== null) throw Error(`ATLAS JavaScript attempt passed result ${scenarioIndex} requires a null reasonCode.`);
    if (result.observedDisplay === "not evaluated" || /^\s*(not evaluated|test failed)/i.test(result.explanation)) throw Error(`ATLAS JavaScript attempt passed result ${scenarioIndex} conflicts with its explanation.`);
  } else if (result.status === "failed") {
    if (typeof result.reasonCode !== "string" || !FAILURE_REASONS.has(result.reasonCode)) throw Error(`ATLAS JavaScript attempt failed result ${scenarioIndex} requires a failure reasonCode.`);
    if (/^\s*not evaluated/i.test(result.explanation)) throw Error(`ATLAS JavaScript attempt failed result ${scenarioIndex} conflicts with its explanation.`);
  } else {
    if (typeof result.reasonCode !== "string" || FAILURE_REASONS.has(result.reasonCode) || result.reasonCode === "failed" || result.reasonCode === "passed" || result.reasonCode === "not-evaluated") throw Error(`ATLAS JavaScript attempt not-evaluated result ${scenarioIndex} requires a non-evaluated reasonCode.`);
    if (result.observedDisplay !== "not evaluated") throw Error(`ATLAS JavaScript attempt not-evaluated result ${scenarioIndex} must not expose an observation.`);
  }
}

function validateAttemptResultsAgainstPlan(attempt, plan) {
  if (attempt.total !== plan.scenarios.length || attempt.fixedScenarioCount !== plan.fixedScenarioCount || attempt.generatedScenarioCount !== plan.generatedScenarioCount) {
    throw Error(`ATLAS JavaScript attempt ${attempt.id} scenario counts do not match the frozen referential plan for seed ${attempt.seed}.`);
  }
  for (let index = 0; index < plan.scenarios.length; index++) {
    const scenario = plan.scenarios[index];
    const result = attempt.results[index];
    if (result.scenarioId !== scenario.id) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} result ${index} scenarioId ${result.scenarioId} does not match expected scenario ${scenario.id} for seed ${attempt.seed}.`);
    }
    if (result.label !== scenario.label) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} result ${result.scenarioId} label does not match its frozen scenario.`);
    }
    if (result.generated !== (scenario.generated === true)) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} result ${result.scenarioId} generated flag does not match its frozen scenario.`);
    }
    if (result.checkId !== scenario.checkId) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} result ${result.scenarioId} checkId does not match its frozen scenario check ${scenario.checkId}.`);
    }
    if (result.expectedDisplay !== formatExpectedDisplay(scenario.expectedType, scenario.expectedValue)) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} result ${result.scenarioId} expectedDisplay does not match its frozen scenario.`);
    }
  }
}

function parseCanonicalJsonStringPrefix(text, start) {
  if (text[start] !== '"') return { kind: "invalid" };
  let index = start + 1;
  while (index < text.length) {
    const ch = text[index];
    if (ch === '"') {
      const raw = text.slice(start, index + 1);
      let value;
      try { value = JSON.parse(raw); } catch { return { kind: "invalid" }; }
      if (typeof value !== "string" || JSON.stringify(value) !== raw) return { kind: "invalid" };
      return { kind: "complete", value, end: index + 1 };
    }
    if (ch === "\\") {
      if (index + 1 >= text.length) return { kind: "partial" };
      const escape = text[index + 1];
      if ('"\\/bfnrt'.includes(escape)) { index += 2; continue; }
      if (escape === "u") {
        const hex = text.slice(index + 2, index + 6);
        if (hex.length < 4) return /^[0-9a-fA-F]*$/.test(hex) ? { kind: "partial" } : { kind: "invalid" };
        if (!/^[0-9a-fA-F]{4}$/.test(hex)) return { kind: "invalid" };
        index += 6;
        continue;
      }
      return { kind: "invalid" };
    }
    if (ch.charCodeAt(0) < 0x20) return { kind: "invalid" };
    index += 1;
  }
  return { kind: "partial" };
}

function isCanonicalObservedClasses(value) {
  if (value === "") return true;
  const tokens = value.split(" ");
  if (tokens.length < 1 || tokens.length > 8) return false;
  if (tokens.some((token) => !/^[A-Za-z0-9_-]{1,64}$/.test(token))) return false;
  return [...new Set(tokens)].sort().join(" ") === value;
}

// Parse the canonical observation representation produced by the host
// corrector (`observedDomDisplay`): ordered `#id="text"` / `#id=(missing)`
// tokens, then expected class tokens `#id classes="..."` sorted unique, joined
// with `; ` and clipped overall to 1000 chars. It validates representation
// consistency only; the local evaluation is not claimed to be tamper-proof.
function parseCanonicalDomObservationDisplay(scenario, display) {
  if (typeof display !== "string" || !display.length || display.length > 1000) {
    return { ok: false, reason: "invalid observation display length" };
  }
  const defs = [
    ...scenario.observeIds.map((id) => ({ id, kind: "text", prefix: `#${id}=` })),
    ...Object.keys(scenario.expectedClasses ?? {}).map((id) => ({ id, kind: "classes", prefix: `#${id} classes=` })),
  ];
  const clippedPossible = display.length === 1000 && display.endsWith("...");
  const text = clippedPossible ? display.slice(0, 997) : display;
  let pos = 0;
  const parts = [];
  const truncated = () => ({ ok: true, complete: false, truncated: true, clippedText: clippedPossible, parts });
  for (let index = 0; index < defs.length; index++) {
    const def = defs[index];
    if (pos >= text.length) {
      if (clippedPossible) return truncated();
      return { ok: false, reason: `missing observation for #${def.id}` };
    }
    const rest = text.slice(pos);
    if (rest.length < def.prefix.length) {
      if (clippedPossible && def.prefix.startsWith(rest)) return truncated();
      return { ok: false, reason: `observation prefix mismatch for #${def.id}` };
    }
    if (!text.startsWith(def.prefix, pos)) return { ok: false, reason: `observation prefix mismatch for #${def.id}` };
    pos += def.prefix.length;
    if (pos >= text.length) {
      if (clippedPossible) return truncated();
      return { ok: false, reason: `missing observation value for #${def.id}` };
    }
    const valueRest = text.slice(pos);
    const part = { id: def.id, kind: def.kind, value: null, missing: false };
    if (valueRest.startsWith("(missing)")) {
      part.missing = true;
      pos += 9;
    } else if ("(missing)".startsWith(valueRest) && valueRest.length < 9) {
      if (clippedPossible) return truncated();
      return { ok: false, reason: `malformed missing marker for #${def.id}` };
    } else if (valueRest[0] === '"') {
      const parsed = parseCanonicalJsonStringPrefix(text, pos);
      if (parsed.kind === "partial") {
        if (clippedPossible) return truncated();
        return { ok: false, reason: `unterminated observation string for #${def.id}` };
      }
      if (parsed.kind === "invalid") return { ok: false, reason: `non-canonical observation string for #${def.id}` };
      if (def.kind === "text" && parsed.value.length > 80) return { ok: false, reason: `text observation exceeds display bound for #${def.id}` };
      if (def.kind === "classes" && !isCanonicalObservedClasses(parsed.value)) return { ok: false, reason: `class observation is not canonical for #${def.id}` };
      part.value = parsed.value;
      pos = parsed.end;
    } else {
      return { ok: false, reason: `malformed observation value for #${def.id}` };
    }
    parts.push(part);
    if (index < defs.length - 1) {
      if (pos >= text.length) {
        if (clippedPossible) return truncated();
        return { ok: false, reason: "missing observation separator" };
      }
      const sepRest = text.slice(pos);
      if (sepRest.length < 2) {
        if (clippedPossible && "; ".startsWith(sepRest)) return truncated();
        return { ok: false, reason: "missing observation separator" };
      }
      if (!text.startsWith("; ", pos)) return { ok: false, reason: "missing observation separator" };
      pos += 2;
    }
  }
  if (pos !== text.length) return { ok: false, reason: "trailing observation content" };
  return { ok: true, complete: !clippedPossible, truncated: clippedPossible, clippedText: clippedPossible, parts };
}

function validateDomAttemptResultsAgainstPlan(attempt, plan) {
  if (attempt.total !== plan.scenarios.length || attempt.fixedScenarioCount !== plan.fixedScenarioCount || attempt.generatedScenarioCount !== plan.generatedScenarioCount) {
    throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} scenario counts do not match the frozen referential plan for seed ${attempt.seed}.`);
  }
  for (let index = 0; index < plan.scenarios.length; index++) {
    const scenario = plan.scenarios[index];
    const result = attempt.results[index];
    if (result.scenarioId !== scenario.id) {
      throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${index} scenarioId ${result.scenarioId} does not match expected scenario ${scenario.id} for seed ${attempt.seed}.`);
    }
    if (result.label !== scenario.label) {
      throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} label does not match its frozen scenario.`);
    }
    if (result.generated !== (scenario.generated === true)) {
      throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} generated flag does not match its frozen scenario.`);
    }
    if (result.checkId !== scenario.checkId) {
      throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} checkId does not match its frozen scenario check ${scenario.checkId}.`);
    }
    const expectedDisplay = formatAtlasJsDomExpectedDisplay(scenario);
    if (result.expectedDisplay !== expectedDisplay) {
      throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} expectedDisplay does not match its frozen scenario.`);
    }
    if (result.status === "passed") {
      // The host corrector produces passed only when every observed text and
      // class matches the canonical expected observation exactly.
      if (result.observedDisplay !== expectedDisplay) {
        throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} passed status contradicts its observedDisplay (expected the canonical expected observation).`);
      }
      if (result.explanation !== `Expected ${expectedDisplay}; obtained ${result.observedDisplay}.`) {
        throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} passed status contradicts its canonical explanation.`);
      }
    } else if (result.status === "failed") {
      if (result.reasonCode === "runtime-error") {
        // protocol.mjs accepts any non-empty bounded error.name as a string;
        // the host corrector renders it as `error (<name>)`. Names may
        // legitimately contain parentheses or other protocol characters.
        const errorPrefix = "error (";
        const errorName = result.observedDisplay.startsWith(errorPrefix) && result.observedDisplay.endsWith(")")
          ? result.observedDisplay.slice(errorPrefix.length, -1)
          : "";
        if (errorName.length < 1 || errorName.length > 80 || result.observedDisplay.length !== errorPrefix.length + errorName.length + 1) {
          throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} runtime-error observedDisplay does not match the canonical error representation.`);
        }
        if (!result.explanation.startsWith("Test failed - the solution raised an error: ")) {
          throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} runtime-error explanation does not match the canonical failure representation.`);
        }
      } else if (result.reasonCode === "value-mismatch") {
        const inspection = parseCanonicalDomObservationDisplay(scenario, result.observedDisplay);
        if (!inspection.ok) {
          throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} failed observedDisplay is not canonical: ${inspection.reason}.`);
        }
        if (!result.explanation.startsWith("Test failed - ") || result.explanation.length <= "Test failed - ".length) {
          throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} value-mismatch explanation does not match the canonical failure representation.`);
        }
        if (inspection.complete && result.observedDisplay === expectedDisplay) {
          // If no displayed text could have been clipped, identical expected
          // and observed displays cannot be a genuine value mismatch.
          const couldHideDifference = scenario.observeIds.some((id) => scenario.expectedTexts[id].length > 77);
          if (!couldHideDifference) {
            throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} failed status contradicts its observedDisplay (identical to the expected observation).`);
          }
        }
      } else {
        throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} has a failure reasonCode not produced by the Module 3 corrector.`);
      }
    } else {
      if (!result.explanation.startsWith("Not evaluated - ")) {
        throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} result ${result.scenarioId} not-evaluated explanation does not match the canonical representation.`);
      }
    }
  }
}

// A plan depends only on the exercise, its edition and the seed. Every saved
// check is compared with its plan at each save, so plans already built are kept:
// building them again made typing slow with a long history.
const plans = new Map();
function frozenPlan(build, itemId, seed, version) {
  const key = `${itemId}@${version}#${seed}`;
  let plan = plans.get(key);
  if (!plan) {
    plan = build(itemId, { seed, version });
    if (plans.size >= 600) plans.clear();
    plans.set(key, plan);
  }
  return plan;
}

function validateAttemptRecord(attempt, { revisionsById, assistanceById, seenIds }) {
  if (!isRecord(attempt)) throw Error("ATLAS JavaScript attempt must be an object.");
  const allowed = [
    "id", "activityId", "version", "evaluationRef", "contract", "moduleVersion", "policy", "at", "seed", "codeRevisionId",
    "status", "outcome", "assistance", "hintsUsed", "solutionConsulted", "solutionConsultations", "assistanceEventIds",
    "passedCount", "failedCount", "notEvaluatedCount", "total", "fixedScenarioCount", "generatedScenarioCount",
    "reasonCode", "gates", "checks", "skills", "results",
  ];
  if (Object.keys(attempt).some((k) => !allowed.includes(k))) throw Error("ATLAS JavaScript attempt has unexpected fields.");
  if (!isBoundedString(attempt.id, 1, 200)) throw Error("ATLAS JavaScript attempt id missing.");
  if (seenIds.has(attempt.id)) throw Error("ATLAS JavaScript duplicate record id " + attempt.id);
  seenIds.add(attempt.id);
  if (typeof attempt.activityId !== "string" || !JS_ID_RE.test(attempt.activityId)) throw Error("ATLAS JavaScript attempt activityId invalid.");
  if (!Number.isInteger(attempt.version) || attempt.version < 1) throw Error("ATLAS JavaScript attempt version invalid.");
  if (attempt.evaluationRef !== `atlas:${attempt.activityId}@${attempt.version}`) throw Error("ATLAS JavaScript attempt evaluationRef does not match activity and version.");
  for (const key of ["contract", "moduleVersion", "policy"]) if (!isBoundedString(attempt[key], 1, 120)) throw Error(`ATLAS JavaScript attempt ${key} invalid.`);
  if (!isValidDate(attempt.at)) throw Error("ATLAS JavaScript attempt date invalid.");
  if (!Number.isInteger(attempt.seed) || attempt.seed < 0 || attempt.seed > 0xffffffff) throw Error("ATLAS JavaScript attempt seed invalid.");
  if (!isBoundedString(attempt.codeRevisionId, 1, 200)) throw Error("ATLAS JavaScript attempt codeRevisionId missing.");
  const revision = revisionsById.get(attempt.codeRevisionId);
  if (!revision) throw Error(`ATLAS JavaScript attempt ${attempt.id} references a missing code revision ${attempt.codeRevisionId}.`);
  if (revision.workId !== attempt.activityId) throw Error(`ATLAS JavaScript attempt ${attempt.id} references a revision from another activity.`);
  if (revision.kind !== "check") throw Error(`ATLAS JavaScript attempt ${attempt.id} must reference a check revision.`);
  if (Date.parse(revision.at) > Date.parse(attempt.at)) throw Error(`ATLAS JavaScript attempt ${attempt.id} is dated before its code revision.`);

  // Resolve the frozen referential from the known Module 2 or Module 3 item
  // and version. Current editions and historical @2 use their exact frozen
  // plan for the stored seed (Module 2 @2 uses the QA7 history generator);
  // Module 2 historical @1 and Module 3 historical @1 keep their own frozen
  // edition/policy/counts/check/skill mapping. Unknown references stay
  // structural and never credit durable skills (contract.mjs).
  const module2Item = getAtlasJsCurriculumItem(attempt.activityId);
  const module3Item = module2Item ? null : getAtlasJsDomItem(attempt.activityId);
  let referential = null;
  if (module2Item) {
    referential = getAtlasJsCurriculumReferential(module2Item, attempt.version);
    if (referential) {
      if (attempt.contract !== ATLAS_JS_CURRICULUM_CONTRACT) throw Error(`ATLAS JavaScript attempt ${attempt.id} contract does not match ${ATLAS_JS_CURRICULUM_CONTRACT}.`);
      if (attempt.moduleVersion !== referential.edition) throw Error(`ATLAS JavaScript attempt ${attempt.id} edition does not match its frozen referential (${referential.edition}).`);
      if (attempt.policy !== referential.policy) throw Error(`ATLAS JavaScript attempt ${attempt.id} policy does not match its frozen referential (${referential.policy}).`);
    }
  } else if (module3Item) {
    referential = getAtlasJsDomReferential(module3Item, attempt.version);
    if (referential) {
      if (attempt.contract !== ATLAS_JS_DOM_CONTRACT) throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} contract does not match ${ATLAS_JS_DOM_CONTRACT}.`);
      if (attempt.moduleVersion !== referential.edition) throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} edition does not match its frozen referential (${referential.edition}).`);
      if (attempt.policy !== referential.policy) throw Error(`ATLAS JavaScript Module 3 attempt ${attempt.id} policy does not match its frozen referential (${referential.policy}).`);
    }
  }

  if (!STATUSES.includes(attempt.status)) throw Error("ATLAS JavaScript attempt status invalid.");
  if (!OUTCOMES.includes(attempt.outcome)) throw Error("ATLAS JavaScript attempt outcome invalid.");
  if (!["independent", "with-help"].includes(attempt.assistance)) throw Error("ATLAS JavaScript attempt assistance invalid.");
  if (!Number.isInteger(attempt.hintsUsed) || attempt.hintsUsed < 0 || attempt.hintsUsed > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS JavaScript attempt hintsUsed invalid.");
  if (typeof attempt.solutionConsulted !== "boolean") throw Error("ATLAS JavaScript attempt solutionConsulted invalid.");
  if (!Number.isInteger(attempt.solutionConsultations) || attempt.solutionConsultations < 0 || attempt.solutionConsultations > 99) throw Error("ATLAS JavaScript attempt solutionConsultations invalid.");
  if (attempt.solutionConsulted !== (attempt.solutionConsultations > 0)) throw Error("ATLAS JavaScript attempt solutionConsulted contradicts solutionConsultations.");
  if (!Array.isArray(attempt.assistanceEventIds) || !attempt.assistanceEventIds.every((id) => isBoundedString(id, 1, 200))) throw Error("ATLAS JavaScript attempt assistanceEventIds invalid.");
  if (new Set(attempt.assistanceEventIds).size !== attempt.assistanceEventIds.length) throw Error("ATLAS JavaScript attempt assistanceEventIds contains a duplicate id.");

  // Distinguish distinct hint indices from the real historical event count.
  // Duplicate hint events with the same index are legitimate after a merge;
  // solution events may exceed the display/summary cap of 99 without deleting
  // any legitimate history.
  let hintEventsTotal = 0;
  let solutionEventsTotal = 0;
  const distinctHintIndices = new Set();
  for (const eventId of attempt.assistanceEventIds) {
    const event = assistanceById.get(eventId);
    if (!event) throw Error(`ATLAS JavaScript attempt ${attempt.id} references a missing assistance event ${eventId}.`);
    if (event.itemId !== attempt.activityId) throw Error(`ATLAS JavaScript assistance event ${eventId} belongs to another activity than attempt ${attempt.id}.`);
    if (Date.parse(event.at) > Date.parse(attempt.at)) throw Error(`ATLAS JavaScript assistance event ${eventId} is dated after attempt ${attempt.id}.`);
    if (event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint) {
      hintEventsTotal++;
      distinctHintIndices.add(event.hintIndex);
    } else {
      solutionEventsTotal++;
    }
  }
  if (attempt.hintsUsed !== distinctHintIndices.size) {
    throw Error(`ATLAS JavaScript attempt ${attempt.id} hintsUsed does not match its referenced hint events (${distinctHintIndices.size} distinct hint indices referenced, ${hintEventsTotal} events).`);
  }
  if (attempt.solutionConsulted !== (solutionEventsTotal > 0)) throw Error(`ATLAS JavaScript attempt ${attempt.id} solutionConsulted contradicts its referenced solution events.`);
  if (attempt.solutionConsultations !== Math.min(99, solutionEventsTotal)) {
    throw Error(`ATLAS JavaScript attempt ${attempt.id} solutionConsultations does not match its referenced solution events (${solutionEventsTotal} events, summary cap 99).`);
  }
  const expectedAssistance = distinctHintIndices.size > 0 || solutionEventsTotal > 0 ? "with-help" : "independent";
  if (attempt.assistance !== expectedAssistance) throw Error("ATLAS JavaScript attempt assistance contradicts its assistance events.");

  // Validate individual results first, then recompute every derived field.
  if (!Array.isArray(attempt.results) || attempt.results.length < 1 || attempt.results.length > 1000) throw Error("ATLAS JavaScript attempt results invalid.");
  const knownCheckIds = referential ? new Set(referential.checks) : null;
  const scenarioIds = new Set();
  const counts = { passed: 0, failed: 0, "not-evaluated": 0 };
  let generatedResults = 0;
  for (const [index, result] of attempt.results.entries()) {
    validateResultRecord(result, { scenarioIndex: index, knownCheckIds });
    if (scenarioIds.has(result.scenarioId)) throw Error("ATLAS JavaScript attempt results contain a duplicate scenarioId.");
    scenarioIds.add(result.scenarioId);
    counts[result.status]++;
    if (result.generated === true) generatedResults++;
  }
  const fixedResults = attempt.results.length - generatedResults;

  for (const key of ["passedCount", "failedCount", "notEvaluatedCount", "total", "fixedScenarioCount", "generatedScenarioCount"]) {
    if (!Number.isInteger(attempt[key]) || attempt[key] < 0) throw Error(`ATLAS JavaScript attempt ${key} invalid.`);
  }
  if (attempt.total < 1 || attempt.total > 1000) throw Error("ATLAS JavaScript attempt total invalid.");
  if (attempt.total !== attempt.results.length) throw Error("ATLAS JavaScript attempt results do not match total.");
  if (attempt.passedCount !== counts.passed || attempt.failedCount !== counts.failed || attempt.notEvaluatedCount !== counts["not-evaluated"]) {
    throw Error("ATLAS JavaScript attempt results counts contradict its summary counts.");
  }
  if (attempt.fixedScenarioCount !== fixedResults || attempt.generatedScenarioCount !== generatedResults) {
    throw Error("ATLAS JavaScript attempt fixed/generated counts contradict its results.");
  }
  if (attempt.fixedScenarioCount + attempt.generatedScenarioCount !== attempt.total) {
    throw Error("ATLAS JavaScript attempt fixed/generated counts do not add up to total.");
  }

  let plan = null;
  let domPlan = null;
  if (referential && module2Item) {
    if (attempt.version === 2) {
      plan = frozenPlan(getAtlasJsCurriculumV2Plan, module2Item.id, attempt.seed, 2);
    } else if (attempt.version === module2Item.version) {
      plan = frozenPlan(getAtlasJsCurriculumPlan, module2Item.id, attempt.seed, attempt.version);
    }
  } else if (referential && module3Item && attempt.version >= 2) {
    domPlan = frozenPlan(getAtlasJsDomPlan, module3Item.id, attempt.seed, attempt.version);
  }
  if (plan) {
    validateAttemptResultsAgainstPlan(attempt, plan);
  } else if (domPlan) {
    validateDomAttemptResultsAgainstPlan(attempt, domPlan);
  } else if (referential) {
    // Historical @1 referentials: frozen counts/checks/skills are verified,
    // while their legacy scenario list is deliberately not reconstructed from
    // a later edition. These referentials never credit the passport.
    if (attempt.total !== referential.fixedScenarioCount + referential.generatedScenarioCount || attempt.fixedScenarioCount !== referential.fixedScenarioCount || attempt.generatedScenarioCount !== referential.generatedScenarioCount) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} scenario counts do not match its frozen historical referential.`);
    }
    for (const checkId of referential.checks) {
      if (!attempt.results.some((result) => result.checkId === checkId)) {
        throw Error(`ATLAS JavaScript attempt ${attempt.id} is missing results for frozen referential check ${checkId}.`);
      }
    }
  }

  const derivedGates = deriveGatesFromResults(attempt.results);
  if (!isRecord(attempt.gates) || Object.keys(attempt.gates).length !== GATE_IDS.length || GATE_IDS.some((id) => !GATE_STATUSES.includes(attempt.gates[id]))) {
    throw Error("ATLAS JavaScript attempt gates invalid.");
  }
  for (const gateId of GATE_IDS) {
    if (attempt.gates[gateId] !== derivedGates[gateId]) {
      throw Error(`ATLAS JavaScript attempt ${attempt.id} gate ${gateId} contradicts its individual results.`);
    }
  }

  if (!Array.isArray(attempt.checks) || attempt.checks.length < 2 || attempt.checks.length > 200) throw Error("ATLAS JavaScript attempt checks invalid.");
  const checkIds = new Set();
  const gateEntries = new Map();
  for (const check of attempt.checks) {
    if (!isRecord(check) || Object.keys(check).some((k) => !["id", "kind", "status"].includes(k))) throw Error("ATLAS JavaScript attempt check shape invalid.");
    if (!isBoundedString(check.id, 1, 100) || checkIds.has(check.id)) throw Error("ATLAS JavaScript attempt check id invalid or duplicated.");
    if (!["gate", "check"].includes(check.kind)) throw Error("ATLAS JavaScript attempt check kind invalid.");
    if (!GATE_STATUSES.includes(check.status)) throw Error("ATLAS JavaScript attempt check status invalid.");
    checkIds.add(check.id);
    if (check.kind === "gate") {
      if (!GATE_IDS.includes(check.id)) throw Error("ATLAS JavaScript attempt gate check id invalid.");
      gateEntries.set(check.id, check.status);
    } else if (GATE_IDS.includes(check.id)) {
      throw Error("ATLAS JavaScript attempt integrity gate must use kind gate.");
    }
  }
  if (gateEntries.size !== GATE_IDS.length || GATE_IDS.some((id) => !gateEntries.has(id))) throw Error("ATLAS JavaScript attempt gates do not match its gate checks.");

  if (referential) {
    const expectedChecks = [
      ...GATE_IDS.map((id) => ({ id, kind: "gate", status: derivedGates[id] })),
      ...referential.checks.map((id) => ({
        id,
        kind: "check",
        status: aggregateResultStatus(attempt.results.filter((result) => result.checkId === id)),
      })),
    ];
    if (attempt.checks.length !== expectedChecks.length) throw Error("ATLAS JavaScript attempt checks do not match its frozen referential.");
    for (let index = 0; index < expectedChecks.length; index++) {
      const expected = expectedChecks[index];
      const actual = attempt.checks[index];
      if (actual.id !== expected.id || actual.kind !== expected.kind || actual.status !== expected.status) {
        throw Error(`ATLAS JavaScript attempt ${attempt.id} check ${actual.id} contradicts its results or frozen referential (expected ${expected.id} ${expected.kind} ${expected.status}).`);
      }
    }
  } else {
    const nonGateIds = new Set(attempt.checks.filter((check) => check.kind === "check").map((check) => check.id));
    for (const result of attempt.results) {
      if (!nonGateIds.has(result.checkId)) throw Error(`ATLAS JavaScript attempt ${attempt.id} result checkId ${result.checkId} is not listed in its checks.`);
    }
    for (const check of attempt.checks) {
      const expectedStatus = check.kind === "gate"
        ? derivedGates[check.id]
        : aggregateResultStatus(attempt.results.filter((result) => result.checkId === check.id));
      if (check.status !== expectedStatus) {
        throw Error(`ATLAS JavaScript attempt ${attempt.id} check ${check.id} contradicts its individual results.`);
      }
    }
  }

  if (!Array.isArray(attempt.skills) || attempt.skills.length > 50) throw Error("ATLAS JavaScript attempt skills invalid.");
  const skillIds = new Set();
  for (const skill of attempt.skills) {
    if (!isRecord(skill) || Object.keys(skill).some((k) => !["id", "status"].includes(k))) throw Error("ATLAS JavaScript attempt skill shape invalid.");
    if (!isBoundedString(skill.id, 1, 120) || skillIds.has(skill.id)) throw Error("ATLAS JavaScript attempt skill id invalid or duplicated.");
    if (!["demonstrated", "not-demonstrated", "not-evaluated"].includes(skill.status)) throw Error("ATLAS JavaScript attempt skill status invalid.");
    skillIds.add(skill.id);
  }
  if (referential) {
    const gatesPassed = GATE_IDS.every((id) => derivedGates[id] === "passed");
    const checkStatuses = Object.fromEntries(referential.checks.map((id) => [
      id,
      aggregateResultStatus(attempt.results.filter((result) => result.checkId === id)),
    ]));
    const expectedSkills = referential.skills.map((skillId) => {
      const mapped = referential.skillChecks?.[skillId] ?? [];
      let status;
      if (!gatesPassed) status = "not-evaluated";
      else if (mapped.some((checkId) => checkStatuses[checkId] === "not-evaluated")) status = "not-evaluated";
      else if (mapped.every((checkId) => checkStatuses[checkId] === "passed")) status = "demonstrated";
      else status = "not-demonstrated";
      return { id: skillId, status };
    });
    if (attempt.skills.length !== expectedSkills.length) throw Error("ATLAS JavaScript attempt skills do not match its frozen referential.");
    for (let index = 0; index < expectedSkills.length; index++) {
      if (attempt.skills[index].id !== expectedSkills[index].id || attempt.skills[index].status !== expectedSkills[index].status) {
        throw Error(`ATLAS JavaScript attempt ${attempt.id} skill ${attempt.skills[index].id} contradicts its results or frozen referential.`);
      }
    }
  } else if (attempt.status === "not-evaluated" && attempt.skills.some((skill) => skill.status === "demonstrated")) {
    throw Error("ATLAS JavaScript not-evaluated attempt cannot demonstrate a skill.");
  }

  const gatesPassed = GATE_IDS.every((id) => derivedGates[id] === "passed");
  let derivedStatus;
  let derivedOutcome;
  let derivedReasonCode;
  if (counts["not-evaluated"] > 0) {
    derivedStatus = "not-evaluated";
    derivedOutcome = "not-evaluated";
    derivedReasonCode = attempt.results.find((result) => result.status === "not-evaluated")?.reasonCode ?? "technical";
  } else if (counts.passed === attempt.total) {
    if (!gatesPassed) throw Error("ATLAS JavaScript evaluated attempt requires both integrity gates to pass.");
    derivedStatus = "passed";
    derivedOutcome = expectedAssistance;
    derivedReasonCode = null;
  } else {
    if (!gatesPassed) throw Error("ATLAS JavaScript evaluated attempt requires both integrity gates to pass.");
    derivedStatus = "failed";
    derivedOutcome = counts.passed > 0 ? "partial" : "failed";
    derivedReasonCode = null;
  }
  if (attempt.status !== derivedStatus) throw Error(`ATLAS JavaScript attempt ${attempt.id} status contradicts its results (${derivedStatus}).`);
  if (attempt.outcome !== derivedOutcome) throw Error(`ATLAS JavaScript attempt ${attempt.id} outcome contradicts its results (${derivedOutcome}).`);
  if (attempt.reasonCode !== derivedReasonCode) throw Error("ATLAS JavaScript attempt reasonCode contradicts its results.");
  return attempt;
}

function validateJsContainer(container, { moduleId, itemIds, seenIds, preferencesVersion = ATLAS_JS_STATE_VERSION }) {
  if (!isRecord(container)) throw Error(`ATLAS JavaScript ${moduleId} state section must be an object.`);
  if (!isRecord(container.drafts) || !isRecord(container.revisions) || !Array.isArray(container.attempts) || !Array.isArray(container.assistanceEvents) || !isRecord(container.preferences)) {
    throw Error(`ATLAS JavaScript ${moduleId} state has invalid sections.`);
  }
  if (Object.keys(container.drafts).length > ATLAS_LIMITS.drafts) throw Error(`ATLAS JavaScript ${moduleId} state: too many drafts.`);
  if (Object.keys(container.revisions).length > ATLAS_LIMITS.drafts) throw Error(`ATLAS JavaScript ${moduleId} state: too many revision histories.`);
  if (container.attempts.length > ATLAS_LIMITS.jsAttempts) throw Error(`ATLAS JavaScript ${moduleId} state: too many attempts (limit ${ATLAS_LIMITS.jsAttempts}); export or archive old records.`);
  if (container.assistanceEvents.length > ATLAS_LIMITS.jsAssistanceEvents) throw Error(`ATLAS JavaScript ${moduleId} state: too many assistance events.`);

  for (const [id, draft] of Object.entries(container.drafts)) {
    if (!JS_ID_RE.test(id) || !itemIds.has(id)) throw Error(`ATLAS JavaScript ${moduleId} state: invalid draft id ${id}`);
    if (!isRecord(draft)) throw Error(`ATLAS JavaScript draft ${id} must be an object.`);
    if (Object.keys(draft).some((k) => !["code", "updatedAt"].includes(k))) throw Error(`ATLAS JavaScript draft ${id} has unexpected fields.`);
    if (typeof draft.code !== "string") throw Error(`ATLAS JavaScript draft ${id} code must be a string.`);
    if (draft.code.length > ATLAS_LIMITS.jsCodeChars) throw Error(`ATLAS JavaScript draft ${id} exceeds the supported code size limit.`);
    if (!isValidDate(draft.updatedAt)) throw Error(`ATLAS JavaScript draft ${id} date invalid.`);
  }

  // Retention distinguishes ordinary draft revisions (bounded to 40 per work
  // item) from check revisions referenced by evaluated attempts (evidence,
  // bounded by the global attempts cap and state byte limit). Never classify
  // an evidence revision as an ordinary draft.
  const referencedRevisionIds = new Set();
  for (const attempt of container.attempts) {
    if (isRecord(attempt) && typeof attempt.codeRevisionId === "string") referencedRevisionIds.add(attempt.codeRevisionId);
  }
  const revisionsById = new Map();
  for (const [workId, list] of Object.entries(container.revisions)) {
    if (!JS_ID_RE.test(workId) || !itemIds.has(workId)) throw Error(`ATLAS JavaScript ${moduleId} state: invalid revision work id ${workId}`);
    if (!Array.isArray(list) || list.length === 0) throw Error(`ATLAS JavaScript revision list invalid for ${workId}.`);
    let ordinaryCount = 0;
    let previousTime = -Infinity;
    for (const revision of list) {
      previousTime = validateRevisionRecord(revision, workId, seenIds, previousTime);
      revisionsById.set(revision.id, { ...revision, workId });
      if (!referencedRevisionIds.has(revision.id)) ordinaryCount++;
    }
    if (ordinaryCount > ATLAS_LIMITS.jsRevisionsPerWork) {
      throw Error(`ATLAS JavaScript state: too many draft revisions for ${workId} (limit ${ATLAS_LIMITS.jsRevisionsPerWork}); export or archive old drafts.`);
    }
    if (list.length > ATLAS_LIMITS.jsRevisionsPerWork + ATLAS_LIMITS.jsAttempts) {
      throw Error(`ATLAS JavaScript state: too many revisions for ${workId}; export or archive old records.`);
    }
  }

  const assistanceById = new Map();
  for (const event of container.assistanceEvents) {
    validateStoredAssistanceEvent(event);
    if (moduleOfItemId(event.itemId) !== moduleId) throw Error(`ATLAS JavaScript ${moduleId} assistance event ${event.id} belongs to another module.`);
    if (seenIds.has(event.id)) throw Error("ATLAS JavaScript duplicate record id " + event.id);
    seenIds.add(event.id);
    assistanceById.set(event.id, event);
  }

  for (const attempt of container.attempts) {
    if (isRecord(attempt) && moduleOfItemId(attempt.activityId) !== moduleId) throw Error(`ATLAS JavaScript ${moduleId} attempt ${attempt.id} belongs to another module or unknown item.`);
    validateAttemptRecord(attempt, { revisionsById, assistanceById, seenIds });
  }

  if (moduleId === "module2") {
    if (preferencesVersion === ATLAS_JS_STATE_VERSION_V1) {
      if (Object.keys(container.preferences).some((k) => k !== "lastActivityId")) throw Error("ATLAS JavaScript preferences v1 contain an unsupported key.");
      if (!has(container.preferences, "lastActivityId")) throw Error("ATLAS JavaScript preferences.lastActivityId invalid.");
      const last = container.preferences.lastActivityId;
      if (!(last === null || (typeof last === "string" && ITEM_IDS.has(last)))) throw Error("ATLAS JavaScript preferences.lastActivityId invalid.");
    } else {
      if (Object.keys(container.preferences).some((k) => k !== "lastActivityId" && k !== "lastScope")) throw Error("ATLAS JavaScript preferences contain an unsupported key.");
      if (!has(container.preferences, "lastActivityId") || !has(container.preferences, "lastScope")) throw Error("ATLAS JavaScript preferences incomplete.");
      const last = container.preferences.lastActivityId;
      if (!(last === null || (typeof last === "string" && ITEM_IDS.has(last)))) throw Error("ATLAS JavaScript preferences.lastActivityId invalid.");
      if (!["module2", "module3"].includes(container.preferences.lastScope)) throw Error("ATLAS JavaScript preferences.lastScope invalid.");
    }
  } else {
    if (Object.keys(container.preferences).some((k) => k !== "lastActivityId")) throw Error("ATLAS JavaScript Module 3 preferences contain an unsupported key.");
    const last = container.preferences.lastActivityId;
    if (!(last === null || (typeof last === "string" && DOM_ITEM_IDS.has(last)))) throw Error("ATLAS JavaScript Module 3 preferences.lastActivityId invalid.");
  }
}

export function validateAtlasJsData(data) {
  if (!isRecord(data)) throw Error("ATLAS JavaScript state: expected an object.");
  if (data.version === ATLAS_JS_STATE_VERSION_V1) return validateAtlasJsData(migrateAtlasJsData(data));
  if (data.schema !== ATLAS_JS_STATE_SCHEMA) throw Error("ATLAS JavaScript state: schema must be " + ATLAS_JS_STATE_SCHEMA);
  if (!Number.isInteger(data.version) || data.version < 1) throw Error("ATLAS JavaScript state: unsupported version " + data.version);
  if (data.version > ATLAS_JS_STATE_VERSION) throw Error("ATLAS JavaScript state: unsupported version " + data.version + " (written by a newer version; left untouched)");
  if (data.version < ATLAS_JS_STATE_VERSION) throw Error("ATLAS JavaScript state: no migration is registered from version " + data.version + ".");
  const allowed = ["schema", "version", "drafts", "revisions", "attempts", "assistanceEvents", "preferences", "module3"];
  if (Object.keys(data).some((k) => !allowed.includes(k))) throw Error("ATLAS JavaScript state has unexpected fields.");
  if (!isRecord(data.module3)) throw Error("ATLAS JavaScript state: missing versioned Module 3 persistence section.");
  if (data.module3.schema !== ATLAS_JS_DOM_STATE_SCHEMA) throw Error("ATLAS JavaScript Module 3 state: schema must be " + ATLAS_JS_DOM_STATE_SCHEMA);
  if (data.module3.version !== ATLAS_JS_DOM_STATE_VERSION) throw Error("ATLAS JavaScript Module 3 state: unsupported version " + data.module3.version + ".");
  if (Object.keys(data.module3).some((k) => !["schema", "version", "drafts", "revisions", "attempts", "assistanceEvents", "preferences"].includes(k))) {
    throw Error("ATLAS JavaScript Module 3 state has unexpected fields.");
  }

  const seenIds = new Set();
  validateJsContainer(data, { moduleId: "module2", itemIds: ITEM_IDS, seenIds });
  validateJsContainer(data.module3, { moduleId: "module3", itemIds: DOM_ITEM_IDS, seenIds });
  return true;
}

export function atlasJsRecordIds(data) {
  const ids = [];
  for (const container of [data ?? {}, data?.module3 ?? {}]) {
    for (const list of Object.values(container.revisions ?? {})) for (const revision of list) ids.push(revision.id);
    for (const attempt of container.attempts ?? []) ids.push(attempt.id);
    for (const event of container.assistanceEvents ?? []) ids.push(event.id);
  }
  return ids;
}

export function pruneAtlasJsHistory(container, activityId, keep = ATLAS_LIMITS.jsRevisionsPerWork) {
  const list = container.revisions[activityId] ?? [];
  const droppedRevisions = [];
  // A confirmed evaluated attempt is evidence: its check revision is never
  // removed by a draft save or merge. Ordinary draft revisions keep the
  // existing bounded cap of 40 per work item.
  const evidenceRevisionIds = new Set(
    (container.attempts ?? [])
      .filter((attempt) => attempt && typeof attempt.codeRevisionId === "string")
      .map((attempt) => attempt.codeRevisionId),
  );
  let ordinaryOverflow = list.filter((revision) => !evidenceRevisionIds.has(revision.id)).length - keep;
  if (ordinaryOverflow > 0) {
    let index = 0;
    while (index < list.length && ordinaryOverflow > 0) {
      if (!evidenceRevisionIds.has(list[index].id)) {
        droppedRevisions.push(list[index].id);
        list.splice(index, 1);
        ordinaryOverflow--;
      } else {
        index++;
      }
    }
    if (list.length === 0) delete container.revisions[activityId];
  }
  return { droppedRevisions, droppedAttempts: [] };
}

export function applyAtlasJsDraft(data, { activityId, code, kind = "autosave", at, id = newAtlasJsId("atlas-js-revision") }) {
  const moduleId = assertJsItem(activityId, "draft");
  const container = containerFor(data, moduleId);
  if (typeof code !== "string") throw Error("ATLAS JavaScript draft: code must be a string.");
  if (code.length > ATLAS_LIMITS.jsCodeChars) throw Error("ATLAS JavaScript draft: code exceeds the supported size limit.");
  if (!ATLAS_JS_REVISION_KINDS.includes(kind)) throw Error("ATLAS JavaScript draft: unknown revision kind.");
  if (!isValidDate(at)) throw Error("ATLAS JavaScript draft: invalid date.");
  if (!isBoundedString(id, 1, 200)) throw Error("ATLAS JavaScript draft: invalid revision id.");
  const existingIds = new Set([...atlasJsRecordIds(data), ...Object.values(container.revisions).flat().map((r) => r.id)]);
  container.revisions ??= {};
  container.drafts ??= {};
  // Same content saved again by itself: not an edit, so the date stays.
  const before = container.drafts[activityId];
  container.drafts[activityId] = { code, updatedAt: kind === "autosave" && before?.code === code ? before.updatedAt : at };
  const list = (container.revisions[activityId] ??= []);
  const last = list[list.length - 1];
  let revision;
  if (kind === "autosave" && last && last.kind === "autosave" && Date.parse(at) >= Date.parse(last.at) && Date.parse(at) - Date.parse(last.at) < ATLAS_LIMITS.autosaveMergeMs) {
    last.code = code;
    last.at = at;
    revision = last;
  } else {
    if (existingIds.has(id)) throw Error("ATLAS JavaScript draft: duplicate revision id " + id);
    if (last && Date.parse(at) < Date.parse(last.at)) throw Error("ATLAS JavaScript draft: revision date must not precede existing revisions.");
    revision = { id, at, kind, code };
    list.push(revision);
  }
  const dropped = pruneAtlasJsHistory(container, activityId);
  return { revision: { ...revision }, ...dropped };
}

// New attempts must account for every assistance event already known for the
// same activity before their timestamp. The write boundary is deliberately
// applyAtlasJsCheck(), not validateAttemptRecord(): historical attempts from
// another backup/history must stay valid when a later merge adds divergent
// assistance, and later help never rewrites older facts. This only augments a
// newly written attempt with known applicable events (non-retroactive).
function canonicalizeAtlasJsAttemptAssistance(container, activityId, attempt) {
  if (!Array.isArray(attempt.assistanceEventIds)) return clone(attempt);
  const events = Array.isArray(container.assistanceEvents) ? container.assistanceEvents : [];
  const at = Date.parse(attempt.at);
  const ids = [...attempt.assistanceEventIds];
  const known = new Set(ids);
  for (const event of events) {
    if (!event || event.itemId !== activityId || !isValidDate(event.at) || Date.parse(event.at) > at) continue;
    if (!known.has(event.id)) {
      ids.push(event.id);
      known.add(event.id);
    }
  }
  const byId = new Map(events.filter((event) => event && typeof event.id === "string").map((event) => [event.id, event]));
  const distinctHints = new Set();
  let solutionEvents = 0;
  for (const id of ids) {
    const event = byId.get(id);
    if (!event || event.itemId !== activityId || !isValidDate(event.at) || Date.parse(event.at) > at) continue;
    if (event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint) {
      if (Number.isInteger(event.hintIndex)) distinctHints.add(event.hintIndex);
    } else if (event.kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.solution) {
      solutionEvents++;
    }
  }
  const assistance = distinctHints.size > 0 || solutionEvents > 0 ? "with-help" : "independent";
  let outcome = attempt.outcome;
  if (attempt.status === "passed") outcome = assistance;
  else if (attempt.status === "failed") outcome = attempt.passedCount > 0 ? "partial" : "failed";
  else if (attempt.status === "not-evaluated") outcome = "not-evaluated";
  return {
    ...clone(attempt),
    assistanceEventIds: ids,
    hintsUsed: distinctHints.size,
    solutionConsulted: solutionEvents > 0,
    solutionConsultations: Math.min(99, solutionEvents),
    assistance,
    outcome,
  };
}

export function applyAtlasJsCheck(data, { activityId, code, attempt, at }) {
  const moduleId = assertJsItem(activityId, "check");
  const container = containerFor(data, moduleId);
  if (typeof code !== "string") throw Error("ATLAS JavaScript check: code must be a string.");
  if (code.length > ATLAS_LIMITS.jsCodeChars) throw Error("ATLAS JavaScript check: code exceeds the supported size limit.");
  if (!isValidDate(at)) throw Error("ATLAS JavaScript check: invalid date.");
  if (!isRecord(attempt)) throw Error("ATLAS JavaScript check: attempt is required.");
  if (attempt.activityId !== activityId) throw Error("ATLAS JavaScript check: attempt activity does not match.");
  if (attempt.at !== at) throw Error("ATLAS JavaScript check: attempt date must match the check date.");
  if (!isBoundedString(attempt.codeRevisionId, 1, 200)) throw Error("ATLAS JavaScript check: attempt codeRevisionId missing.");
  if (container.attempts.length >= ATLAS_LIMITS.jsAttempts) throw Error("ATLAS JavaScript attempts history limit reached; export your work and archive old records before checking again.");
  if (atlasJsRecordIds(data).includes(attempt.codeRevisionId)) throw Error("ATLAS JavaScript check: duplicate code revision id.");
  const list = container.revisions[activityId] ?? [];
  if (list.some((revision) => Date.parse(revision.at) > Date.parse(at))) throw Error("ATLAS JavaScript check: check date must not precede existing revisions.");
  container.drafts ??= {};
  container.revisions ??= {};
  container.drafts[activityId] = { code, updatedAt: at };
  const listForItem = (container.revisions[activityId] ??= []);
  const revision = { id: attempt.codeRevisionId, at, kind: "check", code };
  listForItem.push(revision);
  const storedAttempt = canonicalizeAtlasJsAttemptAssistance(container, activityId, attempt);
  container.attempts.push(storedAttempt);
  const dropped = pruneAtlasJsHistory(container, activityId);
  const keptRevision = container.revisions[activityId]?.find((r) => r.id === revision.id) ?? null;
  return { attempt: clone(storedAttempt), revision: keptRevision ? { ...keptRevision } : null, ...dropped };
}

export function appendAtlasJsAssistanceEvent(data, event) {
  validateStoredAssistanceEvent(event);
  const moduleId = moduleOfItemId(event.itemId);
  const container = containerFor(data, moduleId);
  if (container.assistanceEvents.length >= ATLAS_LIMITS.jsAssistanceEvents) throw Error("ATLAS JavaScript assistance history limit reached; export your work before continuing.");
  if (atlasJsRecordIds(data).includes(event.id)) throw Error("ATLAS JavaScript assistance event id already exists: " + event.id);
  container.assistanceEvents.push(clone(event));
  return clone(event);
}

export function setAtlasJsPreference(data, { lastActivityId, scope = undefined }) {
  let resolvedScope = scope;
  if (resolvedScope === undefined || resolvedScope === null) {
    if (lastActivityId === null) resolvedScope = "module2";
    else {
      resolvedScope = typeof lastActivityId === "string" ? moduleOfItemId(lastActivityId) : null;
      if (!resolvedScope) throw Error("ATLAS JavaScript preference: unknown activity id.");
    }
  }
  if (!JS_MODULE_IDS.has(resolvedScope)) throw Error("ATLAS JavaScript preference: unknown scope.");
  if (resolvedScope === "module2") {
    if (!(lastActivityId === null || (typeof lastActivityId === "string" && ITEM_IDS.has(lastActivityId)))) throw Error("ATLAS JavaScript preference: unknown activity id.");
    data.preferences ??= { lastActivityId: null, lastScope: "module2" };
    data.preferences.lastActivityId = lastActivityId;
    data.preferences.lastScope = lastActivityId === null && scope === undefined ? data.preferences.lastScope ?? "module2" : "module2";
  } else {
    if (!(lastActivityId === null || (typeof lastActivityId === "string" && DOM_ITEM_IDS.has(lastActivityId)))) throw Error("ATLAS JavaScript preference: unknown Module 3 activity id.");
    data.module3.preferences ??= { lastActivityId: null };
    data.module3.preferences.lastActivityId = lastActivityId;
    data.preferences ??= { lastActivityId: null, lastScope: "module2" };
    data.preferences.lastScope = lastActivityId === null && scope === undefined ? data.preferences.lastScope ?? "module2" : "module3";
  }
  return { lastActivityId, scope: data.preferences.lastScope };
}

export function createStoredAtlasJsAssistanceEvent({ id, itemId, kind, hintIndex = null, at, sequence }) {
  const item = getAtlasJsAnyItem(itemId);
  if (!item) throw Error("ATLAS JavaScript assistance event requires a known Module 2 item or Module 3 item.");
  const moduleId = moduleOfItemId(item.id);
  const kinds = Object.values(ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS);
  if (!kinds.includes(kind)) throw Error("ATLAS JavaScript assistance event requires a known kind.");
  if (!isBoundedString(id, 1, 200)) throw Error("ATLAS JavaScript assistance event requires an id.");
  if (!isValidDate(at)) throw Error("ATLAS JavaScript assistance event requires a real date.");
  if (!Number.isInteger(sequence) || sequence < 0 || sequence > 100000) throw Error("ATLAS JavaScript assistance event requires a valid sequence.");
  let normalizedHintIndex = null;
  if (kind === ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint) {
    const total = item.hints?.length ?? 0;
    if (!Number.isInteger(hintIndex) || hintIndex < 1 || hintIndex > total) throw Error("ATLAS JavaScript hint assistance event requires a valid hint index.");
    normalizedHintIndex = hintIndex;
  }
  const module3Referential = moduleId === "module3" ? getAtlasJsDomReferential(item, item.version) : null;
  return Object.freeze({
    id,
    schema: ATLAS_JS_CURRICULUM_ASSISTANCE_EVENT_SCHEMA,
    moduleId: item.moduleId,
    itemId: item.id,
    evaluationRef: item.evaluationRef,
    itemVersion: item.version,
    edition: moduleId === "module2" ? ATLAS_JS_MODULE2_VERSION : ATLAS_JS_DOM_VERSION,
    policy: moduleId === "module2" ? ATLAS_JS_CURRICULUM_POLICY : ATLAS_JS_DOM_POLICY,
    kind,
    hintIndex: normalizedHintIndex,
    sequence,
    at,
    assistance: true,
    durable: moduleId === "module2" || module3Referential?.durableCredit === true,
    persisted: true,
  });
}

function cloneResult(result) {
  return {
    scenarioId: result.scenarioId,
    label: result.label,
    status: result.status,
    reasonCode: result.reasonCode ?? null,
    expectedDisplay: result.expectedDisplay,
    observedDisplay: result.observedDisplay,
    explanation: result.explanation,
    technical: result.technical ?? "",
    generated: result.generated === true,
    checkId: result.checkId,
  };
}

export function createAtlasJsAttemptFromSummary(summary, { id, at, codeRevisionId, assistanceEventIds }) {
  if (!isRecord(summary)) throw Error("ATLAS JavaScript attempt: summary is required.");
  if (!isRecord(summary.integrity) || summary.integrity.ok !== true) throw Error("ATLAS JavaScript attempt: only a complete summary with integrity.ok can be stored.");
  const module2Item = getAtlasJsCurriculumItem(summary.itemId);
  const module3Item = module2Item ? null : getAtlasJsDomItem(summary.itemId);
  const item = module2Item ?? module3Item;
  if (!item) throw Error("ATLAS JavaScript attempt: summary item is unknown.");
  if (summary.evaluationRef !== item.evaluationRef || summary.version !== item.version) throw Error("ATLAS JavaScript attempt: summary referential does not match the current item edition.");
  const expectedContract = module2Item ? ATLAS_JS_CURRICULUM_CONTRACT : ATLAS_JS_DOM_CONTRACT;
  const expectedEdition = module2Item ? ATLAS_JS_MODULE2_VERSION : ATLAS_JS_DOM_VERSION;
  const expectedPolicy = module2Item ? ATLAS_JS_CURRICULUM_POLICY : ATLAS_JS_DOM_POLICY;
  if (summary.contract !== expectedContract || summary.moduleVersion !== expectedEdition || summary.policy !== expectedPolicy) {
    throw Error("ATLAS JavaScript attempt: summary contract/edition/policy does not match the frozen current referential.");
  }
  if (!isBoundedString(id, 1, 200)) throw Error("ATLAS JavaScript attempt: id is required.");
  if (!isValidDate(at)) throw Error("ATLAS JavaScript attempt: date is invalid.");
  if (!isBoundedString(codeRevisionId, 1, 200)) throw Error("ATLAS JavaScript attempt: codeRevisionId is required.");
  if (!Array.isArray(assistanceEventIds) || !assistanceEventIds.every((e) => isBoundedString(e, 1, 200))) throw Error("ATLAS JavaScript attempt: assistanceEventIds invalid.");
  if (!Number.isInteger(summary.seed) || summary.seed < 0 || summary.seed > 0xffffffff) throw Error("ATLAS JavaScript attempt: seed invalid.");
  const checks = Array.isArray(summary.checks) ? summary.checks : [];
  const gates = {};
  for (const gateId of GATE_IDS) {
    const gate = checks.find((c) => c.kind === "gate" && c.id === gateId);
    if (!gate) throw Error("ATLAS JavaScript attempt: missing gate " + gateId);
    gates[gateId] = gate.status;
  }
  const attempt = {
    id,
    activityId: item.id,
    version: item.version,
    evaluationRef: item.evaluationRef,
    contract: summary.contract,
    moduleVersion: summary.moduleVersion,
    policy: summary.policy,
    at,
    seed: summary.seed,
    codeRevisionId,
    status: summary.status,
    outcome: summary.outcome,
    assistance: summary.assistance,
    hintsUsed: summary.hintsUsed,
    solutionConsulted: summary.solutionConsulted === true,
    solutionConsultations: summary.solutionConsultations ?? 0,
    assistanceEventIds: [...assistanceEventIds],
    passedCount: summary.passedCount,
    failedCount: summary.failedCount,
    notEvaluatedCount: summary.notEvaluatedCount,
    total: summary.total,
    fixedScenarioCount: summary.fixedScenarioCount,
    generatedScenarioCount: summary.generatedScenarioCount,
    reasonCode: summary.reasonCode ?? null,
    gates,
    checks: checks.map((c) => ({ id: c.id, kind: c.kind, status: c.status })),
    skills: (summary.skills ?? []).map((s) => ({ id: s.id, status: s.status })),
    results: (summary.results ?? []).map(cloneResult),
  };
  return clone(attempt);
}

// Merge support for native and global backups. `usedIds` contains identifiers
// already used by the current HTML/CSS records (and is extended internally).
// Module 2 lives at the top level of the section, Module 3 in `module3`; both
// are merged with the same rules and share one global record-id namespace.
function emptyJsMergeSubReport() {
  return {
    drafts: { added: 0, duplicates: 0, conflicts: 0 },
    revisions: { added: 0, duplicates: 0, conflicts: 0 },
    attempts: { added: 0, duplicates: 0, conflicts: 0 },
    assistanceEvents: { added: 0, duplicates: 0, conflicts: 0 },
    dropped: 0,
    totals: { added: 0, duplicates: 0, conflicts: 0 },
  };
}

function previewJsContainerMerge(current, incoming, { ids, report, conflicts, moduleId }) {
  const canonical = (x) => JSON.stringify(x);
  const byTime = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  const pushConflict = (entry) => conflicts.push(moduleId === "module3" ? { ...entry, module: "module3" } : entry);

  // Drafts.
  for (const [id, draft] of Object.entries(incoming.drafts)) {
    const existing = current.drafts[id];
    if (!existing) report.drafts.added++;
    else if (canonical(existing) === canonical(draft)) report.drafts.duplicates++;
    else {
      report.drafts.conflicts++;
      pushConflict({ kind: "js-draft", id });
    }
  }

  // Assistance events first (attempts reference them); never delete any event.
  const mergedEvents = new Map((current.assistanceEvents ?? []).map((e) => [e.id, e]));
  for (const event of incoming.assistanceEvents ?? []) {
    const existing = mergedEvents.get(event.id);
    if (!existing) {
      if (ids.has(event.id)) {
        report.assistanceEvents.conflicts++;
        pushConflict({ kind: "js-assistance id used elsewhere", id: event.id });
      } else {
        report.assistanceEvents.added++;
        ids.add(event.id);
        mergedEvents.set(event.id, event);
      }
    } else if (canonical(existing) === canonical(event)) report.assistanceEvents.duplicates++;
    else {
      report.assistanceEvents.conflicts++;
      pushConflict({ kind: "js-assistance", id: event.id });
    }
  }

  // Revisions union first (chronological, not capped yet).
  const incomingRevisionById = new Map();
  for (const [workId, list] of Object.entries(incoming.revisions ?? {})) {
    for (const revision of list) incomingRevisionById.set(revision.id, { ...revision, workId });
  }
  const unionRevisionsByWork = {};
  for (const workId of new Set([...Object.keys(current.revisions ?? {}), ...Object.keys(incoming.revisions ?? {})])) {
    const mine = current.revisions?.[workId] ?? [];
    const mineById = new Map(mine.map((revision) => [revision.id, revision]));
    const union = new Map(mine.map((revision) => [revision.id, revision]));
    for (const revision of incoming.revisions?.[workId] ?? []) {
      const existing = mineById.get(revision.id);
      if (existing) {
        if (canonical(existing) === canonical(revision)) report.revisions.duplicates++;
        else {
          report.revisions.conflicts++;
          pushConflict({ kind: "js-revision", workId, id: revision.id });
        }
      } else if (ids.has(revision.id)) {
        report.revisions.conflicts++;
        pushConflict({ kind: "js revision id used elsewhere", workId, id: revision.id });
      } else {
        report.revisions.added++;
        ids.add(revision.id);
        union.set(revision.id, revision);
      }
    }
    unionRevisionsByWork[workId] = [...union.values()].sort(byTime);
  }

  // Attempts: accept incoming attempts whose check revision and assistance
  // references merge without conflict and whose revision survives the union.
  const acceptedAttemptIds = new Set();
  const acceptedAttempts = [];
  const incomingEventsById = new Map((incoming.assistanceEvents ?? []).map((e) => [e.id, e]));
  for (const attempt of incoming.attempts ?? []) {
    const existing = (current.attempts ?? []).find((candidate) => candidate.id === attempt.id);
    if (existing) {
      if (canonical(existing) === canonical(attempt)) report.attempts.duplicates++;
      else {
        report.attempts.conflicts++;
        pushConflict({ kind: "js-attempt", id: attempt.id });
      }
      continue;
    }
    if (ids.has(attempt.id)) {
      report.attempts.conflicts++;
      pushConflict({ kind: "js attempt id used elsewhere", id: attempt.id });
      continue;
    }
    const revision = incomingRevisionById.get(attempt.codeRevisionId);
    const currentRevision = current.revisions?.[attempt.activityId]?.find((candidate) => candidate.id === attempt.codeRevisionId);
    if (!revision) {
      report.dropped += 1;
      continue;
    }
    const conflictingRevision = currentRevision && canonical(currentRevision) !== canonical({ id: revision.id, at: revision.at, kind: revision.kind, code: revision.code });
    if (conflictingRevision) {
      report.dropped += 1;
      report.attempts.conflicts++;
      pushConflict({ kind: "js-attempt referenced revision differs", id: attempt.id });
      continue;
    }
    const unionRevision = unionRevisionsByWork[attempt.activityId]?.find((candidate) => candidate.id === attempt.codeRevisionId);
    if (!unionRevision) {
      report.dropped += 1;
      continue;
    }
    const assistanceConflict = attempt.assistanceEventIds.some((eventId) => {
      const fromIncoming = incomingEventsById.get(eventId);
      const merged = mergedEvents.get(eventId);
      return !fromIncoming || !merged || canonical(fromIncoming) !== canonical(merged);
    });
    if (assistanceConflict) {
      report.attempts.conflicts++;
      pushConflict({ kind: "js-attempt referenced assistance event differs", id: attempt.id });
      continue;
    }
    report.attempts.added++;
    acceptedAttemptIds.add(attempt.id);
    acceptedAttempts.push(attempt);
    ids.add(attempt.id);
  }

  // Evidence protection: check revisions referenced by kept current attempts
  // or accepted incoming attempts are never ordinary drafts and never pruned.
  const protectedRevisionIdsByWork = new Map();
  const protect = (workId, revisionId) => {
    if (!protectedRevisionIdsByWork.has(workId)) protectedRevisionIdsByWork.set(workId, new Set());
    protectedRevisionIdsByWork.get(workId).add(revisionId);
  };
  for (const attempt of current.attempts ?? []) protect(attempt.activityId, attempt.codeRevisionId);
  for (const attempt of acceptedAttempts) protect(attempt.activityId, attempt.codeRevisionId);

  const mergedRevisionsByWork = {};
  const keptRevisionIds = new Map();
  for (const [workId, list] of Object.entries(unionRevisionsByWork)) {
    const protectedSet = protectedRevisionIdsByWork.get(workId) ?? new Set();
    let ordinaryOverflow = list.filter((revision) => !protectedSet.has(revision.id)).length - ATLAS_LIMITS.jsRevisionsPerWork;
    const kept = [];
    for (const revision of list) {
      if (protectedSet.has(revision.id) || ordinaryOverflow <= 0) {
        kept.push(revision);
      } else {
        ordinaryOverflow--;
        report.dropped++;
      }
    }
    if (kept.length) mergedRevisionsByWork[workId] = kept;
    keptRevisionIds.set(workId, new Set(kept.map((revision) => revision.id)));
  }
  for (const attempt of [...acceptedAttempts]) {
    if (!keptRevisionIds.get(attempt.activityId)?.has(attempt.codeRevisionId)) {
      acceptedAttemptIds.delete(attempt.id);
      report.attempts.added--;
      report.dropped++;
    }
  }
  report.totals = {
    added: report.drafts.added + report.revisions.added + report.attempts.added + report.assistanceEvents.added,
    duplicates: report.drafts.duplicates + report.revisions.duplicates + report.attempts.duplicates + report.assistanceEvents.duplicates,
    conflicts: report.drafts.conflicts + report.revisions.conflicts + report.attempts.conflicts + report.assistanceEvents.conflicts,
  };
  return { report, mergedRevisionsByWork, mergedEvents, acceptedAttemptIds };
}

export function previewAtlasJsMerge(current, incoming, usedIds = new Set()) {
  // Historical v1 inputs are validated under their own schema and migrated
  // additively in memory before previewing; neither input is mutated.
  const currentData = migrateAtlasJsData(current);
  const incomingData = migrateAtlasJsData(incoming);
  validateAtlasJsData(currentData);
  validateAtlasJsData(incomingData);
  const ids = new Set(usedIds);
  for (const id of atlasJsRecordIds(currentData)) ids.add(id);
  const report = {
    ...emptyJsMergeSubReport(),
    conflicts: [],
    module3: emptyJsMergeSubReport(),
  };
  const conflicts = report.conflicts;
  const module2Preview = previewJsContainerMerge(currentData, incomingData, { ids, report, conflicts, moduleId: "module2" });
  const module3Preview = previewJsContainerMerge(currentData.module3, incomingData.module3, { ids, report: report.module3, conflicts, moduleId: "module3" });
  report.totals = {
    added: report.totals.added + report.module3.totals.added,
    duplicates: report.totals.duplicates + report.module3.totals.duplicates,
    conflicts: report.totals.conflicts + report.module3.totals.conflicts,
  };
  report.dropped = report.dropped + report.module3.dropped;
  return {
    report,
    mergedRevisionsByWork: module2Preview.mergedRevisionsByWork,
    mergedEvents: module2Preview.mergedEvents,
    acceptedAttemptIds: module2Preview.acceptedAttemptIds,
    module3: {
      mergedRevisionsByWork: module3Preview.mergedRevisionsByWork,
      mergedEvents: module3Preview.mergedEvents,
      acceptedAttemptIds: module3Preview.acceptedAttemptIds,
    },
  };
}

function mergeJsContainer(currentContainer, incomingContainer, previewPart) {
  const mergedRevisionsByWork = previewPart.mergedRevisionsByWork;
  const mergedEvents = previewPart.mergedEvents;
  const acceptedAttemptIds = previewPart.acceptedAttemptIds;
  const next = {
    drafts: clone(currentContainer.drafts ?? {}),
    revisions: mergedRevisionsByWork,
    assistanceEvents: [...mergedEvents.values()],
    attempts: [],
    preferences: clone(currentContainer.preferences ?? {}),
  };
  for (const [id, draft] of Object.entries(incomingContainer.drafts ?? {})) {
    if (!has(next.drafts, id)) next.drafts[id] = clone(draft);
  }
  const keptIdsByWork = Object.fromEntries(
    Object.entries(mergedRevisionsByWork).map(([workId, list]) => [workId, new Set(list.map((revision) => revision.id))]),
  );
  const addAttempt = (attempt) => {
    if (!keptIdsByWork[attempt.activityId]?.has(attempt.codeRevisionId)) return;
    next.attempts.push(clone(attempt));
  };
  for (const attempt of currentContainer.attempts ?? []) addAttempt(attempt);
  for (const attempt of incomingContainer.attempts ?? []) {
    if (!acceptedAttemptIds.has(attempt.id)) continue;
    addAttempt(attempt);
  }
  if (next.preferences.lastActivityId === undefined) next.preferences.lastActivityId = null;
  if (next.preferences.lastActivityId === null && incomingContainer.preferences?.lastActivityId != null) {
    next.preferences.lastActivityId = incomingContainer.preferences.lastActivityId;
  }
  return next;
}

export function mergeAtlasJsData(current, incoming, usedIds = new Set()) {
  const currentData = migrateAtlasJsData(current);
  const incomingData = migrateAtlasJsData(incoming);
  validateAtlasJsData(currentData);
  validateAtlasJsData(incomingData);
  const preview = previewAtlasJsMerge(currentData, incomingData, usedIds);
  const next = cloneData(currentData);
  const merged2 = mergeJsContainer(currentData, incomingData, preview);
  next.drafts = merged2.drafts;
  next.revisions = merged2.revisions;
  next.assistanceEvents = merged2.assistanceEvents;
  next.attempts = merged2.attempts;
  next.preferences = merged2.preferences;
  const currentPrefs = currentData.preferences ?? { lastActivityId: null, lastScope: "module2" };
  if (currentPrefs.lastActivityId === null && incomingData.preferences?.lastActivityId !== null) {
    next.preferences.lastActivityId = incomingData.preferences.lastActivityId;
    next.preferences.lastScope = incomingData.preferences.lastScope ?? "module2";
  } else if (currentPrefs.lastActivityId === null && currentPrefs.lastScope === "module2" && incomingData.preferences?.lastScope === "module3" && incomingData.module3.preferences.lastActivityId !== null) {
    next.preferences.lastScope = "module3";
  } else {
    next.preferences.lastScope = currentPrefs.lastScope;
  }
  const merged3 = mergeJsContainer(currentData.module3, incomingData.module3, preview.module3);
  next.module3 = {
    schema: ATLAS_JS_DOM_STATE_SCHEMA,
    version: ATLAS_JS_DOM_STATE_VERSION,
    drafts: merged3.drafts,
    revisions: merged3.revisions,
    assistanceEvents: merged3.assistanceEvents,
    attempts: merged3.attempts,
    preferences: merged3.preferences,
  };
  if (next.preferences.lastActivityId === null && next.module3.preferences.lastActivityId !== null && incomingData.preferences?.lastScope === "module3") {
    next.preferences.lastScope = "module3";
  }
  validateAtlasJsData(next);
  return { data: next, report: preview.report };
}
