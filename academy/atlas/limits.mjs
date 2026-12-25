// ATLAS foundation limits. They apply to untrusted learner text before any
// parsing, evaluation or preview rendering. Small enough to keep the local
// prototype deterministic, large enough for the Module 0 activities.
export const ATLAS_LIMITS = Object.freeze({
  htmlChars: 20000,
  cssChars: 20000,
  htmlNodes: 400,
  attributesPerTag: 20,
  attributeChars: 200,
  cssRules: 100,
  cssDeclarationsPerRule: 20,
  cssSelectorChars: 200,
  cssValueChars: 200,
  allowedClassTokens: 8,
  hintsPerActivity: 3,
  // Persistence limits (IndexedDB, native backup and validation). The total
  // JSON state is bounded so one learner document stays small and exportable.
  drafts: 100,
  revisionsPerWork: 40,
  attempts: 5000,
  helpEvents: 5000,
  // JavaScript Module 2 persistence (atlas-js-persistence@1): code is bounded
  // like the editor limit; revisions/attempts/assistance share explicit caps
  // and the whole state remains bounded by stateBytes below.
  jsCodeChars: 12000,
  jsRevisionsPerWork: 40,
  jsAttempts: 5000,
  jsAssistanceEvents: 5000,
  autosaveMergeMs: 120000,
  // Both limits are measured in real UTF-8 bytes (not UTF-16 code units):
  // state is the stored JSON document, backup is the final indented JSON file.
  stateBytes: 4000000,
  // Above this size, saving first shortens old history to `historyWhenLarge`
  // entries per exercise. Well below stateBytes: the indented backup is up to
  // 1.5 times larger than the stored document and must stay under backupBytes.
  largeStateBytes: 2500000,
  historyWhenLarge: 10,
  // Still above this size: even less history, so the backup file stays possible.
  veryLargeStateBytes: 3200000,
  historyWhenVeryLarge: Object.freeze([5, 3]),
  // Legacy alias kept for existing callers; it is enforced in UTF-8 bytes.
  stateChars: 4000000,
  backupBytes: 5000000,
});
