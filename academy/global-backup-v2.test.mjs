// ACADEMY GLOBAL BACKUP V2 — synthetic unit coverage for the additive global
// format (Finance + Python + ATLAS + preferences), the v1 compatibility path,
// the four-section recovery journal and UTF-8/byte limits. No real learner data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exportBundle } from "./backup.mjs";
import { load, key as FIN_KEY, prefKeys } from "./progress.mjs";
import { openPythonStore, exportBackup } from "./python/store.mjs";
import {
  createAtlasState,
  createAtlasAttempt,
  createAtlasHelpEvent,
  exportAtlasBackup,
  parseAtlasBackup,
  previewAtlasMerge,
  mergeAtlasBackup,
  getReferential,
  creditedSkills,
  atlasEvidence,
} from "./atlas/contract.mjs";
import {
  validateAtlasJsData,
  createStoredAtlasJsAssistanceEvent,
  createAtlasJsAttemptFromSummary,
  applyAtlasJsCheck,
  appendAtlasJsAssistanceEvent,
} from "./atlas/js-storage.mjs";
import { getAtlasJsCurriculumItem, ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS } from "./atlas/js-curriculum-content.mjs";
import { getAtlasJsCurriculumPlan, evaluateAtlasJsCurriculumScenario, summarizeAtlasJsCurriculumEvaluation } from "./atlas/js-curriculum.mjs";
import {
  createAtlasJsData,
  applyAtlasJsDraft,
  setAtlasJsPreference,
} from "./atlas/js-storage.mjs";
import {
  getAtlasJsDomItem,
  getAtlasJsDomPlan,
  evaluateAtlasJsDomScenario,
  summarizeAtlasJsDomEvaluation,
} from "./atlas/js-dom-curriculum.mjs";
import {
  FORMAT,
  VERSION,
  VERSION_V2,
  V1_SECTIONS,
  V2_SECTIONS,
  IMPORT_JOURNAL_KEY,
  PREFERENCES,
  buildGlobalBackup,
  parseGlobalBackup,
  previewGlobalImport,
  previewPythonImport,
  previewAtlasImport,
  serializeGlobalBackup,
  readPreferences,
  readPreferenceRaw,
  validatePreferences,
  applyPreferences,
  readImportJournal,
  writeImportJournal,
  clearImportJournal,
  applyGlobalImport,
  mergeFinanceIntoState,
  sha256Text,
  journalMatchesBackup,
  abandonImportJournal,
} from "./global-backup.mjs";

const FINANCE_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/finance-state-v3.json", import.meta.url), "utf8"));
const PYTHON_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/python-workspace-v2.json", import.meta.url), "utf8"));
const QA7_NATIVE_BACKUP = JSON.parse(readFileSync(new URL("./tests/fixtures/atlas-js/qa7-native-backup-v2.json", import.meta.url), "utf8"));
const AT = "2026-12-19T10:00:00.000Z";
const T0 = "2026-12-19T09:00:00.000Z";
const T1 = "2026-12-19T09:30:00.000Z";
const T2 = "2026-12-19T09:45:00.000Z";
const utf8Bytes = (text) => new TextEncoder().encode(text).length;

function memory(initial = {}, { failSet = null, failRemove = false } = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      if (failSet?.(k, String(v))) throw Object.assign(Error("quota"), { name: "QuotaExceededError" });
      m.set(k, String(v));
    },
    removeItem(k) {
      if (failRemove) throw Error("remove refused");
      m.delete(k);
    },
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size;
    },
    map: m,
  };
}

function pythonMem(initialText) {
  const m = new Map();
  if (initialText !== undefined) m.set("skilltrail.python.v1", initialText);
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function nativeFinance() {
  const raw = { [FIN_KEY]: JSON.stringify(FINANCE_FIXTURE.state), [prefKeys[0]]: FINANCE_FIXTURE.preferences.theme };
  return exportBundle(raw, FINANCE_FIXTURE.state, AT);
}

function nativePython(data = PYTHON_FIXTURE.data) {
  const s = openPythonStore(pythonMem());
  s.replace(structuredClone(data));
  return exportBackup(s, AT);
}

function atlasState({ draft = "<h1>Harbor &amp; Pine — é 漢 😀</h1>" } = {}) {
  const state = createAtlasState();
  state.drafts["atlas.html-document"] = { html: draft, css: "body { color: #20282b; }", updatedAt: T1 };
  state.revisions["atlas.html-document"] = [
    { id: "atlas-rev-1", at: T0, kind: "import", html: draft, css: "body { color: #20282b; }" },
    { id: "atlas-rev-2", at: T1, kind: "check", html: draft, css: "body { color: #20282b; }" },
  ];
  state.helpEvents.push(createAtlasHelpEvent({ id: "atlas-help-1", activityId: "atlas.html-document", version: 1, index: 1, at: T0 }));
  const checks = getReferential("atlas.html-document", 1).checks.map((id) => ({ id, ok: true }));
  state.attempts.push(createAtlasAttempt({ id: "atlas-attempt-1", activityId: "atlas.html-document", version: 1, passed: true, checks, helpEventIds: ["atlas-help-1"], at: T1 }));
  return state;
}

function nativeAtlas(options) {
  return exportAtlasBackup(atlasState(options), AT);
}

function envelopeV2(overrides = {}) {
  return buildGlobalBackup({
    version: VERSION_V2,
    finance: nativeFinance(),
    python: nativePython(),
    atlas: nativeAtlas(),
    preferences: { theme: "dark", pythonEditor: "codemirror" },
    exportedAt: AT,
    ...overrides,
  });
}

function envelopeV1() {
  return buildGlobalBackup({
    finance: nativeFinance(),
    python: nativePython(),
    preferences: { theme: "dark", pythonEditor: "codemirror" },
    exportedAt: AT,
  });
}

const emptyFinanceState = () => load({}).state;
const emptyPythonData = () => ({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} });

