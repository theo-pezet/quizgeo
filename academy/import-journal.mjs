// Recovery journal storage helpers shared by the shell fallback page and the
// full global backup module (kept free of heavy content imports).
const isRecord = (x) => Boolean(x) && typeof x === "object" && !Array.isArray(x);
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const SHA256_RE = /^[a-f0-9]{64}$/;
const JOURNAL_STATES = ["pending", "running", "done", "failed"];
export const VERSION_V1 = 1;
export const VERSION_V2 = 2;
export const V1_SECTIONS = Object.freeze(["finance", "python", "preferences"]);
export const V2_SECTIONS = Object.freeze(["finance", "python", "atlas", "preferences"]);
export const IMPORT_JOURNAL_KEY = "skilltrail.academy.global-import.journal";
export const JOURNAL_FORMAT = "skilltrail.academy.global-import-journal";
export const JOURNAL_VERSION = 1;
export const JOURNAL_VERSION_V2 = 2;
function journalSectionsForVersion(version) {
  return version === VERSION_V2 ? V2_SECTIONS : V1_SECTIONS;
}
function validJournalSections(sections, version) {
  if (!isRecord(sections)) return false;
  const names = journalSectionsForVersion(version);
  if (version === VERSION_V2) {
    const keys = Object.keys(sections);
    if (keys.length !== names.length || names.some((n) => !has(sections, n))) return false;
  }
  for (const name of names) if (!JOURNAL_STATES.includes(sections[name])) return false;
  return true;
}

export function readImportJournal(storage) {
  try {
    const raw = storage?.getItem(IMPORT_JOURNAL_KEY);
    if (!raw) return null;
    const j = JSON.parse(raw);
    if (!isRecord(j) || j.format !== JOURNAL_FORMAT || ![JOURNAL_VERSION, JOURNAL_VERSION_V2].includes(j.version)) return null;
    if (j.backupSha256 !== undefined && j.backupSha256 !== null && (typeof j.backupSha256 !== "string" || !SHA256_RE.test(j.backupSha256))) return null;
    if (!isRecord(j.sections)) return null;
    if (j.version === JOURNAL_VERSION_V2) {
      if (!validJournalSections(j.sections, VERSION_V2)) return null;
      if (j.backupVersion !== undefined && j.backupVersion !== VERSION_V2) return null;
    } else {
      for (const name of V1_SECTIONS) if (!JOURNAL_STATES.includes(j.sections[name])) return null;
    }
    return j;
  } catch {
    return null;
  }
}

// True only when the journal names the same selected file content. Older
// journals without a fingerprint never match automatically.
export function journalMatchesBackup(journal, backupSha256) {
  return Boolean(journal?.backupSha256 && backupSha256 && journal.backupSha256 === backupSha256);
}

export function writeImportJournal(storage, journal) {
  let text;
  try {
    if (!storage) throw Error("storage unavailable");
    if (!isRecord(journal) || journal.format !== JOURNAL_FORMAT || ![JOURNAL_VERSION, JOURNAL_VERSION_V2].includes(journal.version)) throw Error("invalid journal format or version");
    if (!validJournalSections(journal.sections, journal.version === JOURNAL_VERSION_V2 ? VERSION_V2 : VERSION_V1)) throw Error("invalid journal sections");
    if (journal.backupSha256 !== undefined && journal.backupSha256 !== null && (typeof journal.backupSha256 !== "string" || !SHA256_RE.test(journal.backupSha256))) throw Error("invalid backup fingerprint");
    text = JSON.stringify(journal);
    storage.setItem(IMPORT_JOURNAL_KEY, text);
    if (storage.getItem(IMPORT_JOURNAL_KEY) !== text) throw Error("write was not confirmed");
  } catch (e) {
    throw Error("Could not write the import recovery journal (" + (e?.message ?? e) + ").");
  }
}

export function clearImportJournal(storage) {
  try {
    storage?.removeItem?.(IMPORT_JOURNAL_KEY);
    return true;
  } catch {
    return false;
  }
}

// Explicit user action: forget the recovery notice only. Imported data are
// never touched.
export function abandonImportJournal(storage) {
  return clearImportJournal(storage);
}

