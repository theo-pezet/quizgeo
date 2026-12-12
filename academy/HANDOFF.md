# Academy handoff — Finance engine

## Completed
- Standalone ES module `finance-engine.mjs` with seeded synthetic cases, validated inputs, five financial metrics, decimal parsing, two-decimal rounding and grading.
- `finance-engine.test.mjs`: 17 checks, including validation of 1,000 generated cases.
- All 17 checks passed in a JavaScript execution environment using the same function bodies committed to the repository. Both committed files were read back and matched the submitted text. The Node module test command itself has not yet been executed; no browser, Expo or CI tests were run.

## Reproduce locally
From repository root: `node academy/finance-engine.test.mjs`.

## Next
Build a standalone English desktop-first interface with explicit units, no answer choices, feedback only after a complete submission, separate first attempts and retries, local progress and versioned export. Ask learners to explain the budget decision; do not score open-ended reasoning as a verified skill yet. Test accessibility and browser behavior before deployment.

## Boundaries
No dependency changes, no main merge, no Cloudflare changes, no paid resources. Repository is public. Generated data are fictional; attribution is a simplified assumption, not causal incrementality. Cases can intentionally have negative gross profit. Numeric inputs accept a decimal dot or comma and up to two decimals, but no grouping separators. Do not equate gross profit less ads with net profit or paid-media CAC with blended CAC.

## Review request for Claude
Independently verify financial definitions, rounding edge cases, case realism, numeric input usability and the distinction between practice scores and demonstrated mastery. Review changes in `academy/finance-lab` before proposing a merge. Preserve the mobile application.
