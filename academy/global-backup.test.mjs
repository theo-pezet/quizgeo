import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exportBundle, parseBackup } from "./backup.mjs";
import { load, key as FIN_KEY, prefKeys } from "./progress.mjs";
import { openPythonStore, exportBackup } from "./python/store.mjs";
import {
  FORMAT,
  VERSION,
  IMPORT_JOURNAL_KEY,
  PREFERENCES,
  buildGlobalBackup,
  parseGlobalBackup,
  previewGlobalImport,
  previewPythonImport,
  previewPreferences,
  readPreferences,
  readPreferenceRaw,
  validatePreferences,
  applyPreferences,
  readImportJournal,
  writeImportJournal,
  clearImportJournal,
  applyGlobalImport,
  mergeFinanceIntoState,
  pythonCounts,
  sha256Text,
  journalMatchesBackup,
  abandonImportJournal,
} from "./global-backup.mjs";

const FINANCE_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/finance-state-v3.json", import.meta.url), "utf8"));
const PYTHON_FIXTURE = JSON.parse(readFileSync(new URL("./tests/fixtures/recovery/python-workspace-v2.json", import.meta.url), "utf8"));
const AT = "2026-12-17T10:00:00.000Z";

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

function nativeFinance() {
  const raw = { [FIN_KEY]: JSON.stringify(FINANCE_FIXTURE["state"]), [prefKeys[0]]: FINANCE_FIXTURE.preferences.theme };
  return exportBundle(raw, FINANCE_FIXTURE["state"], AT);
}

function pythonMem(initialText) {
  const m = new Map();
  if (initialText !== undefined) m.set("skilltrail.python.v1", initialText);
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
}

function nativePython() {
  const s = openPythonStore(pythonMem());
  s.replace(structuredClone(PYTHON_FIXTURE.data));
  return exportBackup(s, AT);
}

function envelope() {
  return buildGlobalBackup({ finance: nativeFinance(), python: nativePython(), preferences: { theme: "dark", pythonEditor: "codemirror" }, exportedAt: AT });
}

const emptyFinanceState = () => load({}).state;
const emptyPythonData = () => ({ schema: "skilltrail.python", version: 2, exercises: {}, attempts: [], help: [], projects: {} });

test("global backup envelope is distinct, versioned, inventoried and round-trips", () => {
  const env = envelope();
  assert.equal(env.format, FORMAT);
  assert.equal(env.version, VERSION);
  assert.notEqual(env.format, "skilltrail.academy.backup");
  assert.equal(env.exportedAt, AT);
  assert.equal(env.product.name, "Skilltrail Academy");
  assert.deepEqual(Object.keys(env.sections).sort(), ["finance", "preferences", "python"]);
  assert.equal(env.sections.finance.version, 1);
  assert.equal(env.sections.python.version, 2);
  assert.equal(env.sections.preferences.version, 1);
  assert.equal(env.sections.preferences.data.theme, "dark");
  assert.equal(env.sections.preferences.data.pythonEditor, "codemirror");
  const inv = Object.fromEntries(env.inventory.map((x) => [x.section, x]));
  assert.equal(inv.finance.counts.attempts, FINANCE_FIXTURE.state.attempts.length);
  assert.equal(inv.finance.counts.games, FINANCE_FIXTURE.state.games.length);
  assert.equal(inv.python.counts.attempts, PYTHON_FIXTURE.data.attempts.length);
  assert.equal(inv.python.counts.projects, 1);
  assert.equal(inv.preferences.counts.keys, 2);
  const text = JSON.stringify(env);
  const parsed = parseGlobalBackup(text);
  assert.equal(parsed.format, FORMAT);
  assert.equal(parsed.python.counts.projects, 1);
  assert.equal(parsed.finance.counts.attempts, 2);
  assert.deepEqual(parsed.preferences, { theme: "dark", pythonEditor: "codemirror" });
  assert.equal(parsed.finance.unreadable.length, 0);
});