test("GLOBALV2 envelope: version 2 adds ATLAS additively with inventory, counts, Unicode and round-trip", () => {
  const env = envelopeV2();
  assert.equal(env.format, FORMAT);
  assert.equal(env.version, 2);
  assert.equal(env.product.backupVersion, 2);
  assert.deepEqual(Object.keys(env.sections), ["finance", "python", "atlas", "preferences"]);
  assert.deepEqual([...V2_SECTIONS], ["finance", "python", "atlas", "preferences"]);
  assert.deepEqual([...V1_SECTIONS], ["finance", "python", "preferences"]);
  assert.equal(env.sections.atlas.format, "skilltrail.atlas.backup");
  assert.equal(env.sections.atlas.version, 2);
  assert.equal(env.sections.atlas.data.drafts["atlas.html-document"].html, "<h1>Harbor &amp; Pine — é 漢 😀</h1>");
  assert.deepEqual(env.sections.python.data, PYTHON_FIXTURE.data);
  const inv = Object.fromEntries(env.inventory.map((item) => [item.section, item]));
  assert.deepEqual(Object.keys(inv), ["finance", "python", "atlas", "preferences"]);
  assert.equal(inv.finance.counts.attempts, FINANCE_FIXTURE.state.attempts.length);
  assert.equal(inv.python.counts.projects, 1);
  assert.deepEqual(inv.atlas.counts, { attempts: 1, helpEvents: 1, drafts: 1, revisions: 2, javascript: { drafts: 0, revisions: 0, attempts: 0, assistanceEvents: 0, module3: { drafts: 0, revisions: 0, attempts: 0, assistanceEvents: 0 } } });
  assert.equal(inv.preferences.counts.keys, 2);
  const text = serializeGlobalBackup(env);
  assert.ok(text.includes("\n "), "canonical serialization is indented");
  assert.ok(utf8Bytes(text) > text.length, "Unicode content is measured in real UTF-8 bytes");
  const parsed = parseGlobalBackup(text);
  assert.equal(parsed.version, 2);
  assert.equal(parsed.finance.counts.attempts, FINANCE_FIXTURE.state.attempts.length);
  assert.equal(parsed.python.counts.projects, 1);
  assert.equal(parsed.atlas.counts.drafts, 1);
  assert.equal(parsed.atlas.data.drafts["atlas.html-document"].html, "<h1>Harbor &amp; Pine — é 漢 😀</h1>");
  assert.deepEqual(parsed.preferences, { theme: "dark", pythonEditor: "codemirror" });
  assert.equal(parsed.atlas.backup.format, "skilltrail.atlas.backup");
  assert.deepEqual(parseAtlasBackup(parsed.atlas.backup).data, env.sections.atlas.data);
});

test("GLOBALV2 parser: versions, sections, adapter availability and invalid files are refused", () => {
  const env = envelopeV2();
  const text = serializeGlobalBackup(env);
  assert.throws(() => parseGlobalBackup("nope"), /not valid JSON/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, format: "other" })), /not a Skilltrail global backup/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, version: 99 })), /Unsupported global backup version: 99/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ format: "skilltrail.atlas.backup", version: 1 })), /ATLAS-only backup/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, exportedAt: "not a date" })), /Invalid global backup date/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, product: null })), /product information/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, inventory: [{ section: "atlas", format: "x", version: 1 }, { section: "extra", format: "x", version: 1 }] })), /Invalid global backup inventory/);
  const noAtlas = structuredClone(env);
  delete noAtlas.sections.atlas;
  assert.throws(() => parseGlobalBackup(JSON.stringify(noAtlas)), /Missing backup section: atlas|Unsupported global backup version/);
  const extra = structuredClone(env);
  extra.sections.extra = {};
  assert.throws(() => parseGlobalBackup(JSON.stringify(extra)), /Unsupported backup section: extra/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, version: 2, sections: { finance: env.sections.finance, python: env.sections.python, preferences: env.sections.preferences } })), /Missing backup section: atlas|Unsupported global backup version/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, atlas: { ...env.sections.atlas, version: 9 } } })), /Unsupported ATLAS section version/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, atlas: { ...env.sections.atlas, format: "x" } } })), /Invalid ATLAS section/);
  const badAtlas = structuredClone(env);
  badAtlas.sections.atlas.data.attempts[0].checks[0].ok = "yes";
  assert.throws(() => parseGlobalBackup(JSON.stringify(badAtlas)), /Invalid ATLAS section/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, finance: { ...env.sections.finance, version: 99 } } })), /Unsupported Finance section version/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, python: { ...env.sections.python, version: 99 } } })), /Unsupported Python section version/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, preferences: { ...env.sections.preferences, data: { theme: "neon" } } } })), /Invalid value for preference/);
  assert.throws(() => parseGlobalBackup(serializeGlobalBackup(env), { maxBytes: 50 }), /Backup too large/);

  // ATLAS adapter availability is explicit: a v2 file containing ATLAS is
  // refused before any write path when the adapter is unavailable.
  assert.throws(
    () => parseGlobalBackup(text, { availableSections: ["finance", "python", "preferences"] }),
    /ATLAS adapter is not available in this normal mode/i,
  );
  assert.equal(parseGlobalBackup(text, { availableSections: ["finance", "python", "atlas", "preferences"] }).version, 2);
});

test("REVIEW01 JSP-PASS-001: global v2 accepts authentic QA7 @2 ATLAS backup and refuses mutated history before any write", () => {
  const env = buildGlobalBackup({
    version: 2,
    finance: nativeFinance(),
    python: nativePython(),
    atlas: QA7_NATIVE_BACKUP,
    preferences: { theme: "dark", pythonEditor: "codemirror" },
    exportedAt: AT,
  });
  const text = serializeGlobalBackup(env);
  assert.ok(text.includes("atlas:atlas.js-order-engine@2"));
  const parsed = parseGlobalBackup(text);
  assert.equal(parsed.atlas.sourceVersion, 2);
  const parsedJs = parsed.atlas.backup.data.javascript;
  const rawJs = QA7_NATIVE_BACKUP.data.javascript;
  assert.equal(parsedJs.schema, rawJs.schema);
  assert.equal(parsedJs.version, 2, "historical JavaScript v1 is migrated in memory to the current v2 schema");
  assert.deepEqual(parsedJs.drafts, rawJs.drafts);
  assert.deepEqual(parsedJs.revisions, rawJs.revisions);
  assert.deepEqual(parsedJs.attempts, rawJs.attempts);
  assert.deepEqual(parsedJs.assistanceEvents, rawJs.assistanceEvents);
  assert.deepEqual(parsedJs.preferences, { lastActivityId: null, lastScope: "module2" });
  assert.deepEqual(parsedJs.module3, { schema: "skilltrail.atlas.javascript.module3", version: 1, drafts: {}, revisions: {}, attempts: [], assistanceEvents: [], preferences: { lastActivityId: null } });
  assert.equal(parsed.atlas.counts.javascript.attempts, 1);
  assert.equal(parsed.atlas.counts.javascript.revisions, 1);
  assert.equal(parsed.atlas.counts.javascript.drafts, 1);
  const current = {
    financeState: emptyFinanceState(),
    pythonData: emptyPythonData(),
    atlasState: createAtlasState(),
    preferenceRaw: { theme: null, pythonEditor: null },
  };
  const preview = previewGlobalImport(parsed, current);
  assert.equal(preview.atlas.javascript.attempts.added, 1);
  assert.equal(preview.atlas.javascript.revisions.added, 1);
  assert.equal(preview.atlas.javascript.drafts.added, 1);
  assert.equal(preview.atlas.javascript.added, 3);
  const first = mergeAtlasBackup(createAtlasState(), parsed.atlas.backup);
  assert.equal(first.state.javascript.attempts.length, 1);
  assert.equal(first.state.javascript.attempts[0].version, 2);
  assert.equal(first.state.javascript.attempts[0].evaluationRef, "atlas:atlas.js-order-engine@2");
  assert.equal(validateAtlasJsData(first.state.javascript), true);
  assert.deepEqual(creditedSkills(first.state), {});
  const evidence = atlasEvidence(first.state);
  assert.equal(evidence.totals.experimental, 1);
  assert.equal(evidence.totals.skillsCredited, 0);
  const second = mergeAtlasBackup(first.state, parsed.atlas.backup);
  assert.equal(second.report.totals.added, 0);
  assert.deepEqual(second.state, first.state, "authentic QA7 global double import is idempotent");

  const mutations = [
    ["scenario identifier", (payload) => { payload.sections.atlas.data.javascript.attempts[0].results[0].scenarioId = "invented-scenario-not-in-qa7"; }],
    ["expected result", (payload) => { payload.sections.atlas.data.javascript.attempts[0].results[0].expectedDisplay = "9999"; }],
    ["scenario order", (payload) => {
      const results = payload.sections.atlas.data.javascript.attempts[0].results;
      [results[0], results[1]] = [results[1], results[0]];
    }],
    ["scenario check mapping", (payload) => { payload.sections.atlas.data.javascript.attempts[0].results[0].checkId = "project-discount-rate"; }],
  ];
  for (const [label, mutate] of mutations) {
    const mutated = structuredClone(env);
    mutate(mutated);
    assert.throws(() => parseGlobalBackup(serializeGlobalBackup(mutated)), /Invalid ATLAS section/, label);
  }

  // The same invalid ATLAS section inside a global envelope is refused by the
  // native merge path with the precise scenario error before any write.
  for (const [label, mutate] of mutations) {
    const mutatedNative = structuredClone(QA7_NATIVE_BACKUP);
    mutate({ sections: { atlas: { data: mutatedNative.data } } });
    assert.throws(() => mergeAtlasBackup(createAtlasState(), mutatedNative), /does not match/i, label);
  }
});

