// ACADEMY GLOBAL BACKUP V2 REVIEW 01 — GB-001 permanent regression tests.
// A real QA6-compatible global v1 backup keeps the historical JS-character
// section limits for Finance and Python (and the global 20 MB UTF-8 file
// bound); global v2 keeps the stricter real-UTF-8 byte limits. Synthetic data
// only, no learner or personal data.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exportBundle } from "./backup.mjs";
import { load, key as FIN_KEY, prefKeys } from "./progress.mjs";
import { openPythonStore, exportBackup } from "./python/store.mjs";
import {
  createAtlasState,
  exportAtlasBackup,
} from "./atlas/contract.mjs";
import {
  FORMAT,
  VERSION,
  VERSION_V2,
  IMPORT_JOURNAL_KEY,
  MAX_GLOBAL_BACKUP_BYTES,
  buildGlobalBackup,
  parseGlobalBackup,
  previewGlobalImport,
  previewPythonImport,
  mergeFinanceIntoState,
  applyGlobalImport,
  readImportJournal,
  journalMatchesBackup,
  sha256Text,
} from "./global-backup.mjs";

const FINANCE_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/finance-state-v3.json", import.meta.url), "utf8"));
const PYTHON_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/python-workspace-v2.json", import.meta.url), "utf8"));
const AT = "2026-12-19T10:00:00.000Z";
const utf8Bytes = (text) => new TextEncoder().encode(text).length;

function memory(initial = {}) {
  const m = new Map(Object.entries(initial));
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) {
      m.set(k, String(v));
    },
    removeItem(k) {
      m.delete(k);
    },
    map: m,
  };
}