test("global parser validates structure, versions, sections, limits and formats", () => {
  const env = envelope();
  const text = JSON.stringify(env);
  assert.throws(() => parseGlobalBackup("nope"), /not valid JSON/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ format: "skilltrail.academy.backup", version: 1 })), /Finance-only backup/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ format: "skilltrail.python.backup", version: 2 })), /Python-only backup/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, format: "other" })), /not a Skilltrail global backup/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, version: 2 })), /Unsupported global backup version/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, exportedAt: "not a date" })), /Invalid global backup date/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, product: null })), /product information/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, inventory: "x" })), /inventory/);
  assert.throws(() => parseGlobalBackup(JSON.stringify({ ...env, sections: { ...env.sections, extra: {} } })), /Unsupported backup section: extra/);
  const missing = structuredClone(env);
  delete missing.sections.preferences;
  assert.throws(() => parseGlobalBackup(JSON.stringify(missing)), /Missing backup section: preferences/);
  const badFinance = structuredClone(env);
  badFinance.sections.finance.version = 99;
  assert.throws(() => parseGlobalBackup(JSON.stringify(badFinance)), /Unsupported Finance section version/);
  const badFinanceData = structuredClone(env);
  badFinanceData.sections.finance.data.raw = null;
  assert.throws(() => parseGlobalBackup(JSON.stringify(badFinanceData)), /Invalid Finance section/);
  const badPy = structuredClone(env);
  badPy.sections.python.version = 99;
  assert.throws(() => parseGlobalBackup(JSON.stringify(badPy)), /Unsupported Python section version/);
  const badPyData = structuredClone(env);
  badPyData.sections.python.data = { schema: "wrong" };
  assert.throws(() => parseGlobalBackup(JSON.stringify(badPyData)), /Invalid Python section/);
  const badPrefs = structuredClone(env);
  badPrefs.sections.preferences.data = { unknownPref: "x" };
  assert.throws(() => parseGlobalBackup(JSON.stringify(badPrefs)), /Unsupported preference/);
  const badPrefValue = structuredClone(env);
  badPrefValue.sections.preferences.data = { theme: "neon" };
  assert.throws(() => parseGlobalBackup(JSON.stringify(badPrefValue)), /Invalid value for preference/);
  assert.throws(() => parseGlobalBackup(text, { maxBytes: 100 }), /Backup too large/);
  assert.throws(() => buildGlobalBackup({ finance: null, python: nativePython() }), /Finance export is missing/);
  assert.throws(() => buildGlobalBackup({ finance: nativeFinance(), python: null }), /Python export is missing/);
});

test("global preview reports additions, duplicates, conflicts and session without mutating current data", () => {
  const env = envelope();
  const parsed = parseGlobalBackup(JSON.stringify(env));
  const current = {
    financeState: emptyFinanceState(),
    pythonData: emptyPythonData(),
    preferenceRaw: { theme: null, pythonEditor: null },
  };
  const snapshot = JSON.stringify(current);
  const preview = previewGlobalImport(parsed, current);
  assert.equal(JSON.stringify(current), snapshot, "preview must not mutate current data");
  assert.equal(preview.finance.added, parsed.finance.counts.attempts + parsed.finance.counts.helpEvents + parsed.finance.counts.notes + parsed.finance.counts.games);
  assert.equal(preview.finance.conflicts, 0);
  assert.equal(preview.finance.session, true);
  assert.equal(preview.python.revisions, PYTHON_FIXTURE.data.exercises["py0.ctr"].revisions.length + PYTHON_FIXTURE.data.exercises["py5.periods"].revisions.length + Object.values(PYTHON_FIXTURE.data.projects["recovery-project"].files).reduce((n, f) => n + f.revisions.length, 0));
  assert.equal(preview.python.attempts, PYTHON_FIXTURE.data.attempts.length);
  assert.equal(preview.python.help, PYTHON_FIXTURE.data.help.length);
  assert.deepEqual(preview.preferences.added.sort(), ["pythonEditor", "theme"]);
  assert.equal(preview.totals.conflicts, 0);

  // Re-import the same data into the merged state: nothing added, no conflicts.
  const financeMerged = emptyFinanceState();
  const f = mergeFinanceIntoState(financeMerged, parsed.finance.records, parsed.finance.session);
  assert.ok(f.report.added > 0);
  const mergedPython = previewPythonImport(emptyPythonData(), parsed.python.text).merged;
  const duplicatePreview = previewGlobalImport(parsed, {
    financeState: financeMerged,
    pythonData: mergedPython,
    preferenceRaw: { theme: "dark", pythonEditor: "codemirror" },
  });
  assert.equal(duplicatePreview.finance.added, 0);
  assert.equal(duplicatePreview.python.attempts, 0);
  assert.equal(duplicatePreview.python.revisions, 0);
  assert.equal(duplicatePreview.preferences.added.length, 0);
  assert.equal(duplicatePreview.totals.conflicts, 0);
  assert.ok(duplicatePreview.finance.duplicates >= 4);
  assert.ok(duplicatePreview.python.duplicates > 0);
});