test("GLOBALV2 preview/merge: additions, idempotent double import and conflicts kept in every laboratory", () => {
  const parsed = parseGlobalBackup(serializeGlobalBackup(envelopeV2()));
  const current = {
    financeState: emptyFinanceState(),
    pythonData: emptyPythonData(),
    atlasState: createAtlasState(),
    preferenceRaw: { theme: null, pythonEditor: null },
  };
  const snapshot = JSON.stringify(current);
  const preview = previewGlobalImport(parsed, current);
  assert.equal(JSON.stringify(current), snapshot, "preview never mutates current data");
  assert.equal(preview.version, 2);
  assert.equal(preview.finance.added, parsed.finance.counts.attempts + parsed.finance.counts.helpEvents + parsed.finance.counts.notes + parsed.finance.counts.games);
  assert.equal(preview.python.attempts, PYTHON_FIXTURE.data.attempts.length);
  assert.equal(preview.atlas.added, 5);
  assert.equal(preview.atlas.duplicates, 0);
  assert.equal(preview.atlas.drafts.added, 1);
  assert.equal(preview.atlas.revisions.added, 2);
  assert.equal(preview.atlas.attempts.added, 1);
  assert.equal(preview.atlas.helpEvents.added, 1);
  assert.deepEqual(preview.preferences.added.sort(), ["pythonEditor", "theme"]);
  assert.equal(preview.totals.conflicts, 0);
  assert.equal(preview.atlas.incomingCounts.attempts, 1);

  // Apply in memory through the same pure merge functions as the UI.
  const mergedFinance = emptyFinanceState();
  mergeFinanceIntoState(mergedFinance, parsed.finance.records, parsed.finance.session);
  const mergedPython = previewPythonImport(emptyPythonData(), parsed.python.text).merged;
  const mergedAtlas = mergeAtlasBackup(createAtlasState(), parsed.atlas.backup).state;
  assert.equal(creditedSkills(mergedAtlas)["web.html-structure.apply"].withHelp, true);
  const second = previewGlobalImport(parsed, {
    financeState: mergedFinance,
    pythonData: mergedPython,
    atlasState: mergedAtlas,
    preferenceRaw: { theme: "dark", pythonEditor: "codemirror" },
  });
  assert.equal(second.finance.added, 0);
  assert.equal(second.python.attempts, 0);
  assert.equal(second.python.revisions, 0);
  assert.equal(second.atlas.added, 0);
  assert.equal(second.atlas.duplicates, 5);
  assert.equal(second.preferences.added.length, 0);
  assert.equal(second.totals.added, 0);
  assert.equal(second.totals.conflicts, 0);
  const secondAtlas = mergeAtlasBackup(mergedAtlas, parsed.atlas.backup);
  assert.equal(secondAtlas.report.totals.added, 0);
  assert.equal(secondAtlas.report.totals.duplicates, 5);
  assert.deepEqual(secondAtlas.state, mergedAtlas, "double import adds no duplicate ATLAS record");

  // Conflicts: current versions are kept in Finance, Python, ATLAS and preferences.
  mergedFinance.notes[0] = { ...mergedFinance.notes[0], text: "Current Finance note kept" };
  mergedPython.exercises["py0.ctr"].revisions[0].code = "# current Python code kept\n";
  mergedAtlas.drafts["atlas.html-document"].html = "<h1>Current ATLAS draft kept</h1>";
  mergedAtlas.revisions["atlas.html-document"][0].html = "<h1>Current ATLAS revision kept</h1>";
  const conflict = previewGlobalImport(parsed, {
    financeState: mergedFinance,
    pythonData: mergedPython,
    atlasState: mergedAtlas,
    preferenceRaw: { theme: "light", pythonEditor: null },
  });
  assert.ok(conflict.finance.conflicts >= 1);
  assert.ok(conflict.python.conflicts >= 1);
  assert.ok(conflict.atlas.conflicts >= 2);
  assert.equal(conflict.preferences.conflicts, 1);
  assert.ok(conflict.conflicts.some((c) => c.section === "finance" && c.kind === "notes"));
  assert.ok(conflict.conflicts.some((c) => c.section === "python" && c.kind === "revision"));
  assert.ok(conflict.conflicts.some((c) => c.section === "atlas"));
  assert.ok(conflict.conflicts.some((c) => c.section === "preferences" && c.key === "theme"));
  const mergedConflictAtlas = mergeAtlasBackup(mergedAtlas, parsed.atlas.backup);
  assert.equal(mergedConflictAtlas.state.drafts["atlas.html-document"].html, "<h1>Current ATLAS draft kept</h1>");
  assert.equal(mergedConflictAtlas.state.revisions["atlas.html-document"][0].html, "<h1>Current ATLAS revision kept</h1>");
  assert.equal(previewAtlasImport(mergedAtlas, parsed.atlas.backup).totals.added, 0);
});

function fakeParsedV2() {
  return { format: FORMAT, version: 2, exportedAt: AT, product: { name: "Skilltrail Academy" }, finance: {}, python: {}, atlas: {}, preferences: {} };
}
function fakeParsedV1() {
  return { format: FORMAT, version: 1, exportedAt: AT, product: { name: "Skilltrail Academy" }, finance: {}, python: {}, preferences: {} };
}

