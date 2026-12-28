// ATLAS native storage, backup and evidence contract (foundation, PERSISTENCE
// 01 and PERSISTENCE REVIEW 01). Pure functions only: no browser storage and
// no global backup integration live here. Browser persistence is implemented
// in storage.mjs; global backup v1 stays unchanged and ATLAS is not part of it.
//
// Evidence honesty: local JSON is not signed or tamper-proof. A record is a
// practice fact, not a professional certificate. Unknown historical
// references are preserved but never credited with skills.

import { ATLAS_LIMITS } from "./limits.mjs";
import { ATLAS_SKILLS } from "./content.mjs";
import {
  ATLAS_JS_CURRICULUM_SKILLS,
  ATLAS_JS_MODULE2_WORK_ITEMS,
  ATLAS_JS_MODULE2_VERSION,
  getAtlasJsCurriculumItem,
  getAtlasJsCurriculumReferential,
} from "./js-curriculum-content.mjs";
import {
  ATLAS_JS_STATE_VERSION as JS_STATE_VERSION,
  ATLAS_JS_STORAGE_CONTRACT,
  createAtlasJsData,
  migrateAtlasJsData,
  validateAtlasJsData,
  atlasJsRecordIds,
  previewAtlasJsMerge,
  mergeAtlasJsData,
  pruneAtlasJsHistory,
} from "./js-storage.mjs";
import {
  ATLAS_JS_DOM_WORK_ITEMS,
  getAtlasJsDomHistoricalCreditEligibility,
  getAtlasJsDomItem,
  getAtlasJsDomReferential,
} from "./js-dom-curriculum.mjs";
import { formsRecordIds, mergeFormsData, migrateFormsData, thinFormsHistory, validateFormsData } from "./forms-storage.mjs";

export const ATLAS_STATE_SCHEMA = "skilltrail.atlas";
export const ATLAS_STATE_VERSION = 2;
export const ATLAS_STATE_VERSION_V1 = 1;
export const ATLAS_BACKUP_FORMAT = "skilltrail.atlas.backup";
export const ATLAS_BACKUP_VERSION = 2;
export const ATLAS_BACKUP_VERSION_V1 = 1;
export const ATLAS_JS_STORAGE_REFERENCE = ATLAS_JS_STORAGE_CONTRACT;

export const ATLAS_SECTION_PROPOSAL = Object.freeze({
  section: "atlas",
  nativeFormat: ATLAS_BACKUP_FORMAT,
  versions: Object.freeze([1, 2]),
  currentVersion: ATLAS_BACKUP_VERSION,
  engine: "IndexedDB (database skilltrail-atlas, object store kv)",
  capabilities: Object.freeze(["export", "preview", "merge", "restore"]),
});

export const ATLAS_REVISION_KINDS = Object.freeze(["autosave", "check", "import", "manual", "restore", "start"]);

export const ATLAS_GLOBAL_V2_PROPOSAL = Object.freeze({
  format: "skilltrail.academy.global-backup",
  version: 2,
  v1Sections: Object.freeze(["finance", "python", "preferences"]),
  additiveSection: "atlas",
  note: "Implemented by ACADEMY GLOBAL BACKUP V2: keep v1 sections, readers and the explicit v1 compatibility export unchanged; add the atlas section through its registered native adapter and extend the sequential recovery journal. ATLAS remains disabled in normal mode; a v2 import containing ATLAS is refused before any write when its adapter is unavailable.",
});

// Checks that gate every skill credit for an attempt. A broken/unsafe page
// cannot demonstrate a skill even if an isolated skill check happens to pass.
export const ATLAS_CREDIT_GATE_CHECKS = Object.freeze([
  "document-structure",
  "css-contradictions",
  "safe-content",
]);

export const ATLAS_EVIDENCE_POLICY = Object.freeze({
  id: "atlas@1",
  version: 1,
  independent: "Solved on your own",
  withHelp: "Solved with guidance",
  incomplete: "Not yet complete",
  noPractice: "Not practised yet",
  rule: "For a whole work item, an attempt is independent only when every deterministic check passes and no hint was opened for that activity before the attempt. Any hint makes the attempt solved with guidance, never independent. Skill credit follows creditRule: only the checks mapped to that skill and the integrity gates decide which skills a partial project demonstrates.",
  creditRule: "A skill is credited only from a recorded deterministic check attempt when every integrity gate passes and every check mapped to that skill in its frozen referential passes. A partially successful project credits only the skills whose mapped checks passed, never all of its skills automatically. A failed gate credits no skill.",
  executionRule: "Typing in the editor, saving a draft, updating the preview or running the page is not evidence: only a recorded check attempt can credit a skill.",
  javascriptRule: "JavaScript Module 2 skills are credited only from an attempt stored in the confirmed IndexedDB snapshot under a frozen referential with durableCredit true (edition atlas-js-module2@3), and Module 3 DOM skills only from a confirmed saved attempt under the current durable edition atlas-js-module3@5 (policy atlas-js-module3-durable@5): both sync-subset and observations-valid gates must pass, every check mapped to the skill must pass, the check code revision and assistance history must be valid and referenced, and the attempt must be confirmed saved. Historical @4 Module 3 attempts remain readable under their frozen referential; for the JSDOM-PASS-001 affected skill web.js-dom-select.apply on the interactive cart, @4 credit requires at least one passed scenario demonstrating a state different from the initial empty cart, otherwise a new @5 evaluation is required while unaffected skills and legitimate autonomous proofs remain eligible. Experimental Module 2 referentials @1/@2 and Module 3 referentials @1/@2/@3 are kept in local history and never credit the passport or any durable skill retroactively; @4 stored results/skills are never rewritten. Free Run and diagnostic pilots are never evidence. This is persisted local pedagogical evidence, never a professional certification.",
  retentionClaim: false,
  retentionLabel: "Retention not assessed yet",
  retentionRule: "Retention is not claimed: Modules 0, 1, 2 and 3 currently offer one dedicated learning activity per skill and shared projects, not enough distinct, spaced activities to evidence retention.",
  tamperEvidence: "Local ATLAS backups are plain JSON, not signed: they are practice records, not a certificate or tamper-proof proof.",
});

export const ATLAS_SKILL_STATUS_LABELS = Object.freeze({
  none: ATLAS_EVIDENCE_POLICY.noPractice,
  "not-yet": ATLAS_EVIDENCE_POLICY.incomplete,
  "with-help": ATLAS_EVIDENCE_POLICY.withHelp,
  independent: ATLAS_EVIDENCE_POLICY.independent,
});

export function evaluationRef(activityId, version = 1) {
  return `atlas:${activityId}@${version}`;
}

export function evidenceId(activityId, version = 1, attemptId = "") {
  return `atlas:${activityId}@${version}:${attemptId}`;
}

export function outcomeLabel(outcome) {
  if (outcome === "independent") return ATLAS_EVIDENCE_POLICY.independent;
  if (outcome === "with-help") return ATLAS_EVIDENCE_POLICY.withHelp;
  return ATLAS_EVIDENCE_POLICY.incomplete;
}