test("global preview keeps current records and preferences on conflicts", () => {
  const env = envelope();
  const parsed = parseGlobalBackup(JSON.stringify(env));
  const mergedPython = previewPythonImport(emptyPythonData(), parsed.python.text).merged;
  mergedPython.exercises["py0.ctr"].revisions[0].code = "# current code kept\n";
  const mergedFinance = emptyFinanceState();
  mergeFinanceIntoState(mergedFinance, parsed.finance.records, parsed.finance.session);
  mergedFinance.notes[0] = { ...mergedFinance.notes[0], text: "Current Finance note kept" };
  const preview = previewGlobalImport(parsed, {
    financeState: mergedFinance,
    pythonData: mergedPython,
    preferenceRaw: { theme: "light", pythonEditor: null },
  });
  assert.ok(preview.finance.conflicts >= 1);
  assert.ok(preview.python.conflicts >= 1);
  assert.equal(preview.preferences.conflicts, 1);
  assert.ok(preview.conflicts.some((c) => c.section === "finance" && c.kind === "notes"));
  assert.ok(preview.conflicts.some((c) => c.section === "python" && c.kind === "revision"));
  assert.ok(preview.conflicts.some((c) => c.section === "preferences" && c.key === "theme"));
  assert.equal(preview.finance.added, 0);
  assert.equal(preview.python.attempts, 0);
  const freshPython = previewPythonImport(mergedPython, parsed.python.text);
  assert.equal(freshPython.merged.exercises["py0.ctr"].revisions[0].code, "# current code kept\n");
});

test("preferences adapter is additive, validates supported keys, and rolls back on write failure", () => {
  const storing = memory();
  assert.deepEqual(readPreferences(storing), {});
  assert.deepEqual(applyPreferences(storing, { theme: "dark" }).applied, ["theme"]);
  assert.equal(storing.getItem(PREFERENCES.theme.storageKey), "dark");
  const conflict = applyPreferences(storing, { theme: "light", pythonEditor: "codemirror" });
  assert.deepEqual(conflict.applied, ["pythonEditor"]);
  assert.deepEqual(conflict.conflicts, [{ kind: "preference", key: "theme", kept: "current" }]);
  assert.equal(storing.getItem(PREFERENCES.theme.storageKey), "dark");
  assert.deepEqual(readPreferenceRaw(storing), { theme: "dark", pythonEditor: "codemirror" });
  assert.throws(() => validatePreferences({ theme: "neon" }), /Invalid value/);
  assert.throws(() => validatePreferences({ other: "x" }), /Unsupported preference/);
  assert.throws(() => validatePreferences([]), /expected an object/);
  assert.throws(() => applyPreferences(null, { theme: "dark" }), /could not be read/);

  // First new write succeeds, second fails: the first new key is removed; no partial preference write.
  const faulty = memory({}, { failSet: (k) => k === PREFERENCES.pythonEditor.storageKey });
  assert.throws(() => applyPreferences(faulty, { theme: "dark", pythonEditor: "codemirror" }), /could not be saved/);
  assert.equal(faulty.getItem(PREFERENCES.pythonEditor.storageKey), null);
  assert.equal(faulty.getItem(PREFERENCES.theme.storageKey), null);
  assert.deepEqual(previewPreferences({ theme: null }, { theme: "dark" }), { added: ["theme"], duplicates: [], conflicts: [] });
});