test("GLOBALV2 journal: four sections, SHA-256 binding, explicit resume, no false success and v2 without ATLAS refused before writes", async () => {
  const storage = memory();
  const HASH = await sha256Text("global v2 orchestration");
  const calls = [];
  const adapters = (fail = []) => ({
    applyFinance: () => (calls.push("finance"), fail.includes("finance") ? { ok: false, error: "Finance failed" } : { ok: true, added: 1 }),
    applyPython: () => (calls.push("python"), fail.includes("python") ? { ok: false, error: "Python failed" } : { ok: true, added: 2 }),
    applyAtlas: () => (calls.push("atlas"), fail.includes("atlas") ? { ok: false, error: "ATLAS failed" } : { ok: true, added: 3 }),
    applyPreferences: () => (calls.push("preferences"), fail.includes("preferences") ? { ok: false, error: "Preferences failed" } : { ok: true, added: 4 }),
  });

  // Missing ATLAS adapter: refused explicitly BEFORE any journal write or adapter call.
  const untouched = memory();
  const missing = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: untouched, applyFinance: adapters().applyFinance, applyPython: adapters().applyPython, applyPreferences: adapters().applyPreferences });
  assert.equal(missing.ok, false);
  assert.equal(missing.partial, false);
  assert.match(missing.error, /ATLAS adapter is not available/i);
  assert.equal(untouched.getItem(IMPORT_JOURNAL_KEY), null, "no journal was written when ATLAS is unavailable");
  assert.equal(readImportJournal(untouched), null);
  assert.deepEqual(calls, [], "no section adapter ran when ATLAS is unavailable");

  // ATLAS failure is explicit, journaled as v2 with four sections, and never reported as success.
  const partial = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: storage, ...adapters(["atlas"]), now: () => "2026-12-19T10:00:00.000Z" });
  assert.equal(partial.ok, false);
  assert.equal(partial.partial, true);
  assert.deepEqual(calls, ["finance", "python", "atlas", "preferences"]);
  assert.equal(partial.results.atlas.ok, false);
  assert.match(partial.results.atlas.error, /ATLAS failed/);
  const kept = readImportJournal(storage);
  assert.equal(kept.format, "skilltrail.academy.global-import-journal");
  assert.equal(kept.version, 2);
  assert.equal(kept.backupVersion, 2);
  assert.equal(kept.backupSha256, HASH);
  assert.equal(kept.state, "incomplete");
  assert.deepEqual(kept.sections, { finance: "done", python: "done", atlas: "failed", preferences: "done" });
  assert.ok(journalMatchesBackup(kept, HASH));
  assert.equal(journalMatchesBackup(kept, await sha256Text("another file")), false);
  const rawJournal = storage.getItem(IMPORT_JOURNAL_KEY);
  assert.ok(rawJournal.length < 600);
  assert.ok(!rawJournal.includes("Skilltrail Academy"));
  // A different file cannot replace this journal; no adapter runs.
  const before = calls.length;
  const conflict = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: await sha256Text("different file"), journalStorage: storage, ...adapters([]) });
  assert.equal(conflict.ok, false);
  assert.equal(conflict.journalConflict, true);
  assert.equal(calls.length, before);
  assert.deepEqual(readImportJournal(storage), kept);

  // Same file with ATLAS fixed resumes and clears the journal only on full success.
  const resumed = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: storage, ...adapters([]) });
  assert.equal(resumed.ok, true);
  assert.equal(resumed.partial, false);
  assert.equal(readImportJournal(storage), null);

  // All sections failing is still explicitly not a success.
  const allFail = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: storage, ...adapters(["finance", "python", "atlas", "preferences"]) });
  assert.equal(allFail.ok, false);
  assert.equal(allFail.partial, false);
  assert.equal(readImportJournal(storage).sections.finance, "failed");
  assert.equal(readImportJournal(storage).sections.atlas, "failed");
  assert.equal(clearImportJournal(storage), true);

  // Preferences failure is journaled like any other engine and resumes idempotently.
  const prefFail = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: storage, ...adapters(["preferences"]) });
  assert.equal(prefFail.ok, false);
  assert.equal(prefFail.partial, true);
  assert.deepEqual(readImportJournal(storage).sections, { finance: "done", python: "done", atlas: "done", preferences: "failed" });
  const prefResume = await applyGlobalImport({ parsed: fakeParsedV2(), backupSha256: HASH, journalStorage: storage, ...adapters([]) });
  assert.equal(prefResume.ok, true);
  assert.equal(readImportJournal(storage), null);

  // Journal persistence after a reload is just localStorage JSON; malformed v2
  // journals are ignored, legacy v1 journals remain readable and v1 orchestration is unchanged.
  const legacy = { format: "skilltrail.academy.global-import-journal", version: 1, startedAt: AT, sections: { finance: "done", python: "failed", preferences: "done" } };
  const legacyStorage = memory();
  writeImportJournal(legacyStorage, legacy);
  assert.deepEqual(readImportJournal(legacyStorage), legacy);
  assert.throws(() => writeImportJournal(memory(), { format: "skilltrail.academy.global-import-journal", version: 2, startedAt: AT, sections: { finance: "done", python: "done", preferences: "done" } }), /Could not write the import recovery journal/);
  const badV2 = memory({ [IMPORT_JOURNAL_KEY]: JSON.stringify({ format: "skilltrail.academy.global-import-journal", version: 2, sections: { finance: "done", python: "done", atlas: "bogus", preferences: "done" } }) });
  assert.equal(readImportJournal(badV2), null);
  const v1Calls = [];
  const v1Result = await applyGlobalImport({
    parsed: fakeParsedV1(),
    backupSha256: HASH,
    journalStorage: legacyStorage,
    applyFinance: () => (v1Calls.push("finance"), { ok: true }),
    applyPython: () => (v1Calls.push("python"), { ok: true }),
    applyPreferences: () => (v1Calls.push("preferences"), { ok: true }),
  });
  // Legacy journal without fingerprint still requires explicit abandon first.
  assert.equal(v1Result.journalConflict, true);
  assert.equal(abandonImportJournal(legacyStorage), true);
  const v1Ok = await applyGlobalImport({
    parsed: fakeParsedV1(),
    backupSha256: HASH,
    journalStorage: legacyStorage,
    applyFinance: () => (v1Calls.push("finance"), { ok: true }),
    applyPython: () => (v1Calls.push("python"), { ok: true }),
    applyPreferences: () => (v1Calls.push("preferences"), { ok: true }),
  });
  assert.equal(v1Ok.ok, true);
  assert.equal(readImportJournal(legacyStorage), null);
  assert.deepEqual(v1Calls, ["finance", "python", "preferences"]);
});

