# ATLAS Module 6: quality, security and speed

Six exercises: writing checks, refusing bad data, safe links, private data, avoiding slow work, then an import desk that joins them.

## How it works

- Same page contract as Module 5 (`atlas-js-forms@2`), same Runner, same storage section. The Runner did not change.
- An exercise can carry **shop code** (`harness`). Academy adds it after the learner's code before sending the program, so the learner's line numbers stay right. It is shown on the page under "Code of the shop".
- The shop code holds no expected value and does not say which versions are right. Expected values stay in Academy, as in Modules 4 and 5.
- Only the learner's code is saved.
- An error inside the shop code is explained from the learner's side: a missing function, or a missing bracket at the end.

## Limits

- The learner's code and the shop code share one program. A learner who overwrites `shopLoads` can lie to the counter. The passport is a personal practice record, not a certificate, so this is accepted.
- `canOpen` is written by hand because the Runner has no `URL` object. The solution note tells the learner to use `URL` in a real project.
- "Slow" work is counted, never timed. A time limit would give a different result on each device.
- The email and card numbers are invented.

## Adding a version

Any change to a published exercise (text, tests, shop code) needs a new version: the fingerprints in `quality.test.mjs` are frozen once published.
