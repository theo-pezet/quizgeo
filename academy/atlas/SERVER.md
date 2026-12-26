# ATLAS Module 7: talk to a server

Six exercises: waiting and failures, trying again, sending an order once, ignoring late answers, keeping answers (`remember`, D-169), then a product page that joins them.

## How it works

- Same page contract (`atlas-js-forms@2`), Runner and storage as Module 6. The Runner did not change.
- The server is **shop code** (see `QUALITY.md`). It gives the learner `askServer(path, answer)`, `sendOrder(order, answer)` and `newKey()`.
- Nothing is sent. Each request waits in a list until someone presses “An answer arrives”. So the tests choose the order and the failures, and the result is the same every time.
- The shop code holds the server's data, never the text that the page should show.
- Shop variables that the learner's code needs before the shop code runs use `var` without a value. Function declarations are available from the start.

## Limits

- Learners do not write `fetch`, promises or `await`: the Runner refuses them. The first solution note shows the real equivalent.
- The learner's code shares one program with the shop code, and could change the counter. The passport is a personal practice record, not a certificate.

## Adding a version

Any change to a published exercise (text, tests, shop code) needs a new version: the fingerprints in `server.test.mjs` are frozen once published.