test("GLOBALV2 UTF-8 limits: final file bytes, section bytes and accepted multibyte exports remain re-importable", () => {
  // Unicode content round-trips and raw-file parse limits use real UTF-8 bytes,
  // not JavaScript UTF-16 length: maxBytes between text.length and utf8 bytes rejects.
  const unicodeEnv = envelopeV2({
    atlas: nativeAtlas({ draft: "<h1>é 漢 😀 Harbor &amp; Pine</h1>" }),
    preferences: { theme: "light", pythonEditor: "codemirror" },
  });
  const unicodeText = serializeGlobalBackup(unicodeEnv);
  const chars = unicodeText.length;
  const bytes = utf8Bytes(unicodeText);
  assert.ok(bytes > chars, `expected UTF-8 bytes ${bytes} > UTF-16 length ${chars}`);
  assert.throws(() => parseGlobalBackup(unicodeText, { maxBytes: chars }), /Backup too large/);
  const reparsed = parseGlobalBackup(unicodeText, { maxBytes: bytes });
  assert.equal(reparsed.atlas.data.drafts["atlas.html-document"].html, "<h1>é 漢 😀 Harbor &amp; Pine</h1>");

  // A Python section under the old 5,000,000-character check but over 5,000,000
  // real UTF-8 bytes (CJK) is refused before it can enter a global v2 backup.
  const huge = structuredClone(PYTHON_FIXTURE.data);
  const revisions = [];
  for (let i = 0; i < 40; i++) {
    revisions.push({
      id: "py-rev-huge-" + i,
      at: new Date(Date.parse(T0) + i * 1000).toISOString(),
      kind: i === 0 ? "start" : "autosave",
      code: "漢".repeat(99_000),
    });
  }
  huge.exercises["py0.ctr"] = { head: revisions[39].id, revisions };
  huge.attempts = [];
  huge.help = [];
  huge.projects = {};
  const nativeHuge = nativePython(huge);
  const sectionText = JSON.stringify(nativeHuge);
  assert.ok(sectionText.length < 5_000_000, "character length stays below the legacy 5M check");
  assert.ok(utf8Bytes(sectionText) > 5_000_000, "real UTF-8 bytes exceed 5,000,000");
  assert.throws(() => buildGlobalBackup({ version: 2, finance: nativeFinance(), python: nativeHuge, atlas: nativeAtlas(), preferences: {}, exportedAt: AT }), /Python section too large/i);

  // No ATLAS export -> no version 2 complete backup; explicit v1 remains available and round-trips.
  assert.throws(() => buildGlobalBackup({ version: 2, finance: nativeFinance(), python: nativePython(), preferences: {}, exportedAt: AT }), /ATLAS export is missing/);
  const v1 = envelopeV1();
  assert.equal(v1.version, VERSION);
  assert.equal(v1.version, 1);
  assert.deepEqual(Object.keys(v1.sections), ["finance", "python", "preferences"]);
  assert.equal(parseGlobalBackup(serializeGlobalBackup(v1)).version, 1);
  assert.equal(parseGlobalBackup(serializeGlobalBackup(v1)).atlas, undefined);

  // Historical native Python version 1 section and historical unknown ATLAS
  // evaluation reference are accepted inside v2 without credit.
  const legacyAtlasState = atlasState();
  legacyAtlasState.attempts.push({
    id: "atlas-attempt-legacy-999",
    activityId: "atlas.html-document",
    version: 999,
    evaluationRef: "atlas:atlas.html-document@999",
    at: T2,
    passed: true,
    checks: [{ id: "legacy-check", ok: true }],
    helpEventIds: [],
    outcome: "independent",
  });
  const legacyAtlas = exportAtlasBackup(legacyAtlasState, AT);
  const pythonV1 = { format: "skilltrail.python.backup", version: 1, exportedAt: AT, data: { schema: "skilltrail.python", version: 1, exercises: {}, attempts: [], help: [] } };
  const mixedHistory = buildGlobalBackup({ version: 2, finance: nativeFinance(), python: pythonV1, atlas: legacyAtlas, preferences: {}, exportedAt: AT });
  assert.equal(mixedHistory.sections.python.version, 1);
  const parsedMixed = parseGlobalBackup(serializeGlobalBackup(mixedHistory));
  assert.equal(parsedMixed.version, 2);
  assert.equal(parsedMixed.python.counts.projects, 0);
  assert.equal(parsedMixed.atlas.data.attempts.some((a) => a.id === "atlas-attempt-legacy-999"), true);
  const credited = creditedSkills(parsedMixed.atlas.data);
  assert.equal(credited["web.html-structure.apply"].withHelp, true);
  assert.equal(credited["web.html-structure.apply"].independent, false, "the unknown historical version never adds independent credit");
  assert.equal(credited["web.html-structure.apply"].attempts, 1);
});

test("GLOBALV2 preferences and Python v1 native compatibility", () => {
  const storing = memory();
  assert.deepEqual(applyPreferences(storing, { theme: "dark", pythonEditor: "codemirror" }).applied.sort(), ["pythonEditor", "theme"]);
  assert.deepEqual(readPreferences(storing), { theme: "dark", pythonEditor: "codemirror" });
  assert.deepEqual(readPreferenceRaw(storing), { theme: "dark", pythonEditor: "codemirror" });
  assert.throws(() => validatePreferences({ theme: "neon" }), /Invalid value/);
  const failing = memory({}, { failSet: (k) => k === PREFERENCES.pythonEditor.storageKey });
  assert.throws(() => applyPreferences(failing, { theme: "light", pythonEditor: "codemirror" }), /could not be saved/);
  assert.equal(failing.getItem(PREFERENCES.theme.storageKey), null);
});