// Append-only evaluation referentials (FORGE principle): each activity
// version freezes the exact check ids and skills it can credit. These entries
// are declared statically and never rebuilt from current objectives. A future
// change to checks or skills must increment the activity version and APPEND a
// new entry; review01-contract.test.mjs fails if code and this table drift.
const REFERENTIAL_ENTRIES = Object.freeze([
  {
    activityId: "atlas.html-document",
    version: 1,
    checks: ["document-structure", "css-contradictions", "doctype", "html-lang", "title", "charset", "viewport", "body-content", "safe-content"],
    skills: ["web.html-structure.apply"],
    skillChecks: {
      "web.html-structure.apply": ["doctype", "html-lang", "title", "charset", "viewport", "body-content"],
    },
  },
  {
    activityId: "atlas.html-headings",
    version: 1,
    checks: ["document-structure", "css-contradictions", "single-h1", "three-headings", "first-heading-h1", "heading-hierarchy", "safe-content"],
    skills: ["web.html-headings.apply"],
    skillChecks: {
      "web.html-headings.apply": ["single-h1", "three-headings", "first-heading-h1", "heading-hierarchy"],
    },
  },
  {
    activityId: "atlas.html-sections-links",
    version: 1,
    checks: ["document-structure", "css-contradictions", "landmarks", "main-sections", "services-list", "nav-links", "safe-content"],
    skills: ["web.html-sections-links.apply"],
    skillChecks: {
      "web.html-sections-links.apply": ["landmarks", "main-sections", "services-list", "nav-links"],
    },
  },
  {
    activityId: "atlas.html-accessibility",
    version: 1,
    checks: ["document-structure", "css-contradictions", "lang", "main-and-h1", "nav-label", "skip-link", "descriptive-links", "safe-content"],
    skills: ["web.html-accessibility.apply"],
    skillChecks: {
      "web.html-accessibility.apply": ["lang", "main-and-h1", "nav-label", "skip-link", "descriptive-links"],
    },
  },
  {
    activityId: "atlas.css-selectors",
    version: 1,
    checks: ["document-structure", "css-contradictions", "body-typography", "header-colours", "h1-size", "link-colour", "safe-content"],
    skills: ["web.css-selectors.apply"],
    skillChecks: {
      "web.css-selectors.apply": ["body-typography", "header-colours", "h1-size", "link-colour"],
    },
  },
  {
    activityId: "atlas.css-box-model",
    version: 1,
    checks: ["document-structure", "css-contradictions", "box-sizing", "card-padding", "card-border", "card-margin", "safe-content"],
    skills: ["web.css-box-model.apply"],
    skillChecks: {
      "web.css-box-model.apply": ["box-sizing", "card-padding", "card-border", "card-margin"],
    },
  },
  {
    activityId: "atlas.company-page",
    version: 1,
    checks: [
      "document-structure",
      "css-contradictions",
      "doctype-lang",
      "head-meta",
      "landmarks",
      "heading-hierarchy",
      "sections",
      "services-list",
      "nav-links",
      "accessibility",
      "css-typography",
      "css-header",
      "css-box-sizing",
      "css-content-layout",
      "css-section-spacing",
      "safe-content",
    ],
    skills: [
      "web.html-structure.apply",
      "web.html-headings.apply",
      "web.html-sections-links.apply",
      "web.html-accessibility.apply",
      "web.css-selectors.apply",
      "web.css-box-model.apply",
    ],
    skillChecks: {
      "web.html-structure.apply": ["doctype-lang", "head-meta"],
      "web.html-headings.apply": ["heading-hierarchy"],
      "web.html-sections-links.apply": ["landmarks", "sections", "services-list", "nav-links"],
      "web.html-accessibility.apply": ["accessibility"],
      "web.css-selectors.apply": ["css-typography", "css-header"],
      "web.css-box-model.apply": ["css-box-sizing", "css-content-layout", "css-section-spacing"],
    },
  },
  // ATLAS MODULE 01 — append-only Module 1 referentials. Existing Module 0
  // entries above are never edited. Each activity version 1 is new; its checks
  // and skill mapping are frozen and covered by module01.test.mjs.
  {
    activityId: "atlas.layout-flex-row",
    version: 1,
    checks: ["document-structure", "css-contradictions", "flex-bar-display", "flex-bar-direction", "flex-bar-gap", "flex-nav-row", "flex-nav-grow", "safe-content"],
    skills: ["web.flexbox-layout.apply"],
    skillChecks: {
      "web.flexbox-layout.apply": ["flex-bar-display", "flex-bar-direction", "flex-bar-gap", "flex-nav-row", "flex-nav-grow"],
    },
  },
  {
    activityId: "atlas.layout-align-distribute",
    version: 1,
    checks: ["document-structure", "css-contradictions", "align-justify", "align-items", "align-wrap-gap", "align-self", "safe-content"],
    skills: ["web.flex-alignment.apply"],
    skillChecks: {
      "web.flex-alignment.apply": ["align-justify", "align-items", "align-wrap-gap", "align-self"],
    },
  },
  {
    activityId: "atlas.layout-grid-cards",
    version: 1,
    checks: ["document-structure", "css-contradictions", "grid-display", "grid-columns-three", "grid-gap", "grid-align-items", "safe-content"],
    skills: ["web.grid-layout.apply"],
    skillChecks: {
      "web.grid-layout.apply": ["grid-display", "grid-columns-three", "grid-gap", "grid-align-items"],
    },
  },
  {
    activityId: "atlas.layout-fluid-panel",
    version: 1,
    checks: ["document-structure", "css-contradictions", "sizing-box-sizing", "sizing-page-fluid", "sizing-hero-fluid", "sizing-viewport-height", "safe-content"],
    skills: ["web.relative-sizing.apply"],
    skillChecks: {
      "web.relative-sizing.apply": ["sizing-box-sizing", "sizing-page-fluid", "sizing-hero-fluid", "sizing-viewport-height"],
    },
  },
  {
    activityId: "atlas.layout-media-query",
    version: 1,
    checks: ["document-structure", "css-contradictions", "media-query-min-width", "media-mobile-base", "media-desktop-row", "media-sidebar-desktop", "safe-content"],
    skills: ["web.media-queries.apply"],
    skillChecks: {
      "web.media-queries.apply": ["media-query-min-width", "media-mobile-base", "media-desktop-row", "media-sidebar-desktop"],
    },
  },
  {
    activityId: "atlas.layout-mobile-first",
    version: 1,
    checks: ["document-structure", "css-contradictions", "mobile-first-base", "mobile-first-grid-base", "mobile-first-min-width", "mobile-first-desktop", "safe-content"],
    skills: ["web.mobile-first-layout.apply"],
    skillChecks: {
      "web.mobile-first-layout.apply": ["mobile-first-base", "mobile-first-grid-base", "mobile-first-min-width", "mobile-first-desktop"],
    },
  },
  {
    activityId: "atlas.storefront-collection",
    version: 1,
    checks: [
      "document-structure",
      "css-contradictions",
      "doctype-lang",
      "head-meta",
      "heading-hierarchy",
      "landmarks",
      "storefront-sections",
      "nav-links",
      "accessibility",
      "css-typography",
      "css-header",
      "css-box-sizing",
      "product-card-box",
      "storefront-nav-flex",
      "storefront-nav-alignment",
      "storefront-grid",
      "storefront-container",
      "storefront-media-query",
      "storefront-mobile-first",
      "safe-content",
    ],
    skills: [
      "web.html-structure.apply",
      "web.html-headings.apply",
      "web.html-sections-links.apply",
      "web.html-accessibility.apply",
      "web.css-selectors.apply",
      "web.css-box-model.apply",
      "web.flexbox-layout.apply",
      "web.flex-alignment.apply",
      "web.grid-layout.apply",
      "web.relative-sizing.apply",
      "web.media-queries.apply",
      "web.mobile-first-layout.apply",
    ],
    skillChecks: {
      "web.html-structure.apply": ["doctype-lang", "head-meta"],
      "web.html-headings.apply": ["heading-hierarchy"],
      "web.html-sections-links.apply": ["landmarks", "storefront-sections", "nav-links"],
      "web.html-accessibility.apply": ["accessibility"],
      "web.css-selectors.apply": ["css-typography", "css-header"],
      "web.css-box-model.apply": ["css-box-sizing", "product-card-box"],
      "web.flexbox-layout.apply": ["storefront-nav-flex"],
      "web.flex-alignment.apply": ["storefront-nav-alignment"],
      "web.grid-layout.apply": ["storefront-grid"],
      "web.relative-sizing.apply": ["storefront-container"],
      "web.media-queries.apply": ["storefront-media-query"],
      "web.mobile-first-layout.apply": ["storefront-mobile-first"],
    },
  },
]);