function fakeParsed() {
  return { format: FORMAT, version: 1, exportedAt: AT, product: { name: "Skilltrail Academy" }, finance: {}, python: {}, preferences: {} };
}

test("import orchestration records a small journal, continues on partial failure, and clears only on success", async () => {
  const journalStorage = memory();
  const HASH = await sha256Text("orchestration backup");
  assert.match(HASH, /^[a-f0-9]{64}$/);
  const calls = [];
  const adapters = (fail = []) => ({
    applyFinance: () => {
      calls.push("finance");
      if (fail.includes("finance")) throw Error("Finance failed");
      return { ok: true, added: 2 };
    },
    applyPython: () => {
      calls.push("python");
      if (fail.includes("python")) return { ok: false, error: "Python failed" };
      return { ok: true, added: 3 };
    },
    applyPreferences: () => {
      calls.push("preferences");
      return { ok: true, added: 1 };
    },
  });
  let n = 0;
  const now = () => `2026-12-17T10:0${n++}:00.000Z`;
  const partial = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH, journalStorage, ...adapters(["python"]), now });
  assert.equal(partial.ok, false);
  assert.equal(partial.partial, true);
  assert.deepEqual(calls, ["finance", "python", "preferences"]);
  assert.equal(partial.results.finance.ok, true);
  assert.equal(partial.results.python.ok, false);
  assert.match(partial.results.python.error, /Python failed/);
  const kept = readImportJournal(journalStorage);
  assert.ok(kept);
  assert.equal(kept.format, "skilltrail.academy.global-import-journal");
  assert.equal(kept.backupSha256, HASH);
  assert.ok(journalMatchesBackup(kept, HASH));
  assert.equal(journalMatchesBackup(kept, await sha256Text("another file")), false);
  assert.deepEqual(kept.sections, { finance: "done", python: "failed", preferences: "done" });
  assert.equal(kept.state, "incomplete");
  const rawJournal = journalStorage.getItem(IMPORT_JOURNAL_KEY);
  assert.ok(rawJournal.length < 500, "journal stays small and does not copy backup data");
  assert.ok(!rawJournal.includes("Skilltrail Academy"));

  // Re-import with all adapters fixed: succeeds and clears the journal.
  const ok = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH, journalStorage, ...adapters([]), now });
  assert.equal(ok.ok, true);
  assert.equal(ok.partial, false);
  assert.equal(readImportJournal(journalStorage), null);

  // All sections failing is still explicit.
  const failed = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH, journalStorage, ...adapters(["finance", "python"]), now });
  assert.equal(failed.ok, false);
  assert.equal(failed.partial, true);
  const j = readImportJournal(journalStorage);
  assert.equal(j.sections.finance, "failed");
  assert.equal(j.sections.python, "failed");
});