function pythonMem(initialText) {
  const m = new Map();
  if (initialText !== undefined) m.set("skilltrail.python.v1", initialText);
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function smallFinance() {
  const raw = { [FIN_KEY]: JSON.stringify(FINANCE_FIXTURE.state), [prefKeys[0]]: FINANCE_FIXTURE.preferences.theme };
  return exportBundle(raw, FINANCE_FIXTURE.state, AT);
}

function smallPython() {
  const s = openPythonStore(pythonMem());
  s.replace(structuredClone(PYTHON_FIXTURE.data));
  return exportBackup(s, AT);
}

// 20 revisions × 100,000 characters of CJK comments = 2,000,000 JS characters,
// about 6,000,000 UTF-8 bytes inside the native Python envelope. Valid under
// the QA6 character limit, over the new v2 UTF-8 byte limit.
function hugePythonData() {
  const code = "# " + "漢".repeat(99_998);
  assert.equal(code.length, 100_000);
  const revisions = [];
  for (let i = 0; i < 20; i++) {
    revisions.push({
      id: "py-rev-gb001-" + i,
      at: new Date(Date.parse(AT) + i * 1000).toISOString(),
      kind: i === 0 ? "start" : "autosave",
      code,
    });
  }
  return {
    schema: "skilltrail.python",
    version: 2,
    exercises: { "py0.ctr": { head: revisions[19].id, revisions } },
    attempts: [],
    help: [],
    projects: {},
  };
}

function hugePythonNative(data = hugePythonData()) {
  const s = openPythonStore(pythonMem());
  s.replace(structuredClone(data));
  return exportBackup(s, AT);
}

// A valid Finance v3 state with 600 notes × 3,000 CJK characters. The native
// Finance envelope duplicates the state in raw + state, staying under the QA6
// 5,000,000-character limit while exceeding 5,000,000 UTF-8 bytes.
function hugeFinanceState() {
  const state = structuredClone(FINANCE_FIXTURE.state);
  const notes = [];
  for (let i = 0; i < 600; i++) notes.push({ id: "gb001-note-" + i, caseId: "gb001-case", text: "漢".repeat(3000), at: null });
  state.notes = notes;
  state.attempts = [];
  state.helpEvents = [];
  state.games = [];
  state.pending = {};
  state.seeds = { pro: 1, train: 1 };
  return state;
}

function hugeFinanceNative() {
  const state = hugeFinanceState();
  const raw = { [FIN_KEY]: JSON.stringify(state) };
  return exportBundle(raw, state, AT);
}

// Build the exact global v1 envelope shape that QA6's buildGlobalBackup
// produced, without calling the candidate's own validation.
function legacyV1Envelope({ finance, python }) {
  return {
    format: FORMAT,
    version: 1,
    exportedAt: AT,
    product: { name: "Skilltrail Academy", backupFormat: FORMAT, backupVersion: 1 },
    sections: {
      finance: {
        format: "skilltrail.academy.backup",
        version: 1,
        exportedAt: AT,
        data: { notice: finance.notice, raw: finance.raw, state: finance.state ?? null },
      },
      python: {
        format: "skilltrail.python.backup",
        version: python.version,
        exportedAt: AT,
        data: python.data,
      },
      preferences: { format: "skilltrail.academy.preferences", version: 1, exportedAt: AT, data: {} },
    },
    inventory: [
      { section: "finance", format: "skilltrail.academy.backup", version: 1, exportedAt: AT, counts: {} },
      { section: "python", format: "skilltrail.python.backup", version: python.version, exportedAt: AT, counts: {} },
      { section: "preferences", format: "skilltrail.academy.preferences", version: 1, exportedAt: AT, counts: { keys: 0 } },
    ],
  };
}

function legacyV2Envelope({ finance, python, atlas, preferences = {} }) {
  return {
    format: FORMAT,
    version: VERSION_V2,
    exportedAt: AT,
    product: { name: "Skilltrail Academy", backupFormat: FORMAT, backupVersion: VERSION_V2 },
    sections: {
      finance: {
        format: "skilltrail.academy.backup",
        version: 1,
        exportedAt: AT,
        data: { notice: finance.notice, raw: finance.raw, state: finance.state ?? null },
      },
      python: {
        format: "skilltrail.python.backup",
        version: python.version,
        exportedAt: AT,
        data: python.data,
      },
      atlas: { format: "skilltrail.atlas.backup", version: 1, exportedAt: AT, data: atlas.data },
      preferences: { format: "skilltrail.academy.preferences", version: 1, exportedAt: AT, data: preferences },
    },
    inventory: [],
  };
}

test("GB-001 Python v1: a QA6-compatible legacy v1 backup over 5M UTF-8 bytes in its Python section is accepted, preserved and re-exported; v2 refuses it explicitly without truncation", async () => {
  const data = hugePythonData();
  const native = hugePythonNative(data);
  const nativeText = JSON.stringify(native);
  assert.ok(nativeText.length < 5_000_000, `legacy Python section chars ${nativeText.length} must stay below QA6 5M char limit`);
  assert.ok(utf8Bytes(nativeText) > 5_000_000, `legacy Python section UTF-8 bytes ${utf8Bytes(nativeText)} must exceed 5M`);
  const envelope = legacyV1Envelope({ finance: smallFinance(), python: native });
  const rawText = JSON.stringify(envelope);
  assert.ok(rawText.length < 5_000_000, "global v1 raw text length stays under section and global historical bounds");
  assert.ok(utf8Bytes(rawText) < MAX_GLOBAL_BACKUP_BYTES, "global v1 file stays under the 20 MB UTF-8 global limit");

  // Read path: parsing the real QA6-shaped v1 envelope must succeed.
  const parsed = parseGlobalBackup(rawText);
  assert.equal(parsed.version, VERSION);
  assert.equal(parsed.python.counts.projects, 0);
  const imported = previewPythonImport({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} }, parsed.python.text);
  assert.equal(imported.merged.exercises["py0.ctr"].revisions.length, 20);
  assert.equal(imported.merged.exercises["py0.ctr"].revisions[0].code.length, 100_000);
  assert.equal(imported.merged.exercises["py0.ctr"].revisions[0].code, data.exercises["py0.ctr"].revisions[0].code);
  assert.equal(imported.merged.exercises["py0.ctr"].head, "py-rev-gb001-19");

  // Export path for v1: the candidate must also be able to build and re-read a
  // v1 compatibility backup from the same data without truncation.
  const builtV1 = buildGlobalBackup({ version: 1, finance: smallFinance(), python: native, preferences: {}, exportedAt: AT });
  assert.equal(builtV1.version, 1);
  assert.equal(builtV1.sections.python.data.exercises["py0.ctr"].revisions.length, 20);
  const reparsedV1 = parseGlobalBackup(JSON.stringify(builtV1));
  assert.equal(reparsedV1.python.counts.exercises, 1);
  assert.equal(
    previewPythonImport({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} }, reparsedV1.python.text).merged.exercises["py0.ctr"].revisions[19].code,
    data.exercises["py0.ctr"].revisions[19].code,
  );

  // v2 keeps the stricter UTF-8 byte limit and refuses explicitly; no data is
  // returned/truncated, and the explicit v1/native routes are named.
  const atlas = exportAtlasBackup(createAtlasState(), AT);
  assert.throws(
    () => buildGlobalBackup({ version: 2, finance: smallFinance(), python: native, atlas, preferences: {}, exportedAt: AT }),
    (e) => /Python section too large for global version 2/i.test(e.message) && /5,000,000 UTF-8 bytes/i.test(e.message) && /No data was truncated/i.test(e.message) && /global version 1 compatibility export or the native Python export/i.test(e.message),
  );
  assert.throws(
    () => parseGlobalBackup(JSON.stringify(legacyV2Envelope({ finance: smallFinance(), python: native, atlas }))),
    (e) => /Python section too large for global version 2/i.test(e.message) && /No data was truncated/i.test(e.message),
  );

  // Legacy v1 journal (QA6 shape) bound to the same Unicode backup resumes
  // after the code update, applies the exact data, and clears the journal.
  const sha = await sha256Text(rawText);
  const legacyJournal = {
    format: "skilltrail.academy.global-import-journal",
    version: 1,
    id: "import-2026-12-19T10:00:00.000Z",
    startedAt: AT,
    exportedAt: AT,
    backupSha256: sha,
    state: "incomplete",
    sections: { finance: "failed", python: "done", preferences: "done" },
  };
  const journalStorage = memory({ [IMPORT_JOURNAL_KEY]: JSON.stringify(legacyJournal) });
  const journal = readImportJournal(journalStorage);
  assert.equal(journal.version, 1);
  assert.equal(journalMatchesBackup(journal, sha), true);
  const financeState = load({}).state;
  const pythonData = { schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} };
  let pythonImported = false;
  const resumed = await applyGlobalImport({
    parsed,
    backupSha256: sha,
    journalStorage,
    applyFinance: (p) => {
      const r = mergeFinanceIntoState(financeState, p.finance.records, p.finance.session);
      return { ok: true, added: r.report.added, duplicates: r.report.duplicates, conflicts: r.report.conflicts.length };
    },
    applyPython: (p) => {
      const r = previewPythonImport(pythonData, p.python.text);
      Object.assign(pythonData, r.merged);
      pythonImported = true;
      return { ok: true, revisions: r.report.revisions, attempts: r.report.attempts, help: r.report.help, duplicates: r.report.duplicates, conflicts: r.report.conflicts.length };
    },
    applyPreferences: () => ({ ok: true, added: [], applied: [], duplicates: [], conflicts: [] }),
  });
  assert.equal(resumed.ok, true);
  assert.equal(readImportJournal(journalStorage), null);
  assert.equal(pythonImported, true);
  assert.equal(pythonData.exercises["py0.ctr"].revisions.length, 20);
  assert.equal(pythonData.exercises["py0.ctr"].revisions[0].code.length, 100_000);
  assert.equal(pythonData.exercises["py0.ctr"].revisions[0].code, data.exercises["py0.ctr"].revisions[0].code);
  assert.equal(financeState.attempts.length, FINANCE_FIXTURE.state.attempts.length);
});