function buildReferentials() {
  const table = Object.create(null);
  for (const entry of REFERENTIAL_ENTRIES) {
    const key = evaluationRef(entry.activityId, entry.version);
    if (Object.hasOwn(table, key)) throw Error("ATLAS referential: duplicate entry " + key);
    const skillChecks = {};
    for (const skill of entry.skills) {
      const list = entry.skillChecks?.[skill];
      if (!Array.isArray(list) || !list.length) throw Error(`ATLAS referential ${key}: missing check mapping for ${skill}.`);
      skillChecks[skill] = Object.freeze([...list]);
    }
    if (Object.keys(entry.skillChecks ?? {}).some((skill) => !entry.skills.includes(skill))) {
      throw Error(`ATLAS referential ${key}: check mapping names an unknown skill.`);
    }
    table[key] = Object.freeze({
      activityId: entry.activityId,
      version: entry.version,
      checks: Object.freeze([...entry.checks]),
      skills: Object.freeze([...entry.skills]),
      skillChecks: Object.freeze(skillChecks),
      policy: ATLAS_EVIDENCE_POLICY.id,
    });
  }
  return Object.freeze(table);
}

export const ATLAS_EVALUATION_REFERENTIALS = buildReferentials();

export function getReferential(activityId, version = 1) {
  const key = evaluationRef(activityId, version);
  return Object.hasOwn(ATLAS_EVALUATION_REFERENTIALS, key) ? ATLAS_EVALUATION_REFERENTIALS[key] : null;
}

export function knownActivityVersion(activityId, version = 1) {
  return Boolean(getReferential(activityId, version));
}

// Strict real calendar/timestamp validation (ISO 8601, explicit timezone).
export function isValidAtlasDate(value) {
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

export function classifyAttempt({ passed, helpEventIds = [] }) {
  if (!passed) return "not-yet";
  return helpEventIds.length ? "with-help" : "independent";
}

export function createAtlasState() {
  return { schema: ATLAS_STATE_SCHEMA, version: ATLAS_STATE_VERSION, attempts: [], helpEvents: [], drafts: {}, revisions: {}, javascript: createAtlasJsData() };
}

// Measure real UTF-8 bytes, not JavaScript UTF-16 code units: a CJK/emoji
// character is 3–4 bytes on disk even though `.length` counts it as 1–2.
let utf8Encoder = null;
export function utf8ByteLength(value) {
  const text = String(value ?? "");
  if (typeof TextEncoder === "function") {
    utf8Encoder ??= new TextEncoder();
    return utf8Encoder.encode(text).length;
  }
  if (typeof Buffer !== "undefined") return Buffer.byteLength(text, "utf8");
  let bytes = 0;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) {
      bytes += 4;
      i++;
    } else bytes += 3;
  }
  return bytes;
}

// Canonical pretty serialization used by the native backup download.
export function serializeAtlasBackup(backup) {
  return JSON.stringify(backup, null, 1);
}

