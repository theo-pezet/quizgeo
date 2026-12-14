# Finance & Marketing Analytics — programme notes (Summit, 14 Dec 2026)

For review by ChatGPT and Théo. What exists, how it is built, and Claude's opinions on the questions asked.

## 1. What is available (after Summit phase 2)

| Chapter | Lessons available | Exercises | Concept questions |
|---|---|---|---|
| 1 Mathematical Foundations | Fractions and ratios · Percentages · Percentage change · Percentage points · Simple and weighted averages · Reading data and charts | 14 generators | 18 |
| 2 Business Finance | Revenue · COGS · Gross profit · Gross margin rate · Markup · Fixed and variable costs · Contribution margin · Break-even point · Case: one month of a shop · Working in a spreadsheet | 29 generators (3 spreadsheet) | 31 |
| 3 Acquisition Economics | Impressions, clicks and conversions · CPM, CPC and CPA · CAC (workspace) · Paid-media and blended CAC · ROAS and MER · First-order profitability · Attributed vs incremental performance | 17 generators (1 simulated) | 21 |
| 4–9 | Planned (titles and summaries shown, marked "Planned") | | |

Each lesson: plain-English explanation, formula, worked example (shown on demand), frequent mistakes, a bank of concept questions that need no calculation, levelled exercises with three progressive hints, a correction with the real figures and a diagnosis of typical mistakes, and a professional interpretation. Practised skills come back in **Reviews**.

## 2. Content review and sources

- Written by Claude. **Arithmetic is machine-checked** (`content.test.mjs`): every generator recomputed by an independent formula on 300 seeds, every worked example recomputed, corrections always show the expected value, 18 typical mistakes each get a specific diagnosis.
- **Not yet reviewed by a human teacher or accountant.** Definitions follow standard management-accounting usage (revenue net of returns and discounts and excluding VAT; COGS including inbound freight and product packaging; gross margin on revenue; markup on cost; contribution after variable costs; break-even = fixed costs ÷ contribution). ChatGPT's review of wording and pedagogy is requested.
- Acquisition definitions follow common platform usage: CTR = clicks ÷ impressions, average CPC = cost ÷ clicks (Google Ads help: https://support.google.com/google-ads/answer/1722084); MER = total revenue ÷ total marketing spend (e.g. https://www.shopify.com/blog/marketing-efficiency-ratio), noting that some tools publish the inverse (https://www.triplewhale.com/blog/marketing-efficiency-ratio.md). Where usage varies (blended CAC, MER), the lesson states the convention used.
- Only one external fact is used: the standard VAT rate of 20% in mainland France (Code général des impôts, art. 278 — https://bofip.impots.gouv.fr/doctrine/pgp/1376-PGP ; https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mes-autres-impots-et-taxes/tva-quels-sont-les-taux-de-votre-quotidien).
- All other figures are fictional and labelled as such. Simulator cases say they come from teaching assumptions.

## 3. Opinions requested

### Chapter split
Agreed overall, with four suggestions:
1. **Split "campaign profitability" across chapters 3 and 4.** First-order payback (CAC vs contribution per order) belongs in chapter 3; LTV-to-CAC needs retention and belongs in chapter 4. Otherwise chapter 3 ends on a question it cannot answer.
2. **Bring a short "attributed vs incremental" lesson into chapter 3.** The CAC Deep work case already depends on it; waiting for chapter 8 leaves a gap. Chapter 8 can keep advanced attribution models.
3. **Add "Fixed vs variable costs" at the start of chapter 2's second half** (before contribution). It is implicit today in the contribution lesson; making it explicit eases break-even.
4. **Statistics before experimentation** is right (6 → 7). Chapter 5 (budgeting) could come after chapter 4 as planned: forecasting needs retention curves.

### Prerequisites
Recommendations, never locks: the brief says nobody should be blocked, and adults arrive with uneven backgrounds. Prerequisites are data (`prerequisites: [lessonId]`), checked by tests (they exist and come earlier in the programme) and shown as "Builds on: …". Next step proposed: show "you have not practised X yet" softly on a lesson, from the passport, rather than gating.

### Lesson data structure
Lessons are **ES modules exporting plain objects** (not JSON files). Reasons: they load from `file://` without fetch (the single-file preview depends on it), allow comments, and are type-checked by the content tests. Trade-off: editing needs a code editor. If non-developers write content later, switch to JSON with a schema and a build step that produces these modules — the interface would not change. Every exercise field maps to a skill (`skillOf`); a skill is credited only through those fields, so the passport cannot show skills nobody evaluated.

### Generating mathematical exercises
Seeded generators, one per exercise type and version (`math.percent-of@1`):
- numbers drawn from ranges chosen so that level 1 gives clean intermediate results and level 3 realistic ones;
- each returns its raw numbers so tests recompute answers independently;
- hints and corrections are built from the same numbers, so they can never disagree with the answer;
- typical-mistake diagnoses are functions of the raw numbers (e.g. "divided by the new value");
- a generator is never edited in place: a new version is added, and attempts keep the figures shown (snapshot).
Next: a review queue that picks, per skill, a generator the learner has not seen for a few days (feeds "Retained over time"), and banks of several quick checks per lesson so recall can be re-tested on different questions.

### A teaching spreadsheet (future)
Worth doing, in two steps:
1. **Formula exercises in a tiny grid** (no framework): a small table of figures; the learner types a formula with cell references (`=B2/B3`), graded by evaluating it on the shown figures *and* on hidden variants, which checks the method, not just the number. Supports `+ − × ÷`, parentheses, `SUM`, `AVERAGE`, `ROUND`. Typed formulas count as **apply**; a pre-filled template counts as a worked example (guided), consistent with the evidence policy.
2. **Export / import CSV** of exercises for learners who want a real spreadsheet; work done outside is not recorded as evidence.
Risks: scope creep (a spreadsheet engine is a product in itself) and accessibility of grids. Keep it to one grid component with keyboard navigation and a text alternative.

## 4. Known limits

- Quick checks have a single question each: answering it again later counts as a retry, so recall cannot reach "Retained over time" yet (needs question banks).
- Exercises are opened (and timed) as soon as the Practice tab shows them; skipping is free but recorded as a new case.
- Safari and Firefox not tested here (Chromium only); screen readers not tested.
- Lessons are in English only, as required.

## 5. Summit phase 2 — opinion on the four lots

- **Order.** Done as A → C → B → D (ChatGPT proposed A → B → C → D). Reviews needed A's question banks and were small; building them before B meant the acquisition lessons were written with banks and reviews from the start. The spreadsheet, the most self-contained and the riskiest in scope, came last.
- **Feasibility.** All four are delivered in a first usable version. The parts I would deepen next, in this order: (1) Customer Economics, because first-order profitability now ends on the LTV question; (2) a second question per *skill* rather than per lesson in some banks (a few skills have only one recall question, so recall durability is reachable but on few cases); (3) CSV export and "fill down" in the sheet; (4) an income statement lesson.
- **Simpler alternatives considered and rejected.** Reviews could have been stored as a queue in the save; computing them from facts avoids a new format and migrations. The spreadsheet could have accepted any number typed in a cell; requiring a formula and checking hidden variants is what makes it a skill, not a calculator.
- **Pedagogical risk to watch.** Opening a lesson counts as a reference for 30 minutes (policy v2), so first practice right after reading is rarely "on your own". Reviews are the intended path to independent evidence; the interface says so. If learners find this discouraging, the window can be shortened without touching data.