test("GB-001 Finance v1: a valid Unicode-heavy Finance v1 section over 5M UTF-8 bytes but under 5M characters is accepted in v1 and refused in v2 without truncation", () => {
  const native = hugeFinanceNative();
  const nativeText = JSON.stringify(native);
  assert.ok(nativeText.length < 5_000_000, `legacy Finance section chars ${nativeText.length} must stay below 5M`);
  assert.ok(utf8Bytes(nativeText) > 5_000_000, `legacy Finance section UTF-8 bytes ${utf8Bytes(nativeText)} must exceed 5M`);
  const envelope = legacyV1Envelope({ finance: native, python: smallPython() });
  const rawText = JSON.stringify(envelope);
  assert.ok(utf8Bytes(rawText) < MAX_GLOBAL_BACKUP_BYTES, "global v1 file stays under 20 MB UTF-8");

  const parsed = parseGlobalBackup(rawText);
  assert.equal(parsed.version, VERSION);
  assert.equal(parsed.finance.counts.notes, 600);
  const currentFinance = load({}).state;
  const preview = previewGlobalImport(parsed, {
    financeState: currentFinance,
    pythonData: { schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} },
    preferenceRaw: {},
  });
  assert.equal(preview.finance.added, 600);
  const mergedFinance = load({}).state;
  mergeFinanceIntoState(mergedFinance, parsed.finance.records, parsed.finance.session);
  assert.equal(mergedFinance.notes.length, 600);
  assert.equal(mergedFinance.notes[0].text.length, 3000);
  assert.equal(mergedFinance.notes.find((n) => n.id === "gb001-note-599").text, "漢".repeat(3000));

  const builtV1 = buildGlobalBackup({ version: 1, finance: native, python: smallPython(), preferences: {}, exportedAt: AT });
  assert.equal(builtV1.version, 1);
  assert.equal(parseGlobalBackup(JSON.stringify(builtV1)).finance.counts.notes, 600);

  const atlas = exportAtlasBackup(createAtlasState(), AT);
  assert.throws(
    () => buildGlobalBackup({ version: 2, finance: native, python: smallPython(), atlas, preferences: {}, exportedAt: AT }),
    (e) => /Finance section too large for global version 2/i.test(e.message) && /5,000,000 UTF-8 bytes/i.test(e.message) && /No data was truncated/i.test(e.message) && /global version 1 compatibility export or the native Finance export/i.test(e.message),
  );
  assert.throws(
    () => parseGlobalBackup(JSON.stringify(legacyV2Envelope({ finance: native, python: smallPython(), atlas }))),
    (e) => /Finance section too large for global version 2/i.test(e.message) && /No data was truncated/i.test(e.message),
  );
});

test("GB-001 global guard: the historical 20,000,000-byte global file limit still applies to v1 raw text and UTF-8", () => {
  assert.equal(MAX_GLOBAL_BACKUP_BYTES, 20_000_000);
  const tooManyChars = "x".repeat(MAX_GLOBAL_BACKUP_BYTES + 1);
  assert.throws(() => parseGlobalBackup(tooManyChars), /Backup too large/);
  // Unicode text whose JS length is below 20M but whose UTF-8 size is above.
  const unicodeOver = "é".repeat(10_000_001);
  assert.ok(unicodeOver.length < MAX_GLOBAL_BACKUP_BYTES);
  assert.ok(utf8Bytes(unicodeOver) > MAX_GLOBAL_BACKUP_BYTES);
  assert.throws(() => parseGlobalBackup(unicodeOver), /Backup too large/);
});