// Document migrations. Version 1 (HTML/CSS only) migrates non-destructively to
// version 2 by adding the current versioned `javascript` persistence section
// and preserving every HTML/CSS record as-is. A v2 state whose nested
// `javascript` section is still schema v1 is upgraded in memory by adding the
// isolated Module 3 subsection (`javascript` v1 -> v2). A newer saved version
// (state or nested section) is refused (left untouched) rather than misread;
// older unknown versions are never guessed.
export function migrateAtlasStateDocument(doc) {
  if (!isRecord(doc)) throw Error("ATLAS state: expected an object.");
  if (doc.schema !== ATLAS_STATE_SCHEMA) throw Error("ATLAS state: schema must be " + ATLAS_STATE_SCHEMA);
  if (!Number.isInteger(doc.version) || doc.version < 1) throw Error("ATLAS state: unsupported version " + doc.version);
  if (doc.version > ATLAS_STATE_VERSION) {
    throw Object.assign(Error("ATLAS state: unsupported version " + doc.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
  }
  if (doc.version === ATLAS_STATE_VERSION) {
    const js = isRecord(doc.javascript) ? (doc.javascript.version === JS_STATE_VERSION ? doc.javascript : migrateAtlasJsData(doc.javascript)) : doc.javascript;
    const forms = isRecord(doc.forms) ? migrateFormsData(doc.forms) : doc.forms;
    if (js === doc.javascript && forms === doc.forms) return doc;
    const upgraded = cloneAtlasState(doc);
    if (doc.javascript !== undefined) upgraded.javascript = js;
    if (doc.forms !== undefined) upgraded.forms = forms;
    return upgraded;
  }
  if (doc.version === ATLAS_STATE_VERSION_V1) {
    const migrated = cloneAtlasState(doc);
    migrated.version = ATLAS_STATE_VERSION;
    migrated.javascript = createAtlasJsData();
    return migrated;
  }
  throw Error("ATLAS state: no migration is registered from version " + doc.version + " to " + ATLAS_STATE_VERSION + ".");
}

function validateAttemptChecks(activityId, version, checks, passed, { allowUnknownReferences = false } = {}) {
  if (!Array.isArray(checks) || checks.length === 0) throw Error("ATLAS attempt checks must be a non-empty list of individual check results.");
  const seen = new Set();
  for (const check of checks) {
    if (!check || typeof check !== "object" || Array.isArray(check)) throw Error("ATLAS attempt checks must contain { id, ok } objects.");
    if (typeof check.id !== "string" || !check.id) throw Error("ATLAS attempt check missing id.");
    if (seen.has(check.id)) throw Error("ATLAS attempt has duplicate check id " + check.id);
    seen.add(check.id);
    if (typeof check.ok !== "boolean") throw Error("ATLAS attempt check ok must be a boolean.");
  }
  const ref = getReferential(activityId, version);
  if (!ref) {
    if (!allowUnknownReferences) throw Error(`ATLAS attempt references unknown activity/version: ${activityId}@${version}.`);
  } else {
    const expected = new Set(ref.checks);
    for (const id of seen) if (!expected.has(id)) throw Error(`ATLAS attempt has an unknown check id for ${activityId}@${version}: ${id}.`);
    const missing = [...expected].filter((id) => !seen.has(id));
    if (missing.length) throw Error(`ATLAS attempt is missing check results for ${activityId}@${version}: ${missing.join(", ")}.`);
  }
  const computedPassed = checks.every((c) => c.ok === true);
  if (passed !== computedPassed) throw Error("ATLAS attempt passed must equal the combined individual check results.");
}

export function createAtlasAttempt({ id, activityId, version = 1, passed, checks = [], helpEventIds = [], at }) {
  if (typeof id !== "string" || !id.trim()) throw Error("ATLAS attempt needs an id.");
  if (typeof activityId !== "string" || !activityId.trim()) throw Error("ATLAS attempt needs an activityId.");
  if (!Number.isInteger(version) || version < 1) throw Error("ATLAS attempt version must be a positive integer.");
  if (!knownActivityVersion(activityId, version)) throw Error(`ATLAS attempt references unknown activity/version: ${activityId}@${version}.`);
  if (!isValidAtlasDate(at)) throw Error("ATLAS attempt at must be a real ISO 8601 date-time string.");
  if (typeof passed !== "boolean") throw Error("ATLAS attempt passed must be a boolean.");
  if (!Array.isArray(helpEventIds) || !helpEventIds.every((h) => typeof h === "string" && h)) throw Error("ATLAS attempt helpEventIds must be a list of ids.");
  if (new Set(helpEventIds).size !== helpEventIds.length) throw Error("ATLAS attempt helpEventIds contains a duplicate id.");
  validateAttemptChecks(activityId, version, checks, passed);
  const attempt = {
    id,
    activityId,
    version,
    evaluationRef: evaluationRef(activityId, version),
    at,
    passed,
    checks: checks.map((c) => ({ id: c.id, ok: c.ok })),
    helpEventIds: [...helpEventIds],
    outcome: classifyAttempt({ passed, helpEventIds }),
  };
  return attempt;
}

export function createAtlasHelpEvent({ id, activityId, version = 1, index = 1, at, type = "hint" }) {
  if (typeof id !== "string" || !id.trim()) throw Error("ATLAS help event needs an id.");
  if (typeof activityId !== "string" || !activityId.trim()) throw Error("ATLAS help event needs an activityId.");
  if (!Number.isInteger(version) || version < 1) throw Error("ATLAS help event version must be a positive integer.");
  if (!knownActivityVersion(activityId, version)) throw Error(`ATLAS help event references unknown activity/version: ${activityId}@${version}.`);
  if (!Number.isInteger(index) || index < 1 || index > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS help event index must be between 1 and " + ATLAS_LIMITS.hintsPerActivity + ".");
  if (type !== "hint") throw Error("ATLAS prototype only records hint help events.");
  if (!isValidAtlasDate(at)) throw Error("ATLAS help event at must be a real ISO 8601 date-time string.");
  return { id, activityId, version, type, index, at };
}

const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);

export function validateAtlasState(doc, { allowUnknownReferences = false } = {}) {
  if (!isRecord(doc)) throw Error("ATLAS state: expected an object.");
  if (doc.schema !== ATLAS_STATE_SCHEMA) throw Error("ATLAS state: schema must be " + ATLAS_STATE_SCHEMA);
  if (doc.version !== ATLAS_STATE_VERSION) throw Error("ATLAS state: unsupported version " + doc.version);
  if (!isRecord(doc.javascript)) throw Error("ATLAS state: missing versioned javascript persistence section.");
  if (!Array.isArray(doc.attempts)) throw Error("ATLAS state: attempts must be a list.");
  if (!Array.isArray(doc.helpEvents)) throw Error("ATLAS state: helpEvents must be a list.");
  if (!isRecord(doc.drafts)) throw Error("ATLAS state: drafts must be an object.");
  if (doc.attempts.length > ATLAS_LIMITS.attempts) throw Error("ATLAS state: too many attempts.");
  if (doc.helpEvents.length > ATLAS_LIMITS.helpEvents) throw Error("ATLAS state: too many help events.");

  const helpById = new Map();
  for (const h of doc.helpEvents) {
    if (!isRecord(h)) throw Error("ATLAS state: help event must be an object.");
    if (typeof h.id !== "string" || !h.id.trim()) throw Error("ATLAS state: help event id missing.");
    if (helpById.has(h.id)) throw Error("ATLAS state: duplicate help event id " + h.id);
    if (typeof h.activityId !== "string" || !h.activityId.trim()) throw Error("ATLAS state: help event activityId missing.");
    if (!Number.isInteger(h.version) || h.version < 1) throw Error("ATLAS state: help event version invalid.");
    if (!allowUnknownReferences && !knownActivityVersion(h.activityId, h.version)) throw Error(`ATLAS state: help event references unknown activity/version: ${h.activityId}@${h.version}.`);
    if (h.type !== "hint") throw Error("ATLAS state: help event type invalid.");
    if (!Number.isInteger(h.index) || h.index < 1 || h.index > ATLAS_LIMITS.hintsPerActivity) throw Error("ATLAS state: help event index invalid.");
    if (!isValidAtlasDate(h.at)) throw Error("ATLAS state: help event date invalid.");
    helpById.set(h.id, h);
  }

  const attemptIds = new Set();
  for (const a of doc.attempts) {
    if (!isRecord(a)) throw Error("ATLAS state: attempt must be an object.");
    if (typeof a.id !== "string" || !a.id.trim()) throw Error("ATLAS state: attempt id missing.");
    if (attemptIds.has(a.id)) throw Error("ATLAS state: duplicate attempt id " + a.id);
    attemptIds.add(a.id);
    if (typeof a.activityId !== "string" || !a.activityId.trim()) throw Error("ATLAS state: attempt activityId missing.");
    if (!Number.isInteger(a.version) || a.version < 1) throw Error("ATLAS state: attempt version invalid.");
    if (a.evaluationRef !== evaluationRef(a.activityId, a.version)) throw Error("ATLAS state: attempt evaluationRef does not match activity and version.");
    if (!isValidAtlasDate(a.at)) throw Error("ATLAS state: attempt date invalid.");
    if (typeof a.passed !== "boolean") throw Error("ATLAS state: attempt passed must be boolean.");
    if (!Array.isArray(a.helpEventIds) || !a.helpEventIds.every((h) => typeof h === "string" && h)) throw Error("ATLAS state: attempt helpEventIds invalid.");
    if (new Set(a.helpEventIds).size !== a.helpEventIds.length) throw Error("ATLAS state: attempt helpEventIds contains a duplicate id.");
    if (!["independent", "with-help", "not-yet"].includes(a.outcome)) throw Error("ATLAS state: attempt outcome invalid.");
    validateAttemptChecks(a.activityId, a.version, a.checks, a.passed, { allowUnknownReferences });
    if (a.outcome !== classifyAttempt(a)) throw Error("ATLAS state: attempt outcome contradicts its passed/help facts.");
    const attemptTime = Date.parse(a.at);
    for (const helpId of a.helpEventIds) {
      const h = helpById.get(helpId);
      if (!h) throw Error(`ATLAS state: attempt ${a.id} references a missing help event ${helpId}.`);
      if (h.activityId !== a.activityId || h.version !== a.version) throw Error(`ATLAS state: help event ${helpId} belongs to another activity/version than attempt ${a.id}.`);
      if (Date.parse(h.at) > attemptTime) throw Error(`ATLAS state: help event ${helpId} is dated after attempt ${a.id}.`);
    }
  }

  const draftIds = Object.keys(doc.drafts);
  if (draftIds.length > ATLAS_LIMITS.drafts) throw Error("ATLAS state: too many drafts.");
  for (const id of draftIds) {
    const d = doc.drafts[id];
    if (!isRecord(d)) throw Error("ATLAS state: draft must be an object.");
    if (typeof d.html !== "string" || typeof d.css !== "string") throw Error("ATLAS state: draft html/css must be strings.");
    if (d.html.length > ATLAS_LIMITS.htmlChars || d.css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS state: draft exceeds size limits.");
    if (!isValidAtlasDate(d.updatedAt)) throw Error("ATLAS state: draft date invalid.");
  }

  for (const id of attemptIds) if (helpById.has(id)) throw Error("ATLAS state: duplicate record id " + id);
  // Optional for old proposed exports: revision histories are append-only
  // snapshots per work item (drafts hold the current working copy).
  const revisions = doc.revisions ?? {};
  if (!isRecord(revisions)) throw Error("ATLAS state: revisions must be an object.");
  const revisionWorkIds = Object.keys(revisions);
  if (revisionWorkIds.length > ATLAS_LIMITS.drafts) throw Error("ATLAS state: too many revision histories.");
  const revisionIds = new Set();
  for (const workId of revisionWorkIds) {
    if (!/^atlas\.[a-z0-9-]+$/.test(workId)) throw Error("ATLAS state: invalid revision work id " + workId);
    const list = revisions[workId];
    if (!Array.isArray(list) || list.length === 0) throw Error("ATLAS state: revision list invalid for " + workId);
    if (list.length > ATLAS_LIMITS.revisionsPerWork) throw Error("ATLAS state: too many revisions for " + workId);
    let previousTime = -Infinity;
    for (const revision of list) {
      if (!isRecord(revision)) throw Error("ATLAS state: revision must be an object.");
      if (typeof revision.id !== "string" || !revision.id.trim()) throw Error("ATLAS state: revision id missing.");
      if (revisionIds.has(revision.id) || attemptIds.has(revision.id) || helpById.has(revision.id)) throw Error("ATLAS state: duplicate record id " + revision.id);
      revisionIds.add(revision.id);
      if (!ATLAS_REVISION_KINDS.includes(revision.kind)) throw Error("ATLAS state: revision kind invalid.");
      if (!isValidAtlasDate(revision.at)) throw Error("ATLAS state: revision date invalid.");
      const time = Date.parse(revision.at);
      if (time < previousTime) throw Error("ATLAS state: revisions out of chronological order for " + workId);
      previousTime = time;
      if (typeof revision.html !== "string" || typeof revision.css !== "string") throw Error("ATLAS state: revision html/css must be strings.");
      if (revision.html.length > ATLAS_LIMITS.htmlChars || revision.css.length > ATLAS_LIMITS.cssChars) throw Error("ATLAS state: revision exceeds size limits.");
    }
  }
  validateAtlasJsData(doc.javascript);
  const htmlRecordIds = new Set([...attemptIds, ...helpById.keys(), ...revisionIds]);
  // Optional Module 4 section: absent until its first save.
  if (doc.forms !== undefined) {
    validateFormsData(doc.forms);
    const others = new Set([...htmlRecordIds, ...atlasJsRecordIds(doc.javascript)]);
    for (const id of formsRecordIds(doc.forms)) if (others.has(id)) throw Error("ATLAS state: duplicate record id " + id);
  }
  for (const jsId of atlasJsRecordIds(doc.javascript)) {
    if (htmlRecordIds.has(jsId)) throw Error("ATLAS state: duplicate record id " + jsId);
  }
  const stateBytes = utf8ByteLength(JSON.stringify(doc));
  if (stateBytes > ATLAS_LIMITS.stateBytes) {
    throw Error("ATLAS state: document is " + stateBytes.toLocaleString("en-GB") + " UTF-8 bytes, above the " + ATLAS_LIMITS.stateBytes.toLocaleString("en-GB") + "-byte storage limit.");
  }
  return true;
}

export function cloneAtlasState(state) {
  if (typeof structuredClone === "function") return structuredClone(state);
  return JSON.parse(JSON.stringify(state));
}

// Structural validation shared by storage read/write/import/export: unknown
// historical activity versions and their check ids are kept as facts (never
// credited by creditedSkills), while schema versions, dates, references,
// bool checks, limits and corrupted documents remain strictly rejected.
export function validateAtlasStateStructure(doc) {
  return validateAtlasState(doc, { allowUnknownReferences: true });
}

export function exportAtlasBackup(state, exportedAt = new Date().toISOString(), { allowUnknownReferences = true } = {}) {
  const normalized = migrateAtlasStateDocument(cloneAtlasState(state));
  validateAtlasState(normalized, { allowUnknownReferences });
  if (!isValidAtlasDate(exportedAt)) throw Error("ATLAS backup: exportedAt must be a real ISO 8601 date-time string.");
  const backup = { format: ATLAS_BACKUP_FORMAT, version: ATLAS_BACKUP_VERSION, exportedAt, data: normalized };
  const bytes = utf8ByteLength(serializeAtlasBackup(backup));
  if (bytes > ATLAS_LIMITS.backupBytes) {
    throw Error("ATLAS backup: export is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes after JSON indentation, above the " + ATLAS_LIMITS.backupBytes.toLocaleString("en-GB") + "-byte limit. No backup file was produced.");
  }
  return backup;
}

export function parseAtlasBackup(doc) {
  if (!isRecord(doc)) throw Error("ATLAS backup: expected an object.");
  if (doc.format !== ATLAS_BACKUP_FORMAT) throw Error("ATLAS backup: format must be " + ATLAS_BACKUP_FORMAT);
  if (![ATLAS_BACKUP_VERSION_V1, ATLAS_BACKUP_VERSION].includes(doc.version)) throw Error("ATLAS backup: unsupported version " + doc.version);
  if (!isValidAtlasDate(doc.exportedAt)) throw Error("ATLAS backup: exportedAt invalid.");
  const bytes = utf8ByteLength(serializeAtlasBackup(doc));
  if (bytes > ATLAS_LIMITS.backupBytes) {
    throw Error("ATLAS backup: file is " + bytes.toLocaleString("en-GB") + " UTF-8 bytes after JSON indentation, above the " + ATLAS_LIMITS.backupBytes.toLocaleString("en-GB") + "-byte limit.");
  }
  if (!isRecord(doc.data)) throw Error("ATLAS backup: data must be an ATLAS state object.");
  let data;
  if (doc.version === ATLAS_BACKUP_VERSION_V1) {
    // A raw historical v1 file contains a v1 ATLAS state and is migrated in
    // memory. A v2 state inside a v1 envelope is the normalized output of this
    // same parser, kept parseable so preview/merge compose without a reparse
    // failure. A future state version is still refused as newer. A nested
    // historical `javascript` v1 section is upgraded in memory.
    if (doc.data.version > ATLAS_STATE_VERSION) throw Object.assign(Error("ATLAS state: unsupported version " + doc.data.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
    if (doc.data.version === ATLAS_STATE_VERSION || doc.data.version === ATLAS_STATE_VERSION_V1) data = migrateAtlasStateDocument(cloneAtlasState(doc.data));
    else throw Error("ATLAS backup: version 1 backup must contain a version 1 ATLAS state.");
  } else {
    if (doc.data.version > ATLAS_STATE_VERSION) throw Object.assign(Error("ATLAS state: unsupported version " + doc.data.version + " (written by a newer version; left untouched)"), { name: "AtlasNewerVersionError" });
    if (doc.data.version !== ATLAS_STATE_VERSION) throw Error("ATLAS backup: version 2 backup must contain a version 2 ATLAS state.");
    data = migrateAtlasStateDocument(cloneAtlasState(doc.data));
  }
  // Preserve unknown historical activity references structurally, but never
  // credit them (see creditedSkills) — they remain visible facts without skills.
  validateAtlasStateStructure(data);
  const normalized = cloneAtlasState(doc);
  normalized.data = data;
  return normalized;
}

const canonical = (x) => JSON.stringify(x);

// Present in a report only when the backup holds Module 4 work. Its conflicts
// are already part of the preview's list when the merge reports them again.
function addFormsReport(report, forms) {
  if (!report.forms) report.conflicts.push(...forms.conflicts);
  report.forms = forms;
  report.dropped += forms.dropped;
  for (const key of ["added", "duplicates", "conflicts"]) report.totals[key] += forms.totals[key];
}

export function previewAtlasMerge(current, backupDoc, { alreadyParsed = false } = {}) {
  current = migrateAtlasStateDocument(cloneAtlasState(current));
  validateAtlasStateStructure(current);
  let backup;
  if (alreadyParsed) {
    if (!isRecord(backupDoc) || !isRecord(backupDoc.data)) throw Error("ATLAS backup: expected an object.");
    validateAtlasStateStructure(backupDoc.data);
    backup = backupDoc;
  } else {
    backup = parseAtlasBackup(backupDoc);
  }
  const conflicts = [];
  const currentRevisions = current.revisions ?? {};
  const usedRevisionIds = new Set([
    ...current.attempts.map((item) => item.id),
    ...current.helpEvents.map((item) => item.id),
    ...Object.values(currentRevisions).flat().map((item) => item.id),
    ...atlasJsRecordIds(current.javascript),
    ...formsRecordIds(current.forms),
  ]);
  const report = {
    attempts: { added: 0, duplicates: 0, conflicts: 0 },
    helpEvents: { added: 0, duplicates: 0, conflicts: 0 },
    drafts: { added: 0, duplicates: 0, conflicts: 0 },
    revisions: { added: 0, duplicates: 0, conflicts: 0 },
    javascript: null,
    dropped: 0,
    conflicts,
    totals: { added: 0, duplicates: 0, conflicts: 0 },
  };
  for (const kind of ["attempts", "helpEvents"]) {
    const currentById = new Map(current[kind].map((item) => [item.id, item]));
    for (const item of backup.data[kind]) {
      const existing = currentById.get(item.id);
      if (!existing) {
        if (usedRevisionIds.has(item.id)) {
          report[kind].conflicts++;
          conflicts.push({ kind: "id used elsewhere", target: kind, id: item.id });
        } else {
          report[kind].added++;
          usedRevisionIds.add(item.id);
        }
      } else if (canonical(existing) === canonical(item)) report[kind].duplicates++;
      else {
        report[kind].conflicts++;
        conflicts.push({ kind, id: item.id });
      }
    }
  }
  for (const [id, draft] of Object.entries(backup.data.drafts)) {
    const existing = current.drafts[id];
    if (!existing) report.drafts.added++;
    else if (canonical(existing) === canonical(draft)) report.drafts.duplicates++;
    else {
      report.drafts.conflicts++;
      conflicts.push({ kind: "draft", id });
    }
  }
  for (const [workId, list] of Object.entries(backup.data.revisions ?? {})) {
    const mine = currentRevisions[workId] ?? [];
    const byId = new Map(mine.map((item) => [item.id, item]));
    let addedHere = 0;
    for (const revision of list) {
      const existing = byId.get(revision.id);
      if (!existing) {
        if (usedRevisionIds.has(revision.id)) {
          report.revisions.conflicts++;
          conflicts.push({ kind: "revision id used elsewhere", workId, id: revision.id });
        } else {
          report.revisions.added++;
          addedHere++;
          usedRevisionIds.add(revision.id);
        }
      } else if (canonical(existing) === canonical(revision)) report.revisions.duplicates++;
      else {
        report.revisions.conflicts++;
        conflicts.push({ kind: "revision", workId, id: revision.id });
      }
    }
    const projected = mine.length + addedHere;
    if (projected > ATLAS_LIMITS.revisionsPerWork) report.dropped += projected - ATLAS_LIMITS.revisionsPerWork;
  }
  const jsPreview = previewAtlasJsMerge(current.javascript, backup.data.javascript, usedRevisionIds);
  report.javascript = jsPreview.report;
  conflicts.push(...jsPreview.report.conflicts);
  report.dropped += jsPreview.report.dropped;
  report.totals.added = report.attempts.added + report.helpEvents.added + report.drafts.added + report.revisions.added + jsPreview.report.totals.added;
  report.totals.duplicates = report.attempts.duplicates + report.helpEvents.duplicates + report.drafts.duplicates + report.revisions.duplicates + jsPreview.report.totals.duplicates;
  report.totals.conflicts = report.attempts.conflicts + report.helpEvents.conflicts + report.drafts.conflicts + report.revisions.conflicts + jsPreview.report.totals.conflicts;
  if (backup.data.forms) addFormsReport(report, mergeFormsData(current.forms, backup.data.forms, usedRevisionIds).report);
  return report;
}

export function mergeAtlasBackup(current, backupDoc) {
  current = migrateAtlasStateDocument(cloneAtlasState(current));
  validateAtlasStateStructure(current);
  const backup = parseAtlasBackup(backupDoc);
  const report = previewAtlasMerge(current, backupDoc);
  report.dropped = 0;
  const next = cloneAtlasState(current);
  next.revisions ??= {};
  const allUsedIds = new Set([
    ...next.attempts.map((item) => item.id),
    ...next.helpEvents.map((item) => item.id),
    ...Object.values(next.revisions).flat().map((item) => item.id),
    ...atlasJsRecordIds(next.javascript),
    ...formsRecordIds(next.forms),
  ]);
  for (const kind of ["attempts", "helpEvents"]) {
    const existing = new Set(next[kind].map((item) => item.id));
    for (const item of backup.data[kind]) {
      if (!existing.has(item.id) && !allUsedIds.has(item.id)) {
        next[kind].push(cloneAtlasState(item));
        existing.add(item.id);
        allUsedIds.add(item.id);
      }
    }
  }
  for (const [id, draft] of Object.entries(backup.data.drafts)) {
    if (!Object.hasOwn(next.drafts, id)) next.drafts[id] = cloneAtlasState(draft);
  }
  for (const [workId, list] of Object.entries(backup.data.revisions ?? {})) {
    const mine = (next.revisions[workId] ??= []);
    const existing = new Set(mine.map((item) => item.id));
    for (const revision of list) {
      if (existing.has(revision.id) || allUsedIds.has(revision.id)) continue;
      mine.push(cloneAtlasState(revision));
      existing.add(revision.id);
      allUsedIds.add(revision.id);
    }
    mine.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
    if (mine.length > ATLAS_LIMITS.revisionsPerWork) {
      report.dropped += mine.length - ATLAS_LIMITS.revisionsPerWork;
      mine.splice(0, mine.length - ATLAS_LIMITS.revisionsPerWork);
    }
    if (!mine.length) delete next.revisions[workId];
  }
  const jsMerged = mergeAtlasJsData(current.javascript, backup.data.javascript, allUsedIds);
  next.javascript = jsMerged.data;
  report.javascript = jsMerged.report;
  report.dropped += jsMerged.report.dropped;
  report.totals.added = report.attempts.added + report.helpEvents.added + report.drafts.added + report.revisions.added + jsMerged.report.totals.added;
  report.totals.duplicates = report.attempts.duplicates + report.helpEvents.duplicates + report.drafts.duplicates + report.revisions.duplicates + jsMerged.report.totals.duplicates;
  report.totals.conflicts = report.attempts.conflicts + report.helpEvents.conflicts + report.drafts.conflicts + report.revisions.conflicts + jsMerged.report.totals.conflicts;
  if (backup.data.forms) {
    const formsMerged = mergeFormsData(current.forms, backup.data.forms, allUsedIds);
    next.forms = formsMerged.data;
    addFormsReport(report, formsMerged.report);
  }
  // Two devices with a long history: the older results go here too, otherwise
  // the whole import would be refused.
  const records = () => next.attempts.length + Object.values(next.revisions).flat().length + atlasJsRecordIds(next.javascript).length + formsRecordIds(next.forms).length;
  const before = records();
  if (makeRoom(next)) report.dropped += before - records();
  validateAtlasStateStructure(next);
  return { state: next, report };
}

// What the import page announces before anything is written. Only the merge
// itself knows how many older results have to go to make room, so it is done
// here on a copy. If it is refused, the import will say why.
export function previewAtlasImportOutcome(current, backupDoc, options) {
  const report = previewAtlasMerge(current, backupDoc, options);
  try {
    report.dropped = mergeAtlasBackup(current, backupDoc).report.dropped;
  } catch {}
  return report;
}

// Per-skill credit projection for one known HTML/CSS attempt. Every global
// integrity gate must pass, then a skill is credited only when every frozen
// check mapped to it passes. A partially successful project therefore credits
// the skills actually demonstrated, never all skills automatically. Help is
// activity-wide: any hint opened before the attempt makes its credited skills
// "with-help".
function attemptSkillCredits(attempt, ref) {
  if (!ref) return {};
  const byId = new Map(attempt.checks.map((c) => [c.id, c.ok === true]));
  if (!ATLAS_CREDIT_GATE_CHECKS.every((id) => byId.get(id) === true)) return {};
  const level = attempt.helpEventIds.length ? "with-help" : "independent";
  const credits = {};
  for (const skill of ref.skills) {
    const required = ref.skillChecks?.[skill];
    if (!Array.isArray(required) || !required.length) continue;
    if (required.every((id) => byId.get(id) === true)) credits[skill] = level;
  }
  return credits;
}

const ATLAS_JS_CREDIT_GATES = Object.freeze(["sync-subset", "observations-valid"]);

function jsAttemptReference(attempt) {
  const item = getAtlasJsCurriculumItem(attempt.activityId);
  return item ? getAtlasJsCurriculumReferential(item, attempt.version) : null;
}

function domAttemptReference(attempt) {
  const item = getAtlasJsDomItem(attempt.activityId);
  return item ? getAtlasJsDomReferential(item, attempt.version) : null;
}

// Only a durable-credit frozen JS referential (Module 2 @3, Module 3 @4/@5)
// can credit skills. Both integrity gates, every mapped check, a valid
// referenced check revision and a coherent assistance history are enforced by
// js-storage validation; this projection re-checks the credit gates, stored
// demonstrated skill status and the documented JSDOM-PASS-001 historical @4
// eligibility rule. @1/@2/@3 experimental history and unknown references never
// credit.
function jsAttemptSkillCreditAudit(attempt, ref) {
  const empty = { credits: {}, ineligible: {} };
  if (!ref || ref.durableCredit !== true) return empty;
  if (attempt.status === "not-evaluated" || attempt.outcome === "not-evaluated") return empty;
  if (!ATLAS_JS_CREDIT_GATES.every((id) => attempt.gates?.[id] === "passed")) return empty;
  const checkStatus = new Map((attempt.checks ?? []).filter((c) => c.kind === "check").map((c) => [c.id, c.status]));
  const storedSkills = new Map((attempt.skills ?? []).map((s) => [s.id, s.status]));
  const level = attempt.assistance === "with-help" ? "with-help" : "independent";
  const credits = {};
  const ineligible = {};
  for (const skill of ref.skills) {
    const required = ref.skillChecks?.[skill];
    if (!Array.isArray(required) || !required.length) continue;
    if (storedSkills.get(skill) !== "demonstrated") continue;
    if (!required.every((id) => checkStatus.get(id) === "passed")) continue;
    const eligibility = getAtlasJsDomHistoricalCreditEligibility(attempt, ref, skill);
    if (!eligibility.eligible) {
      ineligible[skill] = eligibility.reason;
      continue;
    }
    credits[skill] = level;
  }
  return { credits, ineligible };
}

function jsAttemptSkillCredits(attempt, ref) {
  return jsAttemptSkillCreditAudit(attempt, ref).credits;
}

// Which checks of a JavaScript section (Module 2 or 3) a shorter history may
// lose: older than the `keep` latest of their exercise, and neither the first
// nor the last evidence of a skill or a pass. Checks of an older edition are
// always kept: they can no longer be made again.
export function supersededJsAttempts(container, keep) {
  const byWork = new Map();
  for (const attempt of container?.attempts ?? []) byWork.set(attempt.activityId, [...(byWork.get(attempt.activityId) ?? []), attempt]);
  const drop = new Set();
  for (const list of byWork.values()) {
    const sorted = [...list].sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
    const stay = new Set(sorted.slice(-keep));
    const facts = new Map();
    for (const attempt of sorted) {
      const ref = jsAttemptReference(attempt) ?? domAttemptReference(attempt);
      if (ref?.durableCredit !== true) stay.add(attempt);
      const proves = Object.entries(jsAttemptSkillCredits(attempt, ref)).map((e) => e.join(":"));
      if (attempt.status === "passed") proves.push(`passed:${attempt.outcome}`);
      for (const fact of proves) facts.set(fact, [facts.get(fact)?.[0] ?? attempt, attempt]);
    }
    for (const [first, last] of facts.values()) stay.add(first).add(last);
    for (const attempt of sorted) if (!stay.has(attempt)) drop.add(attempt);
  }
  return drop;
}

// Old versions and superseded results go before saving or exporting becomes
// impossible. Drafts, help and every result that carries evidence stay.
export function makeRoom(state) {
  const size = () => utf8ByteLength(JSON.stringify(state));
  if (size() <= ATLAS_LIMITS.largeStateBytes) return false;
  for (const keep of [ATLAS_LIMITS.historyWhenLarge, ...ATLAS_LIMITS.historyWhenVeryLarge]) {
    for (const list of Object.values(state.revisions ?? {})) list.splice(0, Math.max(0, list.length - keep));
    for (const container of [state.javascript, state.javascript?.module3]) {
      if (!container) continue;
      const drop = supersededJsAttempts(container, keep);
      if (drop.size) container.attempts = container.attempts.filter((a) => !drop.has(a));
      for (const activityId of Object.keys(container.revisions ?? {})) pruneAtlasJsHistory(container, activityId, keep);
    }
    if (state.forms) thinFormsHistory(state.forms, keep);
    if (size() <= ATLAS_LIMITS.veryLargeStateBytes) break;
  }
  return true;
}

function jsOutcomeLabel(attempt, ref) {
  if (!ref) return "Historical reference not recognised — not credited";
  if (ref.durableCredit !== true) return "Experimental history — not credited";
  if (attempt.outcome === "independent") return ATLAS_EVIDENCE_POLICY.independent;
  if (attempt.outcome === "with-help") return ATLAS_EVIDENCE_POLICY.withHelp;
  if (attempt.outcome === "not-evaluated") return "Not evaluated";
  return ATLAS_EVIDENCE_POLICY.incomplete;
}

function creditEntry(credited, skill, level) {
  const entry = (credited[skill] ??= { independent: false, withHelp: false, attempts: 0 });
  entry.attempts++;
  if (level === "independent") entry.independent = true;
  else entry.withHelp = true;
}

// Evidence projection: only structurally valid attempts with a known frozen
// referential that authorizes durable credit can credit skills. HTML/CSS uses
// the @1 referentials above; JavaScript uses Module 2 @3 and Module 3 @4/@5
// durable referentials, applying the documented JSDOM-PASS-001 eligibility
// filter to affected historical @4 project evidence, and ignores experimental
// @1/@2/@3 history and unknown references. This is persisted local practice
// evidence, not certification; retention is not assessed.
export function creditedSkills(state) {
  validateAtlasStateStructure(state);
  const credited = {};
  for (const attempt of state.attempts) {
    const ref = getReferential(attempt.activityId, attempt.version);
    if (!ref) continue; // unknown historical reference: never credit skills
    const credits = attemptSkillCredits(attempt, ref);
    for (const skill of Object.keys(credits)) creditEntry(credited, skill, credits[skill]);
  }
  for (const attempt of state.javascript?.attempts ?? []) {
    const ref = jsAttemptReference(attempt);
    const credits = jsAttemptSkillCredits(attempt, ref);
    for (const skill of Object.keys(credits)) creditEntry(credited, skill, credits[skill]);
  }
  for (const attempt of state.javascript?.module3?.attempts ?? []) {
    const ref = domAttemptReference(attempt);
    const credits = jsAttemptSkillCredits(attempt, ref);
    for (const skill of Object.keys(credits)) creditEntry(credited, skill, credits[skill]);
  }
  return credited;
}

// Skill-passport projection built from the same frozen referentials and facts.
// It distinguishes: no practice ("none"), attempted but not yet demonstrated
// ("not-yet"), solved only with guidance ("with-help") and solved on your own
// ("independent"). A project's partial attempt is evaluated skill by skill via
// its mapped checks. Unknown historical references are listed as unresolved
// and never increase any skill count. Experimental JavaScript @1/@2 attempts
// remain visible as uncredited history. Retention is deliberately not assessed.
export function atlasEvidence(state) {
  validateAtlasStateStructure(state);
  const skills = {};
  for (const skill of Object.keys(ATLAS_SKILLS)) {
    skills[skill] = {
      skill,
      status: "none",
      label: ATLAS_SKILL_STATUS_LABELS.none,
      independent: 0,
      withHelp: 0,
      notYet: 0,
      attempts: 0,
      workItems: [],
      firstEvidenceAt: null,
      lastEvidenceAt: null,
      lastAttemptAt: null,
      retention: {
        assessed: false,
        label: ATLAS_EVIDENCE_POLICY.retentionLabel,
        reason: ATLAS_EVIDENCE_POLICY.retentionRule,
      },
    };
  }
  for (const ref of Object.values(ATLAS_EVALUATION_REFERENTIALS)) {
    for (const skill of ref.skills) if (skills[skill] && !skills[skill].workItems.includes(ref.activityId)) skills[skill].workItems.push(ref.activityId);
  }
  for (const item of ATLAS_JS_MODULE2_WORK_ITEMS) {
    const ref = getAtlasJsCurriculumReferential(item);
    if (!ref || ref.durableCredit !== true) continue;
    for (const skill of ref.skills) {
      if (skills[skill] && !skills[skill].workItems.includes(item.id)) skills[skill].workItems.push(item.id);
    }
  }
  for (const item of ATLAS_JS_DOM_WORK_ITEMS) {
    const ref = getAtlasJsDomReferential(item);
    if (!ref || ref.durableCredit !== true) continue;
    for (const skill of ref.skills) {
      if (skills[skill] && !skills[skill].workItems.includes(item.id)) skills[skill].workItems.push(item.id);
    }
  }
  const orderedHtml = state.attempts
    .map((attempt, index) => ({ attempt, index, time: Date.parse(attempt.at) }))
    .sort((a, b) => (a.time === b.time ? a.index - b.index : a.time - b.time));
  const combined = [];
  const unresolved = [];
  const experimental = [];
  let sequence = 0;
  const recordSkillResult = (entry, at, time, credit) => {
    if (entry.lastAttemptAt === null || time > Date.parse(entry.lastAttemptAt)) entry.lastAttemptAt = at;
    if (!credit) {
      entry.notYet++;
      return;
    }
    if (credit === "independent") entry.independent++;
    else entry.withHelp++;
    if (entry.firstEvidenceAt === null || time < Date.parse(entry.firstEvidenceAt)) entry.firstEvidenceAt = at;
    if (entry.lastEvidenceAt === null || time > Date.parse(entry.lastEvidenceAt)) entry.lastEvidenceAt = at;
  };
  for (const { attempt, time, index } of orderedHtml) {
    const ref = getReferential(attempt.activityId, attempt.version);
    const known = Boolean(ref);
    const passedChecks = attempt.checks.filter((c) => c.ok === true).length;
    const credits = known ? attemptSkillCredits(attempt, ref) : {};
    if (known) {
      for (const skill of ref.skills) {
        const entry = skills[skill];
        if (!entry) continue;
        entry.attempts++;
        recordSkillResult(entry, attempt.at, time, credits[skill]);
      }
    }
    const row = {
      id: attempt.id,
      activityId: attempt.activityId,
      version: attempt.version,
      evaluationRef: attempt.evaluationRef,
      at: attempt.at,
      known,
      storedPassed: attempt.passed,
      outcome: known ? attempt.outcome : "unresolved",
      outcomeLabel: known ? outcomeLabel(attempt.outcome) : "Historical reference not recognised — not credited",
      passedChecks,
      totalChecks: attempt.checks.length,
      helpCount: attempt.helpEventIds.length,
      credits: { ...credits },
      creditedSkills: Object.keys(credits),
      unresolvedReason: known ? null : "unknown-reference",
      evidenceId: known ? evidenceId(attempt.activityId, attempt.version, attempt.id) : null,
    };
    combined.push({ row, time, seq: sequence++ });
    if (!known) {
      unresolved.push({
        id: attempt.id,
        activityId: attempt.activityId,
        version: attempt.version,
        evaluationRef: attempt.evaluationRef,
        at: attempt.at,
        storedPassed: attempt.passed,
        reason: "unknown-reference",
        source: "html-css",
      });
    }
    if (index < 0) throw Error("unreachable");
  }
  const jsAttempts = Array.isArray(state.javascript?.attempts) ? state.javascript.attempts : [];
  const pushExperimentalJsAttempt = (attempt, item, ref, sourceModule) => {
    const known = Boolean(ref);
    const durable = ref?.durableCredit === true;
    const experimentalRef = known && !durable;
    const audit = durable ? jsAttemptSkillCreditAudit(attempt, ref) : { credits: {}, ineligible: {} };
    const credits = audit.credits;
    const historicalIneligibleSkills = Object.keys(audit.ineligible);
    const time = Date.parse(attempt.at);
    if (durable) {
      for (const skill of ref.skills) {
        const entry = skills[skill];
        if (!entry) continue;
        entry.attempts++;
        recordSkillResult(entry, attempt.at, time, credits[skill]);
      }
    }
    const row = {
      id: attempt.id,
      activityId: attempt.activityId,
      version: attempt.version,
      evaluationRef: attempt.evaluationRef,
      at: attempt.at,
      known,
      durable,
      experimental: experimentalRef,
      source: "javascript",
      ...(sourceModule === "module3" ? { module: "module3" } : {}),
      title: item?.title ?? attempt.activityId,
      kind: item?.kind ?? "activity",
      storedPassed: attempt.status === "passed",
      outcome: known ? attempt.outcome : "unresolved",
      outcomeLabel: jsOutcomeLabel(attempt, ref),
      passedChecks: attempt.passedCount,
      totalChecks: attempt.total,
      helpCount: Number.isInteger(attempt.hintsUsed) ? attempt.hintsUsed : 0,
      hintsUsed: Number.isInteger(attempt.hintsUsed) ? attempt.hintsUsed : 0,
      solutionConsultations: Number.isInteger(attempt.solutionConsultations) ? attempt.solutionConsultations : 0,
      assistance: attempt.assistance ?? null,
      gates: attempt.gates ? { ...attempt.gates } : null,
      credits: { ...credits },
      creditedSkills: Object.keys(credits),
      ...(durable ? {
        historicalIneligibleSkills,
        historicalIneligibleReasons: { ...audit.ineligible },
        needsReevaluation: [...historicalIneligibleSkills],
      } : {}),
      unresolvedReason: known ? null : "unknown-reference",
      evidenceId: durable ? evidenceId(attempt.activityId, attempt.version, attempt.id) : null,
    };
    combined.push({ row, time, seq: sequence++ });
    if (experimentalRef) experimental.push(row);
    if (!known) {
      unresolved.push({
        id: attempt.id,
        activityId: attempt.activityId,
        version: attempt.version,
        evaluationRef: attempt.evaluationRef,
        at: attempt.at,
        storedPassed: attempt.status === "passed",
        reason: "unknown-reference",
        source: "javascript",
      });
    }
  };
  for (const attempt of jsAttempts) pushExperimentalJsAttempt(attempt, getAtlasJsCurriculumItem(attempt.activityId), jsAttemptReference(attempt), "module2");
  for (const attempt of state.javascript?.module3?.attempts ?? []) {
    const item = getAtlasJsDomItem(attempt.activityId);
    const ref = item ? getAtlasJsDomReferential(item, attempt.version) : null;
    pushExperimentalJsAttempt(attempt, item, ref, "module3");
  }
  combined.sort((a, b) => (a.time === b.time ? a.seq - b.seq : a.time - b.time));
  const attempts = combined.map((entry) => entry.row);
  for (const entry of Object.values(skills)) {
    entry.status = entry.attempts === 0 ? "none" : entry.independent > 0 ? "independent" : entry.withHelp > 0 ? "with-help" : "not-yet";
    entry.label = ATLAS_SKILL_STATUS_LABELS[entry.status];
  }
  return {
    policyId: ATLAS_EVIDENCE_POLICY.id,
    policyVersion: ATLAS_EVIDENCE_POLICY.version,
    skills,
    attempts,
    unresolved,
    experimental,
    retention: {
      assessed: false,
      label: ATLAS_EVIDENCE_POLICY.retentionLabel,
      reason: ATLAS_EVIDENCE_POLICY.retentionRule,
    },
    totals: {
      attempts: attempts.length,
      unresolved: unresolved.length,
      experimental: experimental.length,
      skillsPractised: Object.values(skills).filter((entry) => entry.attempts > 0).length,
      skillsCredited: Object.values(skills).filter((entry) => entry.independent + entry.withHelp > 0).length,
    },
  };
}
