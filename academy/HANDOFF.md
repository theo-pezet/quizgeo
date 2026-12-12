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

## UI implementation — 2026-12-12
- Added `academy/index.html` with responsive English UI, native browser modules, mission form, deterministic feedback, independent vs assisted attempts, local progress, per-metric practice accuracy, recommendation notes, and versioned JSON export.
- Read-back equality verified. Static checks: unique HTML IDs, all literal DOM ID references present, engine import present, no external scripts. Browser execution not yet verified (local environment cannot resolve GitHub). No CI or deployment performed.
- Run from a checked-out branch: `python -m http.server 8000` from repository root; open http://localhost:8000/academy/ . Do not use file:// because the ES module import requires HTTP.
- Next acceptance tests: empty/invalid input, correct and wrong submission, duplicate submit, retry classification, new case, reload persistence, JSON export, keyboard navigation, narrow viewport, blocked storage, malformed stored data. Review storage recovery and cross-tab conflicts before treating progress as reliable. Strategic text is saved locally, not evaluated.
- No production changes, no merge, no additional dependencies or paid resources. Browser prototype remains experimental.
