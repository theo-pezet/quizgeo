# ATLAS Module 8: measure and improve

Nine exercises: recording events, asking for consent, measuring a form without keeping what people type (`form`), two uses with two answers (`purposes`), a funnel, an A/B split, the report of an A/B test, then the links of a campaign (`links`) and the sales of each source (`sources`, D-276). `form` and `purposes` came later (D-169), and `links` after them (D-213).

## How it works

- Same page contract (`atlas-js-forms@2`), Runner and storage as Module 7. The Runner did not change.
- The visitors are **shop code** (see `QUALITY.md`). It gives the learner `record(name, details)`, `readEvents()`, `onVisitor(show)` and `readVisits()`.
- Nothing is measured for real. `record()` adds a line to a list of the page. Nothing is sent, and no event holds personal data.
- The shop code holds raw facts, never the figures or the decision that the page should show.
- Data that the learner's first line may read is written inside the function that returns it, because the shop code comes after the learner's code.

## Limits

- The report uses a simple rule: enough visitors, then a difference of 2 points. It is not a statistical test. The lesson says so and names the Finance chapter that teaches one.
- `links`: a name is refused rather than repaired, and accents are refused too. The addresses are texts: nothing opens them, and the page shows them as text.
- The consent exercise teaches a behaviour, not the law. The lesson says so.

## Adding a version

Any change to a published exercise (text, tests, shop code) needs a new version: the fingerprints in `measure.test.mjs` are frozen once published.
