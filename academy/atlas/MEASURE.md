# ATLAS Module 8: measure and improve

Seven exercises: recording events, asking for consent, measuring a form without keeping what people type (`form`), two uses with two answers (`purposes`), a funnel, an A/B split, then the report of an A/B test. `form` and `purposes` came later (D-169).

## How it works

- Same page contract (`atlas-js-forms@2`), Runner and storage as Module 7. The Runner did not change.
- The visitors are **shop code** (see `QUALITY.md`). It gives the learner `record(name, details)`, `readEvents()`, `onVisitor(show)` and `readVisits()`.
- Nothing is measured for real. `record()` adds a line to a list of the page. Nothing is sent, and no event holds personal data.
- The shop code holds raw facts, never the figures or the decision that the page should show.
- Data that the learner's first line may read is written inside the function that returns it, because the shop code comes after the learner's code.

## Limits

- The report uses a simple rule: enough visitors, then a difference of 2 points. It is not a statistical test. The lesson says so and names the Finance chapter that teaches one.
- The consent exercise teaches a behaviour, not the law. The lesson says so.

## Adding a version

Any change to a published exercise (text, tests, shop code) needs a new version: the fingerprints in `measure.test.mjs` are frozen once published.
