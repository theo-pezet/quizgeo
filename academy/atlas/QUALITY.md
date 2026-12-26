# ATLAS Module 6: quality, security and speed

Thirteen exercises: writing checks, refusing bad data, safe links, private data, avoiding slow work, checking a function that may damage its list (`lists`), choosing the page after signing in (`back`), then an import desk. `lists` and `back` give a second exercise to two skills (D-167). `reviews` escapes the words of a customer, and `basket` keeps a basket in a simulated `localStorage` (D-262); `draft` brings a review back (D-271); `site` refuses addresses that run code (D-275).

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

`online` (D-285) checks the links of a whole site before it goes online: wrong folder, capital letters, address of one's own disk. The site is a list of names: no file is read and nothing is sent.
