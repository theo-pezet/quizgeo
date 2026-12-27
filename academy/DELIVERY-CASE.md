# The delivery case: one question, three labs

“Harbor & Pine offers free delivery from €50. Is it the right limit?” One decision, followed from a calculation by hand to the final advice.

| Step | Where | File |
|---|---|---|
| 1. Four orders by hand | Finance, mission `mission.delivery` | `content/mission-delivery.mjs` |
| 2. The 120 orders | Python project `harbor-pine-delivery` | `python/content/harbor-delivery.mjs` |
| 3. The calculator | ATLAS Module 9, `atlas.forms-case-delivery` | `atlas/case-curriculum.mjs` |
| 4. The advice | Finance, recommendation of the same mission | `content/mission-delivery.mjs` |

The path is shown in Missions (`DELIVERY_CASE` in `journey.mjs`). It has no storage and no score of its own.

The same ATLAS module has a second page, `forms-case-carrier` (three carriers, a guess, and the same question for half and twice the guess). It is not a step of the path.

## What links the steps

- The four results found by hand are the first test of the Python project.
- The file written by Python (`outputs/limits.json`) is the data of the ATLAS page, with the same names.
- `DELIVERY_ROWS` is the only copy of these figures. `delivery-case.test.mjs` calculates them again in cents, without Python; `test_python_delivery.py` compares them with what the model really writes in the Runner.
- The labs do not exchange the learner's own files: learner code never reads another lab's data. Each step gives the figures it needs, so a learner can start anywhere.

## Limits

- The case supposes that customers who leave are like those who stay. The mission says so, and asks for a test in the shop.
- The advice is assessed by the learner with a grid. It is never graded automatically.
- Published steps are frozen: Finance by the generator fingerprints, ATLAS by the fingerprint in `case.test.mjs`.