test("DR-003: an interrupted journal is bound to the selected backup fingerprint and cannot be replaced silently", async () => {
  const journalStorage = memory();
  const HASH_A = await sha256Text('{"backup":"A"}');
  const HASH_B = await sha256Text('{"backup":"B"}');
  assert.notEqual(HASH_A, HASH_B);
  let calls = 0;
  const makeAdapters = (fail = []) => ({
    applyFinance: () => (calls++, { ok: !fail.includes("finance") }),
    applyPython: () => (calls++, { ok: !fail.includes("python"), error: fail.includes("python") ? "failed" : undefined }),
    applyPreferences: () => (calls++, { ok: true }),
  });
  const first = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH_A, journalStorage, ...makeAdapters(["python"]) });
  assert.equal(first.ok, false);
  const journalBefore = readImportJournal(journalStorage);
  assert.equal(journalBefore.backupSha256, HASH_A);
  const callsAfterFirst = calls;

  // A different file cannot replace the journal, even if its own sections would succeed.
  const other = await applyGlobalImport({ parsed: { ...fakeParsed(), exportedAt: "2026-12-18T00:00:00.000Z" }, backupSha256: HASH_B, journalStorage, ...makeAdapters([]) });
  assert.equal(other.ok, false);
  assert.equal(other.journalConflict, true);
  assert.match(other.error, /not the one named by the interrupted import/);
  assert.equal(calls, callsAfterFirst, "no adapter may run when the backup identity differs");
  assert.deepEqual(readImportJournal(journalStorage), journalBefore, "the previous journal must be kept untouched");

  // Missing fingerprint from an older caller is refused too.
  const noHash = await applyGlobalImport({ parsed: fakeParsed(), journalStorage, ...makeAdapters([]) });
  assert.equal(noHash.ok, false);
  assert.equal(noHash.journalConflict, true);
  assert.deepEqual(readImportJournal(journalStorage), journalBefore);

  // Older journals without a fingerprint are readable, but never auto-matched.
  const legacyStorage = memory();
  const legacy = { format: "skilltrail.academy.global-import-journal", version: 1, startedAt: AT, sections: { finance: "done", python: "failed", preferences: "done" } };
  writeImportJournal(legacyStorage, legacy);
  assert.deepEqual(readImportJournal(legacyStorage), legacy);
  assert.equal(journalMatchesBackup(legacy, HASH_A), false);
  const legacyAttempt = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH_A, journalStorage: legacyStorage, ...makeAdapters([]) });
  assert.equal(legacyAttempt.journalConflict, true);
  assert.deepEqual(readImportJournal(legacyStorage), legacy);

  // Explicit abandon clears only the notice; a new file can then start its own journal.
  assert.equal(abandonImportJournal(legacyStorage), true);
  assert.equal(readImportJournal(legacyStorage), null);
  const fresh = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH_B, journalStorage: legacyStorage, ...makeAdapters([]) });
  assert.equal(fresh.ok, true);
  assert.equal(readImportJournal(legacyStorage), null);

  // Resuming with the same fingerprint is allowed and replaces the incomplete notice.
  const resumed = await applyGlobalImport({ parsed: fakeParsed(), backupSha256: HASH_A, journalStorage, ...makeAdapters([]) });
  assert.equal(resumed.ok, true);
  assert.equal(readImportJournal(journalStorage), null);
});

test("DR-003: journal fingerprint validation rejects malformed hashes and accepts hashes matching the file", async () => {
  assert.equal((await sha256Text("abc")).length, 64);
  assert.match(await sha256Text("abc"), /^[a-f0-9]{64}$/);
  const okStorage = memory();
  const hash = await sha256Text("selected file");
  const j = { format: "skilltrail.academy.global-import-journal", version: 1, startedAt: AT, backupSha256: hash, sections: { finance: "pending", python: "pending", preferences: "pending" } };
  writeImportJournal(okStorage, j);
  assert.deepEqual(readImportJournal(okStorage), j);
  assert.equal(journalMatchesBackup(j, hash), true);
  const bad = memory({ [IMPORT_JOURNAL_KEY]: JSON.stringify({ ...j, backupSha256: "not-a-sha" }) });
  assert.equal(readImportJournal(bad), null);
  assert.throws(() => writeImportJournal(memory({}), { ...j, backupSha256: "x" }), /invalid backup fingerprint/);
  const legacyNull = memory({});
  writeImportJournal(legacyNull, { ...j, backupSha256: null });
  assert.equal(readImportJournal(legacyNull).backupSha256, null);
  assert.equal(journalMatchesBackup(readImportJournal(legacyNull), hash), false);
});