test("GLOBALV2 + JSPERSIST: global v2 carries JavaScript Module 2 data through parse, preview and idempotent merge with local durable credit", () => {
  const itemId = "atlas.js-variables-types";
  const item = getAtlasJsCurriculumItem(itemId);
  const plan = getAtlasJsCurriculumPlan(itemId);
  const envelopeFor = (scenario) => ({
    type: "result",
    result: {
      v: 1, type: "result", id: "js-eval-1", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: scenario.expectedType, value: scenario.expectedValue },
      domReadings: [], console: [], snapshotHtml: null, elements: null, error: null,
      timings: { executeMs: 1, totalMs: 2 },
    },
  });
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsCurriculumScenario(item, scenario, envelopeFor(scenario)));
  const summary = summarizeAtlasJsCurriculumEvaluation(item, results, {
    expectedScenarios: plan.scenarios,
    seed: plan.seed,
    fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount,
    hintsUsed: 1,
  });
  const state = atlasState();
  const hint = createStoredAtlasJsAssistanceEvent({
    id: "atlas-js-help-global-1",
    itemId,
    kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint,
    hintIndex: 1,
    at: T0,
    sequence: 0,
  });
  appendAtlasJsAssistanceEvent(state.javascript, hint);
  const jsAttempt = createAtlasJsAttemptFromSummary(summary, {
    id: "atlas-js-attempt-global-1",
    at: T1,
    codeRevisionId: "atlas-js-check-global-1",
    assistanceEventIds: [hint.id],
  });
  applyAtlasJsCheck(state.javascript, {
    activityId: itemId,
    code: "// global backup JS é 漢 😀\nfunction productPriceLabel(price, quantity, inStock) { return 'x'; }",
    attempt: jsAttempt,
    at: T1,
  });
  const native = exportAtlasBackup(state, AT);
  assert.equal(native.version, 2);
  const env = envelopeV2({ atlas: native });
  const text = serializeGlobalBackup(env);
  const parsed = parseGlobalBackup(text);
  assert.equal(parsed.version, 2);
  assert.equal(parsed.atlas.sourceVersion, 2);
  assert.deepEqual(parsed.atlas.backup.data.javascript, state.javascript);
  assert.deepEqual(parsed.atlas.counts.javascript, { drafts: 1, revisions: 1, attempts: 1, assistanceEvents: 1, module3: { drafts: 0, revisions: 0, attempts: 0, assistanceEvents: 0 } });

  const current = createAtlasState();
  const preview = previewGlobalImport(parsed, {
    financeState: emptyFinanceState(),
    pythonData: emptyPythonData(),
    atlasState: current,
    preferenceRaw: { theme: null, pythonEditor: null },
  });
  assert.equal(preview.atlas.javascript.attempts.added, 1);
  assert.equal(preview.atlas.javascript.drafts.added, 1);
  assert.equal(preview.atlas.javascript.revisions.added, 1);
  assert.equal(preview.atlas.javascript.assistanceEvents.added, 1);
  assert.equal(preview.atlas.javascript.added, 4);
  assert.equal(preview.atlas.javascript.duplicates, 0);
  const merged = mergeAtlasBackup(current, parsed.atlas.backup);
  assert.deepEqual(merged.state.javascript, state.javascript);
  assert.equal(merged.report.javascript.attempts.added, 1);
  const credited = creditedSkills(merged.state);
  assert.deepEqual(Object.keys(credited).sort(), ["web.html-structure.apply", "web.js-variables-types.apply"], "both confirmed HTML/CSS and durable @3 JavaScript attempts project skills");
  assert.equal(credited["web.html-structure.apply"].withHelp, true);
  assert.equal(credited["web.js-variables-types.apply"].withHelp, true);
  assert.equal(credited["web.js-variables-types.apply"].independent, false, "assistance history prevents independent JavaScript credit");
  const evidence = atlasEvidence(merged.state);
  assert.equal(evidence.totals.attempts, 2, "the confirmed JavaScript attempt is projected with the HTML/CSS attempt");
  assert.equal(evidence.attempts.some((attempt) => attempt.id === "atlas-js-attempt-global-1" && attempt.source === "javascript"), true);
  assert.equal(evidence.skills["web.js-variables-types.apply"].status, "with-help");
  assert.equal(merged.state.javascript.attempts[0].outcome, "with-help");
  const second = mergeAtlasBackup(merged.state, parsed.atlas.backup);
  assert.equal(second.report.totals.added, 0);
  assert.equal(second.report.javascript.totals.duplicates, 4);
  assert.deepEqual(second.state, merged.state, "global v2 JavaScript re-import is idempotent");
  assert.deepEqual(creditedSkills(second.state), credited, "double import does not double credit");

  // A global v2 envelope containing an incoherent JavaScript attempt is refused
  // by validation before any preview/write.
  const corruptChecks = structuredClone(env);
  const storedAttempt = corruptChecks.sections.atlas.data.javascript.attempts[0];
  storedAttempt.checks.find((check) => check.kind === "check").status = "failed";
  assert.throws(() => parseGlobalBackup(serializeGlobalBackup(corruptChecks)), /contradicts|frozen referential/i);
  const corruptSkill = structuredClone(env);
  corruptSkill.sections.atlas.data.javascript.attempts[0].skills[0].id = "web.js-forged.apply";
  assert.throws(() => parseGlobalBackup(serializeGlobalBackup(corruptSkill)), /skill .*contradicts|frozen referential/i);

  // A historical global v2 with an ATLAS native v1 section remains readable;
  // merging it on a state with JavaScript data never drops the JS records.
  const legacyState = { schema: "skilltrail.atlas", version: 1, attempts: [], helpEvents: [], drafts: {}, revisions: {} };
  const legacyEnv = structuredClone(env);
  legacyEnv.sections.atlas = { ...legacyEnv.sections.atlas, version: 1, data: legacyState };
  legacyEnv.inventory = legacyEnv.inventory.map((entry) => entry.section === "atlas" ? { ...entry, version: 1 } : entry);
  const parsedLegacy = parseGlobalBackup(JSON.stringify(legacyEnv));
  assert.equal(parsedLegacy.atlas.sourceVersion, 1);
  const legacyMerged = mergeAtlasBackup(merged.state, parsedLegacy.atlas.backup);
  assert.deepEqual(legacyMerged.state.javascript, merged.state.javascript);
  assert.equal(legacyMerged.report.totals.added, 0);
});

