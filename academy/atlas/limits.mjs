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
});