test("import refuses to start when the recovery journal cannot be written or is corrupt", async () => {
  let called = 0;
  const adapter = () => {
    called++;
    return { ok: true };
  };
  const full = memory({}, { failSet: (k) => k === IMPORT_JOURNAL_KEY });
  const r = await applyGlobalImport({
    parsed: fakeParsed(),
    journalStorage: full,
    applyFinance: adapter,
    applyPython: adapter,
    applyPreferences: adapter,
  });
  assert.equal(r.ok, false);
  assert.equal(r.partial, false);
  assert.equal(called, 0);
  assert.match(r.error, /Could not record the import recovery journal; nothing was changed/);
  assert.equal(readImportJournal(full), null);

  const corrupt = memory({ [IMPORT_JOURNAL_KEY]: "{bad" });
  assert.equal(readImportJournal(corrupt), null);
  assert.throws(() => writeImportJournal(null, { format: "x" }), /Could not write the import recovery journal/);
  const j = { format: "skilltrail.academy.global-import-journal", version: 1, startedAt: AT, sections: { finance: "done", python: "pending", preferences: "pending" } };
  const jstore = memory({});
  writeImportJournal(jstore, j);
  assert.deepEqual(readImportJournal(jstore), j);
  assert.equal(clearImportJournal(jstore), true);
  assert.equal(readImportJournal(jstore), null);
  assert.equal(clearImportJournal(corrupt), true);
});

test("storage failure edges: unreadable Finance parts, unreadable preferences, silent journal corruption and journal clear failure", async () => {
  // A structurally valid Finance backup may carry unreadable saved bytes; they are reported, not imported.
  const brokenFinance = exportBundle({ [FIN_KEY]: "{broken" }, null, AT);
  const brokenEnv = buildGlobalBackup({ finance: brokenFinance, python: nativePython(), preferences: {}, exportedAt: AT });
  const brokenParsed = parseGlobalBackup(JSON.stringify(brokenEnv));
  assert.deepEqual(brokenParsed.finance.unreadable, [FIN_KEY]);
  const brokenPreview = previewGlobalImport(brokenParsed, { financeState: emptyFinanceState(), pythonData: emptyPythonData(), preferenceRaw: {} });
  assert.equal(brokenPreview.finance.unreadable, 1);
  assert.equal(brokenPreview.finance.added, 0);

  assert.throws(() => applyPreferences({ getItem() { throw Error("denied"); } }, { theme: "dark" }), /could not be read/);
  const deniedRead = { getItem() { throw Error("denied"); } };
  assert.throws(() => readPreferenceRaw(deniedRead), /unavailable/);
  assert.throws(() => readPreferences(deniedRead), /unavailable/);

  // setItem that silently stores truncated text: journal verification refuses it before any adapter runs.
  const corrupting = memory();
  const realSet = corrupting.setItem;
  corrupting.setItem = (k, v) => realSet(k, String(v).slice(0, -1));
  let called = 0;
  const adapter = () => {
    called++;
    return { ok: true };
  };
  assert.throws(() => writeImportJournal(corrupting, { format: "x" }), /Could not write the import recovery journal/);
  const aborted = await applyGlobalImport({ parsed: fakeParsed(), journalStorage: corrupting, applyFinance: adapter, applyPython: adapter, applyPreferences: adapter });
  assert.equal(aborted.ok, false);
  assert.equal(called, 0);
  assert.match(aborted.error, /nothing was changed/);

  // All sections imported, but the recovery notice cannot be removed: success is reported with an explicit warning.
  const noRemove = memory({}, { failRemove: true });
  const ok = await applyGlobalImport({ parsed: fakeParsed(), journalStorage: noRemove, applyFinance: adapter, applyPython: adapter, applyPreferences: adapter });
  assert.equal(ok.ok, true);
  assert.ok(ok.journal);
  assert.match(ok.journalError, /could not be cleared/);
  assert.equal(readImportJournal(noRemove).state, "in_progress");
});

test("Python counts helper reports exercises, revisions, attempts, help and projects", () => {
  const counts = pythonCounts(PYTHON_FIXTURE.data);
  assert.equal(counts.attempts, PYTHON_FIXTURE.data.attempts.length);
  assert.equal(counts.help, PYTHON_FIXTURE.data.help.length);
  assert.equal(counts.projects, 1);
  assert.equal(counts.projectFiles, Object.keys(PYTHON_FIXTURE.data.projects["recovery-project"].files).length);
  assert.ok(counts.exerciseRevisions >= 3);
  assert.ok(counts.projectFileRevisions >= 6);
});