function domSummaryForGlobalTest(itemId = "atlas.js-dom-updating") {
  const item = getAtlasJsDomItem(itemId);
  const plan = getAtlasJsDomPlan(itemId);
  const envelope = (scenario) => {
    const snapshotHtml = `<main id="snap">${[...new Set([...scenario.observeIds, ...Object.keys(scenario.expectedClasses)])].map((id) => {
      const text = scenario.observeIds.includes(id) ? scenario.expectedTexts[id] : "";
      const cls = scenario.expectedClasses[id]?.join(" ") || "";
      return `<p id="${id}"${cls ? ` class="${cls}"` : ""}>${String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</p>`;
    }).join("")}</main>`;
    return { type: "result", result: {
      v: 1, type: "result", id: "dom-eval-1", kind: "evaluation", status: "ok",
      validation: { ok: true, code: "in-scope", message: "ok", line: null, column: null },
      observation: { type: "undefined", value: null },
      domReadings: scenario.observeIds.map((id) => ({ id, exists: true, text: scenario.expectedTexts[id] })),
      console: [], snapshotHtml, elements: [], error: null, timings: { executeMs: 1, totalMs: 2 },
    } };
  };
  const results = plan.scenarios.map((scenario) => evaluateAtlasJsDomScenario(item, scenario, envelope(scenario)));
  return summarizeAtlasJsDomEvaluation(item, results, {
    expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
    generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0,
  });
}

test("DOM PERSIST global v2: Module 3 @5 data is exported, counted, previewed, restored idempotently and credits only demonstrated skills", () => {
  const state = atlasState();
  const data = createAtlasJsData();
  const domItem = getAtlasJsDomItem("atlas.js-dom-updating");
  applyAtlasJsDraft(data, { activityId: domItem.id, code: domItem.starterCode, kind: "start", at: T0, id: "dom-global-start" });
  const domHint = createStoredAtlasJsAssistanceEvent({
    id: "dom-global-hint", itemId: domItem.id, kind: ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS.hint, hintIndex: 1, at: T0, sequence: 0,
  });
  appendAtlasJsAssistanceEvent(data, domHint);
  const domAttempt = createAtlasJsAttemptFromSummary(domSummaryForGlobalTest(domItem.id), {
    id: "dom-global-attempt", at: T1, codeRevisionId: "dom-global-check", assistanceEventIds: [domHint.id],
  });
  applyAtlasJsCheck(data, { activityId: domItem.id, code: domItem.solutionCode, attempt: domAttempt, at: T1 });
  // Keep an existing Module 2 draft in the same state to prove isolation.
  applyAtlasJsDraft(data, { activityId: "atlas.js-variables-types", code: "// M2 global draft", kind: "manual", at: T0, id: "m2-global-draft-rev" });
  setAtlasJsPreference(data, { lastActivityId: domItem.id, scope: "module3" });
  state.javascript = data;

  const native = exportAtlasBackup(state, AT);
  assert.equal(native.data.javascript.module3.attempts.length, 1);
  const env = buildGlobalBackup({
    version: VERSION_V2,
    finance: nativeFinance(),
    python: nativePython(),
    atlas: native,
    preferences: { theme: "dark", pythonEditor: "codemirror" },
    exportedAt: AT,
  });
  assert.equal(env.sections.atlas.data.javascript.module3.attempts[0].evaluationRef, "atlas:atlas.js-dom-updating@5");
  assert.equal(env.sections.atlas.data.javascript.module3.attempts[0].version, 5);
  const inv = Object.fromEntries(env.inventory.map((item) => [item.section, item]));
  assert.equal(inv.atlas.counts.javascript.drafts, 1);
  assert.equal(inv.atlas.counts.javascript.attempts, 0, "Module 2 attempt count stays separate");
  assert.deepEqual(inv.atlas.counts.javascript.module3, { drafts: 1, revisions: 2, attempts: 1, assistanceEvents: 1 });

  const text = serializeGlobalBackup(env);
  const parsed = parseGlobalBackup(text, { availableSections: ["finance", "python", "atlas", "preferences"] });
  assert.equal(parsed.atlas.counts.javascript.module3.attempts, 1);
  assert.equal(parsed.atlas.counts.javascript.module3.assistanceEvents, 1);
  assert.deepEqual(parsed.atlas.backup.data.javascript, state.javascript);

  const current = { financeState: emptyFinanceState(), pythonData: emptyPythonData(), atlasState: createAtlasState(), preferenceRaw: { theme: null, pythonEditor: null } };
  const preview = previewGlobalImport(parsed, current);
  assert.equal(preview.atlas.javascript.module3.attempts.added, 1);
  assert.equal(preview.atlas.javascript.module3.drafts.added, 1);
  assert.equal(preview.atlas.javascript.module3.revisions.added, 2);
  assert.equal(preview.atlas.javascript.module3.assistanceEvents.added, 1);
  assert.equal(preview.atlas.javascript.module3.totals.added, 5);

  const restored = mergeAtlasBackup(createAtlasState(), parsed.atlas.backup);
  assert.equal(restored.state.javascript.module3.attempts.length, 1);
  assert.equal(restored.state.javascript.module3.attempts[0].activityId, domItem.id);
  assert.equal(restored.state.javascript.module3.attempts[0].results.length, 6);
  assert.equal(restored.state.javascript.module3.assistanceEvents[0].id, "dom-global-hint");
  assert.equal(restored.state.javascript.drafts["atlas.js-variables-types"].code, "// M2 global draft");
  assert.equal(restored.state.htmlDrafts, undefined);
  assert.equal(validateAtlasJsData(restored.state.javascript), true);
  // HTML/CSS durable evidence keeps its skill; confirmed @5 Module 3 with hint
  // credits the demonstrated DOM skill with guidance, never independent.
  assert.deepEqual(Object.keys(creditedSkills(restored.state)).sort(), ["web.html-structure.apply", "web.js-dom-text.apply"]);
  assert.equal(creditedSkills(restored.state)["web.js-dom-text.apply"].withHelp, true);
  assert.equal(creditedSkills(restored.state)["web.js-dom-text.apply"].independent, false);
  const evidence = atlasEvidence(restored.state);
  assert.equal(evidence.totals.skillsCredited, 2);
  assert.equal(evidence.experimental.length, 0);
  const m3Row = evidence.attempts.find((attempt) => attempt.module === "module3");
  assert.equal(m3Row.evaluationRef, "atlas:atlas.js-dom-updating@5");
  assert.equal(m3Row.durable, true);
  assert.equal(m3Row.experimental, false);
  assert.equal(m3Row.outcomeLabel, "Solved with guidance");
  assert.deepEqual(m3Row.creditedSkills, ["web.js-dom-text.apply"]);
  assert.equal(evidence.totals.attempts, 2, "HTML attempt + durable Module 3 attempt");

  // Double global/ATLAS import is idempotent and never doubles experimental history.
  const again = mergeAtlasBackup(restored.state, parsed.atlas.backup);
  assert.equal(again.report.totals.added, 0);
  assert.equal(again.report.javascript.module3.totals.added, 0);
  assert.deepEqual(again.state, restored.state);

  // Mutated Module 3 history is refused before any write by the global parser.
  const corrupt = structuredClone(env);
  corrupt.sections.atlas.data.javascript.module3.attempts[0].results[0].scenarioId = "invented-scenario";
  assert.throws(() => parseGlobalBackup(JSON.stringify(corrupt), { availableSections: ["finance", "python", "atlas", "preferences"] }), /scenarioId .* does not match expected scenario/i);
  const corruptHint = structuredClone(env);
  corruptHint.sections.atlas.data.javascript.module3.assistanceEvents[0].durable = false;
  assert.throws(() => parseGlobalBackup(JSON.stringify(corruptHint), { availableSections: ["finance", "python", "atlas", "preferences"] }), /must be marked durable/i);
  const corruptObserved = structuredClone(env);
  corruptObserved.sections.atlas.data.javascript.module3.attempts[0].results[0].observedDisplay = "#shop-title=\"Contradictory observation\"";
  assert.throws(() => parseGlobalBackup(JSON.stringify(corruptObserved), { availableSections: ["finance", "python", "atlas", "preferences"] }), /observedDisplay|observation|passed status contradicts/i);
});

test("DOM PERSIST global v2: authentic @3 global backup remains valid experimental history and merges idempotently without credit", () => {
  const fixture = JSON.parse(readFileSync(new URL("./tests/fixtures/atlas-js/dom-v3-global-backup-v2.json", import.meta.url), "utf8"));
  const fixtureSnapshot = structuredClone(fixture);
  const parsed = parseGlobalBackup(JSON.stringify(fixture), { availableSections: ["finance", "python", "atlas", "preferences"] });
  assert.deepEqual(fixture, fixtureSnapshot, "parsing an authentic @3 global backup never mutates it");
  assert.equal(parsed.atlas.counts.javascript.module3.attempts, 1);
  assert.equal(parsed.atlas.counts.javascript.module3.assistanceEvents, 1);
  const data = parsed.atlas.backup.data;
  assert.equal(validateAtlasJsData(data.javascript), true);
  const attempt = data.javascript.module3.attempts[0];
  assert.equal(attempt.evaluationRef, "atlas:atlas.js-dom-updating@3");
  assert.equal(attempt.moduleVersion, "atlas-js-module3@3");
  assert.equal(attempt.policy, "atlas-js-module3-experimental@3");
  assert.deepEqual(creditedSkills(data), {}, "authentic global @3 attempt never credits durable Module 3 skills");
  const evidence = atlasEvidence(data);
  assert.equal(evidence.experimental.length, 1);
  assert.equal(evidence.experimental[0].module, "module3");
  assert.equal(evidence.experimental[0].durable, false);
  assert.equal(evidence.experimental[0].experimental, true);
  assert.equal(evidence.experimental[0].evaluationRef, "atlas:atlas.js-dom-updating@3");
  assert.deepEqual(evidence.experimental[0].creditedSkills, []);
  assert.equal(evidence.skills["web.js-dom-text.apply"].status, "none");
  assert.equal(evidence.skills["web.js-dom-text.apply"].attempts, 0);
  assert.equal(evidence.totals.skillsCredited, 0);

  const restored = mergeAtlasBackup(createAtlasState(), parsed.atlas.backup);
  assert.equal(restored.state.javascript.module3.attempts.length, 1);
  assert.equal(validateAtlasJsData(restored.state.javascript), true);
  assert.deepEqual(creditedSkills(restored.state), {});
  const again = mergeAtlasBackup(restored.state, parsed.atlas.backup);
  assert.equal(again.report.totals.added, 0, "double import of authentic @3 global backup is idempotent");
  assert.deepEqual(again.state, restored.state);
});

test("JSDOM-PASS-001 global v2: authentic @4 backup restores readable but stores cannot project the false selection credit", () => {
  const fixture = JSON.parse(readFileSync(new URL("./tests/fixtures/atlas-js/dom-v4-global-backup-v2.json", import.meta.url), "utf8"));
  const parsed = parseGlobalBackup(JSON.stringify(fixture), { availableSections: ["finance", "python", "atlas", "preferences"] });
  assert.equal(parsed.atlas.counts.javascript.module3.attempts, 1);
  const data = parsed.atlas.backup.data;
  assert.equal(validateAtlasJsData(data.javascript), true);
  const attempt = data.javascript.module3.attempts[0];
  assert.equal(attempt.version, 4);
  assert.equal(attempt.evaluationRef, "atlas:atlas.js-dom-interactive-cart@4");
  assert.equal(attempt.policy, "atlas-js-module3-durable@4");
  assert.equal(attempt.skills.find((skill) => skill.id === "web.js-dom-select.apply").status, "demonstrated");
  const attemptSnapshot = JSON.stringify(attempt);
  assert.deepEqual(creditedSkills(data), {}, "authentic @4 global backup cannot preserve the JSDOM-PASS-001 false credit");
  const evidence = atlasEvidence(data);
  assert.equal(evidence.experimental.length, 0);
  assert.deepEqual(evidence.attempts[0].creditedSkills, []);
  assert.deepEqual(evidence.attempts[0].needsReevaluation, ["web.js-dom-select.apply"]);
  assert.equal(evidence.attempts[0].historicalIneligibleReasons["web.js-dom-select.apply"], "jsdom-pass-001-reevaluation-required");
  assert.equal(evidence.totals.skillsCredited, 0);
  const restored = mergeAtlasBackup(createAtlasState(), parsed.atlas.backup);
  assert.equal(validateAtlasJsData(restored.state.javascript), true);
  assert.equal(JSON.stringify(restored.state.javascript.module3.attempts[0]), attemptSnapshot);
  assert.deepEqual(creditedSkills(restored.state), {});
  const again = mergeAtlasBackup(restored.state, parsed.atlas.backup);
  assert.equal(again.report.totals.added, 0);
  assert.deepEqual(again.state, restored.state);
});

test("DOM PERSIST review 01 global v2: strict JS v1 migration preserves authentic data and refuses unexpected module3 or invalid preferences", () => {
  const sections = ["finance", "python", "atlas", "preferences"];
  const legacyEnv = buildGlobalBackup({
    version: VERSION_V2,
    finance: nativeFinance(),
    python: nativePython(),
    atlas: QA7_NATIVE_BACKUP,
    preferences: {},
    exportedAt: AT,
  });
  const serialized = serializeGlobalBackup(legacyEnv);
  const parsedLegacy = parseGlobalBackup(serialized, { availableSections: sections });
  const migrated = parsedLegacy.atlas.backup.data.javascript;
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.attempts, QA7_NATIVE_BACKUP.data.javascript.attempts);
  assert.deepEqual(migrated.drafts, QA7_NATIVE_BACKUP.data.javascript.drafts);
  assert.deepEqual(migrated.module3, {
    schema: "skilltrail.atlas.javascript.module3", version: 1,
    drafts: {}, revisions: {}, attempts: [], assistanceEvents: [], preferences: { lastActivityId: null },
  });
  // Input string/object are never mutated by parsing.
  assert.equal(legacyEnv.sections.atlas.data.javascript.version, 1);

  const unexpectedModule3 = structuredClone(legacyEnv);
  unexpectedModule3.sections.atlas.data.javascript.module3 = {
    schema: "skilltrail.atlas.javascript.module3", version: 1,
    drafts: {}, revisions: {}, attempts: [], assistanceEvents: [], preferences: { lastActivityId: null },
  };
  const unexpectedSnapshot = structuredClone(unexpectedModule3);
  assert.throws(() => parseGlobalBackup(JSON.stringify(unexpectedModule3), { availableSections: sections }), /unexpected fields|unexpected/i);
  assert.deepEqual(unexpectedModule3, unexpectedSnapshot, "refused global v1 migration does not mutate the input object");

  const hiddenAttempt = structuredClone(unexpectedModule3);
  hiddenAttempt.sections.atlas.data.javascript.module3.attempts.push({ id: "should-not-disappear" });
  assert.throws(() => parseGlobalBackup(JSON.stringify(hiddenAttempt), { availableSections: sections }), /unexpected fields|unexpected/i);

  const invalidPreferences = [
    ["numeric", { lastActivityId: 42 }],
    ["missing lastActivityId", {}],
    ["extra key", { lastActivityId: null, unexpected: true }],
    ["v2 lastScope", { lastActivityId: "atlas.js-order-engine", lastScope: "module2" }],
  ];
  for (const [label, preferences] of invalidPreferences) {
    const env = structuredClone(legacyEnv);
    env.sections.atlas.data.javascript.preferences = preferences;
    const snapshot = structuredClone(env);
    assert.throws(() => parseGlobalBackup(JSON.stringify(env), { availableSections: sections }), /preferences|lastActivityId|invalid sections/i, label);
    assert.deepEqual(env, snapshot, `${label}: input object untouched`);
  }
  const missingPreferences = structuredClone(legacyEnv);
  delete missingPreferences.sections.atlas.data.javascript.preferences;
  assert.throws(() => parseGlobalBackup(JSON.stringify(missingPreferences), { availableSections: sections }), /preferences|invalid sections/i);

  // Authentic global v2 fixture still parses and restores its historical Module 2 data.
  const legacyFixture = JSON.parse(readFileSync(new URL("./tests/fixtures/atlas-js/qa7-global-backup-v2.json", import.meta.url), "utf8"));
  const parsedFixture = parseGlobalBackup(JSON.stringify(legacyFixture), { availableSections: sections });
  assert.equal(parsedFixture.atlas.backup.data.javascript.version, 2);
  assert.equal(parsedFixture.atlas.backup.data.javascript.attempts.length, 1);
  assert.equal(parsedFixture.atlas.backup.data.javascript.attempts[0].evaluationRef, "atlas:atlas.js-order-engine@2");
});
