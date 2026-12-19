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
  autosaveMergeMs: 120000,
  stateChars: 4000000,
  backupBytes: 5000000,
});
