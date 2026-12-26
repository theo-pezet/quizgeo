# Finance & Marketing Analytics — programme notes (Summit, 14 Dec 2026)

For review by ChatGPT and Théo. What exists, how it is built, and Claude's opinions on the questions asked.

## 1. What is available (after Summit phase 4, slice 2)

| Chapter | Lessons available | Exercises | Concept questions |
|---|---|---|---|
| 1 Mathematical Foundations | Fractions and ratios · Percentages · Percentage change · Percentage points · Simple and weighted averages · Reading data and charts | 14 generators | 18 |
| 2 Business Finance | Revenue · COGS · Gross profit · Gross margin rate · Markup · Fixed and variable costs · Contribution margin · Break-even point · Case: one month of a shop · Your first formulas · Working in a spreadsheet · Totals by category (SUMIF, COUNTIF) · Bring a value from another table (XLOOKUP, VLOOKUP) · Check a sheet before you trust it · Build the Monday report | 44 generators (18 spreadsheet) | 60 |
| 3 Acquisition Economics | Impressions, clicks and conversions · CPM, CPC and CPA · CAC (workspace) · Paid-media and blended CAC · ROAS and MER · First-order profitability · Attributed vs incremental performance | 17 generators (1 simulated) | 18 |
| 4 Customer Economics | Customers, orders and revenue · Repeat purchase, retention and churn · Reading a cohort table · Customer lifetime value (LTV, with an interactive demo) · LTV/CAC and payback period · Subscriptions: churn and lifetime | 17 generators (6 from the cohort model) | 24 |
| 5 Budgeting & Forecasting | The income statement · Operating profit and margin · Building a marketing budget · Forecasting revenue · Forecasting costs · Actual vs budget · Allocating a budget · Marginal returns on advertising (interactive demo) · Scenario analysis · Sensitivity analysis · Introduction to cash flow — plus the professional mission **Quarterly Marketing Budget Review** | 23 generators (4 spreadsheet models, 3 from the forecast model) + 4 mission steps | 44 |
| 6 Applied Statistics | Mean, median and mode · Quartiles and percentiles · Variance and standard deviation · Population vs sample · Outliers and shape · Probability, conditional probability and independence · Binomial · Normal · Sampling, selection bias and the law of large numbers · Standard error · Confidence intervals · Correlation and causation — five interactive demos | 24 generators + 2 spreadsheet exercises | 48 |
| 7 Marketing Experimentation | Designing an experiment · Primary metrics, guardrails and lift · Hypotheses, MDE and stopping rules · Significance, p-values and errors · The z-test and the Newcombe interval · Power and sample size · Fisher's exact test · Statistical vs business significance · Peeking and multiple comparisons · Sample ratio mismatch and other biases · Holdouts and incrementality — plus the mission **Experimentation Review**; four demos | 22 generators + 4 mission steps | 44 |
| 8–9 | Planned (titles and summaries shown, marked "Planned") | | |

Each lesson: plain-English explanation, formula, worked example (shown on demand), frequent mistakes, a bank of concept questions that need no calculation, levelled exercises with three progressive hints, a correction with the real figures and a diagnosis of typical mistakes, and a professional interpretation. Practised skills come back in **Reviews**.

## 2. Content review and sources

- Written by Claude. **Arithmetic is machine-checked** (`content.test.mjs`): every generator recomputed by an independent formula on 300 seeds, every worked example recomputed, corrections always show the expected value, 18 typical mistakes each get a specific diagnosis.
- **Not yet reviewed by a human teacher or accountant.** Definitions follow standard management-accounting usage (revenue net of returns and discounts and excluding VAT; COGS including inbound freight and product packaging; gross margin on revenue; markup on cost; contribution after variable costs; break-even = fixed costs ÷ contribution). ChatGPT's review of wording and pedagogy is requested.
- Acquisition definitions follow common platform usage: CTR = clicks ÷ impressions, average CPC = cost ÷ clicks (Google Ads help: https://support.google.com/google-ads/answer/1722084); MER = total revenue ÷ total marketing spend (e.g. https://www.shopify.com/blog/marketing-efficiency-ratio), noting that some tools publish the inverse (https://www.triplewhale.com/blog/marketing-efficiency-ratio.md). Where usage varies (blended CAC, MER), the lesson states the convention used.
- Only one external fact is used: the standard VAT rate of 20% in mainland France (Code général des impôts, art. 278 — https://bofip.impots.gouv.fr/doctrine/pgp/1376-PGP ; https://www.economie.gouv.fr/particuliers/impots-et-fiscalite/gerer-mes-autres-impots-et-taxes/tva-quels-sont-les-taux-de-votre-quotidien).
- The lesson on promotions names one rule: the “before” price is the lowest one of the last 30 days (Directive 98/6/EC, article 6a, added by Directive (EU) 2019/2161 — https://eur-lex.europa.eu/eli/dir/2019/2161/oj). Checked on 26 December 2026 through a web search that quoted the consolidated directive (https://eur-lex.europa.eu/eli/dir/1998/6/2022-05-28/eng). Member States may set other rules for goods that expire quickly, for products on sale for less than 30 days and for reductions that grow step by step: the lesson says to ask.
- The lesson on e-mail says that openings are not reliable, because some mail programs load pictures before anyone reads (Mail Privacy Protection in Apple Mail). Checked on 26 December 2026 through a web search that quoted e-mail providers, for example https://docs.sendgrid.com/for-developers/tracking-events/understanding-apple-mail-privacy-protection-and-open-events. Apple's own page was not found by that search.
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

## 6. Summit phase 3 — Customer Economics (slice 1)

### What was built
- **Six lessons** (above), 17 generators, 24 concept questions (every question-tested skill has at least two), 20 new skills (`customer.*`, registry v6).
- **Cohort model** `sim/cohort.mjs` (COHORT_VERSION 1), separate from the one-month simulator (SIM_VERSION 1 untouched). It takes the shop's first-order value and contribution rate from the existing archetypes and adds repeat-purchase assumptions: the share of a cohort ordering in month *m* is `firstReturn × m^−decay` (a fading power curve), repeat orders at a ratio of the first order value. Expected values only (no sampling noise), horizon up to 24 months. A subscription archetype (constant monthly churn) is prepared and used by one exercise.
- **Contrasted cases are built deliberately** with overrides rather than hoped for from random draws: a cohort that loses money on the first order and pays back in month *n*; a discount cohort that looks better in month 1 and worse by month 6; a plan built on optimistic retention whose real cohort does not pay back; a subscription whose payback is later once churn is counted. Tests assert each contrast on 300 seeds.
- **Interactive demo** in the LTV lesson: five sliders (order value, contribution rate, month-1 return rate, fade speed, CAC) update the first-order result, 12- and 24-month contribution LTV, LTV/CAC and payback month, with a cumulative-contribution curve against the CAC. Usable without any calculation; **nothing is recorded** (tested).
- **Tables and line charts** in exercises (y axis from zero, text alternative listing every value, legend not relying on colour alone). Simulated items carry a visible "Simulated data" tag and say so in their first sentence.

### Content choices and sources
- **Customers ≠ orders ≠ revenue ≠ contribution** is the spine of the chapter: AOV per order, frequency per customer and period, revenue per customer = AOV × frequency, contribution per customer = revenue per customer × contribution rate.
- **Retention** is measured on the customers present at the start (new customers removed), churn = 1 − retention; churn compounds ((1 − c)^n).
- **LTV is always stated with a horizon and as an estimate.** The chapter computes revenue LTV and contribution LTV, and only contribution LTV is compared with CAC. Months beyond the observed cohort are called a forecast.
- **LTV/CAC = 3 is presented as a rule of thumb, never as a rule**: the lessons and the quick checks say the right level depends on payback, cash, fixed costs and how reliable the LTV is. Practitioners criticise the single ratio for hiding channel differences and cash timing and recommend tracking payback alongside it (Jason Cohen, https://longform.asmartbear.com/ltv/ ; Tomasz Tunguz, https://tomtunguz.com/challenge-of-cac-ltv/ ; RevenueCat, https://www.revenuecat.com/blog/growth/ltv-cac-subscription-apps-alternatives ; Search Engine Land, https://searchengineland.com/ltvcac-explained-why-you-shouldnt-rely-on-this-kpi-450478). The lab follows that line.
- **Subscription vs e-commerce**: the 1 ÷ churn lifetime is taught only for subscriptions, with its constant-churn assumption stated. For online shops (no observable cancellation) LTV comes from cohorts over a horizon. This is the contractual / non-contractual distinction of the CLV literature (Fader & Hardie, "How to project customer retention", 2007, https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Fader_hardie_jim_07.pdf ; Fader, Hardie & Shang, Marketing Science 2010, https://faculty.wharton.upenn.edu/wp-content/uploads/2012/04/Fader_et_al_mksc_10.pdf).
- **Simple before probabilistic**: no discounting and no BG/NBD-type model in this chapter; both are named as "later" in the lesson text.
- All cohort figures are teaching assumptions, not sector statistics, and say so.

### Opinions requested

**LTV definition and modelling.** One definition in the lab: *expected contribution per acquired customer over a stated horizon, before fixed costs and without discounting.* Revenue LTV is taught only to show why it must not be compared with CAC. I would not teach a "lifetime" LTV for e-commerce at all at this level: the horizon is what makes the number checkable. Discounting belongs in Executive Decision-Making (with cost of capital); probabilistic models (BG/NBD, Pareto/NBD) in Advanced Analytics, as an explanation of why the simple curve over- or underestimates, not as a formula to compute by hand.

**Cohort architecture.** A cohort model separate from the monthly simulator, deterministic and expected-value only, was the smallest thing that makes cohort tables, retention curves, payback and contrasts possible without touching the published simulator. Reasons: (1) the published `finance@2` cases stay byte-identical; (2) exercises need exact, reproducible figures that a learner can recompute from the table; (3) noise is a statistics topic and should arrive with chapter 6, where the same model can sample cohorts of 40 vs 4,000 customers to show why small cohorts mislead. Answers are computed from the rounded figures displayed, never from hidden precision.

**Retention hypotheses.** Power-law fading (`firstReturn × m^−decay`) rather than constant churn for shops, because e-commerce repeat curves typically drop fast then flatten; constant churn would teach the subscription intuition in the wrong place. Ranges per archetype are plausible-looking teaching values, not benchmarks; with default draws most cohorts recover CAC on the first order (attributed paid-media CAC is often below first-order contribution in these archetypes), which is why the payback and "optimistic retention" exercises set their CAC and retention explicitly. I would rather keep these overrides visible in the generator than tune the archetypes until random cases happen to be interesting.

**E-commerce → subscription transition.** Taught as a contrast at the end of the chapter, not as a second track: same vocabulary (cohort, contribution, CAC, payback), one different assumption (cancellation is observed). The subscription archetype is prepared in the model (price, contribution rate, churn) so that a later "subscription box" case can reuse every exercise type. A full subscription track (MRR, expansion, net revenue retention) would be a chapter of its own and is not needed for a marketing analyst profile now.

**Phase split.** Slice 1 (review fixes + Customer Economics) and slice 2 (Budgeting & Forecasting + spreadsheet enrichment) is the right order: forecasting a marketing budget needs cohort revenue curves, and the spreadsheet's next features (absolute references, fill-down, CSV export) are most useful for exactly those cohort and forecast tables.

**Future multi-period simulator.** Recommended shape: a new `SIM_VERSION 2` that composes the existing one-month model with the cohort model — each month acquires a cohort (from spend and CAC), every earlier cohort contributes repeat orders, and the P&L adds them up. That gives "revenue this month = new + returning" for free and makes budgeting cases honest (cutting acquisition lowers revenue for months, not just this month). Keep v1 and its generators frozen; add sampling noise only behind an explicit option used by the statistics chapter.

### Known limits (this slice)
- The cohort model has no seasonality, no discounting and no noise.
- Payback is shown in whole months (cumulative contribution at the end of each month).
- The demo is a model to explore assumptions, not evidence of competence; it is not recorded.
- Not reviewed by a human teacher; the wording review by ChatGPT is requested, in particular for the LTV and LTV/CAC lessons.

## 7. Summit phase 3, slice 2 — Budgeting & Forecasting, spreadsheet, first mission

### Review observations (reproduced first)
- **`repeatRate` in the cohort model** assumed independent monthly purchases. Agreed. With 15% of a cohort ordering every month, independence gives 83% repeat buyers over 11 months. A mixed cohort with the same average (half buying at 30%, half never) gives 49%. The field is renamed `repeatRateIfIndependent` and documented as an upper bound. No exercise used it, so no published generator changed. The cohort lesson gains a "frequent mistake" on building a repeat rate from monthly shares.
- **Reviews and the CAC workspace.** One skill had no review at all: `finance.gross-profit-less-ads.apply`, evaluated only in Professional mode. That skill is now reviewed in the workspace, on a case not answered before, so it never counts as a retry. Two other skills of the registry are never evaluated (`finance.paid-media-cac.interpret`, `finance.ad-budget.decide`), so they correctly have no review.
- **`spacedSuccesses()`** counted the same case solved twice, a week apart, as two successes. Now only a case not already counted can count again.

### Content choices and sources
- **Profit lines.** Revenue, gross profit, contribution, operating profit, net profit and cash are separate lines, with a lesson on each boundary. The order of the income statement follows standard management-accounting usage. The lesson says that marketing sits on different lines in different companies, and asks the learner to say where.
- **Forecasts** label history, assumptions and results, and are called conditional, never predictions. There are two methods: a trend (compound growth) and drivers (budget ÷ CAC × first order value + repeat orders of earlier cohorts). The driver method shows that past acquisition keeps paying.
- **Marginal returns** use a constant-elasticity response, `customers = scale × spend^e`, as a stated teaching assumption. The lesson says that real curves come from budget-split and holdout tests and are uncertain.
- **CSV export** follows OWASP's CSV-injection guidance, checked December 2026: https://owasp.org/www-community/attacks/CSV_Injection and the WSTG test WSTG-INJT-21, https://owasp.org/www-project-web-security-testing-guide/latest/4-Web_Application_Security_Testing/07-Input_Validation_Testing/21-Testing_for_CSV_Injection.
  - A leading `'` is added before = + - @, tab, CR, LF and their full-width forms.
  - Fields are quoted (RFC 4180), so a quote or separator cannot break out of a cell.
  - Only formulas our own parser accepts are written as formulas. HYPERLINK, WEBSERVICE or DDE can never appear.
  - The interface warns that some spreadsheets drop the protection if the file is saved again as CSV, as OWASP notes.
- **The mission's figures are fictional** and are recomputed from first principles in the tests. The case is built so that no plan meets every objective; this is tested.

### Opinions requested

**Forecast architecture.** I did not build the multi-period simulator for this chapter. Instead, `sim/forecast.mjs` (FORECAST_VERSION 1) composes the existing cohort model and a response curve, with no noise. Reasons:
1. Budgeting exercises need figures a learner can recompute from a table, and assumptions they can name.
2. A simulator with hidden state and randomness would make the forecast feel like a black box: the opposite of what the chapter teaches.
3. Every published generator stays byte-identical (SIM_VERSION 1 and COHORT_VERSION 1 untouched; fingerprints only grew).

The limits are stated in the code: no seasonality, no stock, no cash timing in the model itself (the cash lesson uses explicit figures).

**Future multi-period simulator.** Build it when a mission needs **decisions over time**: "run a quarter, month by month, adjusting the budget after each month's results". That is the next valuable mission type. Shape:
- `SIM_VERSION 2`: a monthly state (customers by cohort, stock, cash), stepped by `step(state, decisions, seed)` and composing world v1, cohort v1 and forecast v1;
- optional noise behind an explicit flag, for the statistics chapter;
- learner decisions stored as facts, like attempts;
- v1 and every generator frozen.

Not before: a simulator without decisions to make adds complexity and no learning.

**Spreadsheet depth.** We are close to the right depth. The sheet now has:
- references, `$` references, fill down and right;
- `SUM`, `AVERAGE` and `ROUND`;
- a live result;
- CSV in and out of real tools.

Worth adding, cheap and safe: `MIN`, `MAX` and `IF`, which allocation caps and break-even checks need, and percentage formatting of results. Not worth it: lookups (VLOOKUP/XLOOKUP), named ranges, pivot tables, charts built from the grid, multi-sheet models. That would be recreating Excel, and the learner should move to a real spreadsheet there; the CSV bridge exists for that. The teaching value of our sheet is that formulas are checked on hidden variants. No real spreadsheet does that.

**Mobile/Academy map.** See `academy/ROADMAP.md`. In short:
- a small versioned `curriculum/` folder of JSON (skills, concepts, typed links, projects), with ids only and never content;
- links at the concept or skill level, never card by card;
- coverage computed by a script, not typed by hand;
- CI checks for dangling ids in both apps.

The Academy skill registry becomes the shared one; mobile reads it later, when Théo decides.

**A first personal alpha hosting.** Possible at zero cost, because Academy is static files with no backend. Before doing it, with Théo's explicit go:
1. **Host.** Use a free static host already in use or allowed: GitHub Pages on this repo, or Cloudflare Pages on the free plan, which must be explicitly authorised since Cloudflare deployment was excluded so far. No custom domain needed.
2. **Access.** Keep it private if wanted: an unlisted URL is not access control. Cloudflare Access is free up to 50 users. Otherwise accept a public alpha with `noindex`.
3. **Data.**
   - Everything stays in the browser (localStorage), with export and import of backups. Say so on the page.
   - Clearing site data erases progress.
   - No analytics and no Sentry on Academy without an explicit decision and consent text.
4. **Security headers.**
   - A strict Content-Security-Policy (no inline script is needed except the standalone build, which is not what we would host; three inline `style="…"` attributes in `academy.mjs` should move to CSS first), `X-Content-Type-Options` and `Referrer-Policy`.
   - Our module loader uses Blob URLs only in the standalone file.
5. **Release discipline.** Deploy from a tag after CI passes (unit, browser, standalone build); keep the previous build for rollback; never deploy from a branch tip.
6. **Compatibility.**
   - Test Safari and Firefox at least once by hand; only Chromium is tested automatically.
   - Run a screen-reader pass on one lesson and the mission.
7. **Content.** A short "About" page: fictional data, teaching models, no financial advice.

### Known limits (this slice)
- **Forecast model:** no seasonality, no stock; the response curve is a teaching assumption.
- **Mission:** one fixed case (no variants), English only; the recommendation is self-assessed, never machine-graded.
- **Mission steps do not appear in reviews.** That is deliberate: re-solving the same case would be memory, not skill.
- **Sheet:** 13 columns × 30 rows maximum. On narrow screens, wide models scroll sideways.

## 8. Summit phase 4, slice 1 — Applied Statistics, statistical spreadsheet

### Review observations (verified)
- **The repeat rate under independence is not a universal bound.** Agreed, and corrected. It is an upper bound only when customers differ in purchase frequency: any mixture of independent buyers gives at most the independent figure, by convexity. Purchases that discourage the next one (a durable good, stocking up) spread orders over more customers and give a **higher** rate, up to min(1, Σ monthly shares). The code comment, the lesson's "frequent mistake" and the tests now cover both directions: 15% a month for 11 months gives 49% with a mixed cohort, 83% if independent and 100% with rotating buyers.
- **Marginal CAC → 0 at zero spend.** Agreed. It is a limit of `customers = scale × spend^e` (vertical at 0), not an economic fact. `sim/forecast.mjs` now states it and defines `VALID_RANGE` (0.2× to 4× the calibrated budget). The demo's slider already stays inside that range. The lesson on marginal returns says that the first customers are not free (minimum budgets, set-up and creative costs, a learning phase). A test documents the limit.

### Content choices
- **Visual first.** Five demos: one extreme day vs mean and median; spread vs a break-even line; a running rate settling (law of large numbers); 500 repeated tests vs the standard error; 100 Wilson intervals and how many contain the true rate (the frequentist meaning of "95%"). They are seeded (`STATS_SIM_VERSION 1`) and reproducible, with "Draw again"; nothing is recorded as evidence.
- **Conventions stated where tools differ.**
  - Quantiles use linear interpolation ("type 7": NumPy's default and Excel's QUARTILE.INC/PERCENTILE.INC; Hyndman & Fan, *The American Statistician* 50(4), 1996, describe nine methods).
  - Sample variance divides by n − 1; the population variance divides by N. A dedicated lesson and exercise ask which one fits the situation.
- **SD vs SE.** They are kept apart in a lesson, an exercise ("SD or SE?") and a demo: the SD of order values does not shrink with more data; the SE of the mean does.
- **Confidence intervals.**
  - The frequentist meaning: 95% describes the procedure over repeated samples. A given interval contains the value or not. The Bayesian alternative is named, not taught.
  - Conditions are stated: Wald needs at least 10 successes and 10 failures; Wilson is used for small samples and rates near 0 (Brown, Cai & DasGupta, "Interval Estimation for a Binomial Proportion", *Statistical Science* 16(2), 2001); the z interval for a mean is used only with n ≥ 30, with t named for small samples.
- **Correlation and causation.** The lesson covers confounding (season), reverse causation and self-selection (app users), and points to chapter 7 for randomised experiments.
- **Reference:** NIST/SEMATECH e-Handbook of Statistical Methods, https://www.itl.nist.gov/div898/handbook/ (definitions of quantiles, variance, normal and binomial distributions, confidence intervals).

### Numerical methods (`stats/num.mjs`, no dependency)
- **Normal CDF.** It is computed from erf by its positive-term series (no cancellation) for |x| ≤ 3, and from erfc by its continued fraction beyond, so far tails keep their relative precision. The tests check a relative error below 1e-9 from z = −8 to 5.5.
- **Normal quantile.** Acklam's rational approximation, then two Newton steps (error below 1e-9 against SciPy).
- **Binomial.** Exact probabilities computed with log-space products; the tests also check them against exact BigInt rationals.
- **Wilson interval.** It is checked against SciPy, and independently by solving its defining inequality by bisection.
- **References are generated once by `tools/stats-reference.py`** (SciPy 1.18.1, NumPy 2.5.3) and committed, so CI needs no Python statistics library. Content tests recompute every answer with separate code: plain loops, a Simpson-integrated normal density.

### Spreadsheet (Lot C)
- `MIN`, `MAX`, `SQRT` (one number; refuses negatives) and `IF(condition, a, b)`.
- **IF.** Comparisons (= <> < <= > >=) are allowed only as IF's first argument. There are no TRUE/FALSE values, no AND/OR and no text. **Only the selected branch is evaluated**: `=IF(B2<>0, B1/B2, 0)` never divides by zero. Length, token and depth limits are unchanged; nested IFs count towards the depth.
- **Percentages.** `25%` literals are allowed, and cells can be displayed as percentages (`sheet.formats`) while the value stays a fraction, as in spreadsheets.
- Two exercises: a standard deviation built step by step ($ on the mean, n − 1, SQRT), and a channel comparison (AVERAGE, MIN, MAX, IF filled down, then SUM).

### Opinions requested

**Split of the statistics chapters.** Chapter 6 (descriptive statistics, probability and estimation) is now complete. Chapter 7 (experimentation) builds directly on lessons 9–11 (sampling, standard error, intervals). I suggest three groups inside chapter 7:
1. Designing a test: control and treatment, randomisation, absolute and relative lift, hypotheses.
2. Reading a test:
   - significance and p-values;
   - type I and type II errors;
   - power, the minimum detectable effect (MDE) and sample size;
   - intervals for the difference between two rates.
3. When tests go wrong:
   - pitfalls;
   - multiple comparisons and premature stopping;
   - holdouts and incrementality.

The Experimentation Review mission closes the chapter. Regression and modelling (media mix, attribution) belong in chapter 8, not 7.

**Mathematical depth for a marketing director (web and AI).** Aim at *correct reasoning with simple formulas*, not derivations:
- **Calculated by hand, once:** means, SD and SE, conditional probabilities, binomial probabilities for small n, intervals for a rate. That builds intuition.
- **Understood, never derived:** the normal approximation and its conditions, the Wilson interval, power. Tools compute them.
- **Taught to question, not to compute:** what a p-value is and is not, why peeking inflates errors, why significance is not value.
- **Left out:** integrals, likelihood, the proof of the central limit theorem.

The test of the right depth is the professional's sentence: "this lift is +0.4 points, plausibly between −0.1 and +0.9; we cannot rule out zero, and the test had 50% power for the effect we care about".

**Numerical methods for tests (chapter 7).**
- **Difference of two rates:** a z-test with pooled variance as the standard, taught method, plus a Newcombe–Wilson interval for the difference, which behaves well with small counts. Fisher's exact test, computed exactly with the binomial code already written, can be shown when counts are small, so that learners see when the approximation is fine.
- **Power and sample size:** the normal-approximation formulas, checked against a seeded simulation of repeated A/B tests in the demo.
- **Never:** p-values from shortcuts that hide their assumptions.

**Libraries.**
- **None for now.** The functions needed are short, tested against SciPy, and keep Academy free of dependencies. That matters for the standalone preview and for a zero-cost static alpha.
- If later needs exceed this (regression, distributions beyond normal, binomial and t), I would consider only free, maintained, MIT/BSD libraries that run in the browser. One candidate, to be evaluated when needed: **jStat** (MIT; its maintenance would need checking first).
- Better still, we would move these analyses to the planned **Python environment**, where SciPy, statsmodels and pandas are the reference tools. Pyodide (MPL 2.0) runs them in the browser at zero cost, at the price of a heavy download, about 10 MB or more.

**Statistics → Python → AI Engineering.** The same concepts recur three times; the curriculum should make that explicit:
1. **Academy statistics (now):** the meaning of mean, SD, SE, intervals and tests, with spreadsheet formulas.
2. **Python data analysis (next lab):** the same statistics in pandas and SciPy, on real CSVs exported from the sheet (the CSV bridge already exists). Learners re-derive one Academy result in code, then go beyond: bootstrap intervals, simple regression.
3. **AI Engineering.**
   - Evaluation is statistics: the accuracy of a model on a test set is a proportion with a confidence interval; comparing two prompts or models is an A/B test with multiple comparisons; data leakage is selection bias.
   - Small neural networks rely on means, variances (normalisation) and probability distributions (softmax, cross-entropy).

The curriculum map (`curriculum/`) is where these `requires` links between skills will live.

**The next professional multi-period simulator.** Build it with the first mission that needs decisions over time, e.g. *Run a quarter*: each month, set budgets per channel, see noisy results, adjust. Organisation:
- **`SIM_VERSION 2`:** monthly state (cohorts, stock, cash), stepped by `step(state, decisions, seed)`. It composes world v1, cohort v1, forecast v1 and the seeded noise of `sim/stats.mjs` (now available).
- **Records:** decisions and observed results are stored as facts, like attempts. The same seed and the same decisions give the same quarter, which makes debriefs and replays possible.
- **Noise:** on by design in that mission. It is what makes chapter 6 and 7 skills necessary: is a better month luck or a better channel?
- **Grading:** graded steps where an answer is exact; self-assessment plus a model debrief for strategy, as in the budget review.
- **Frozen:** every published generator and model version stays unchanged.

### Plan for slice 2
- Chapter 7, Marketing Experimentation (the outline above), with an interactive A/B demo: conversions, group sizes, observed effect, repeated-test simulation for power and peeking.
- The **Experimentation Review** mission.
- p-values are never presented as P(H0 is true); significance is separated from economic value; a non-significant result is never treated as proof of no effect.

### Known limits (this slice)
- **Mean intervals** use z (n ≥ 30); t intervals are not implemented.
- **Simulations** are illustrations with fixed seeds, not inference tools.
- **Statistics sheets** have 8 and 7 rows. Larger datasets wait for the Python environment.

## 9. Summit phase 4, slice 2 — Marketing Experimentation

### Review observations (reproduced, then fixed)
- **Validation.**
  - Reproduced: `waldInterval(0, 0)` returned NaN bounds; `wilsonInterval(12, 10)` accepted more successes than trials; a negative SD gave an inverted interval; `binomPmf` accepted p = 1.2.
  - Now every function validates whole-number counts (up to `MAX_N` = 10⁷), successes ≤ trials, probabilities in [0, 1], confidence levels in (0, 1) and finite data, and throws a clear `RangeError`.
- **Edge cases.** Wilson intervals at 0% and 100% stay inside [0, 1]. A z-test where both groups are 0% (or both 100%) has zero pooled variance: it returns z = 0, p = 1 and `degenerate: true` — no evidence either way — instead of dividing by zero.
- **Performance.**
  - Reproduced: `binomCdf(50,000; 100,000)` took **21 s**, because log C(n, k) was a sum of k logarithms.
  - Now log C uses log Γ (Lanczos, about 1e-15 relative), with exact log-factorials up to 256. The CDF sums the tail on the side of k and takes about 30 ms.
  - Fisher's test is limited to 100,000 units. Simulations cap the total draws at 2 × 10⁶ (each demo stays under about 100 ms).
- **Fisher.** It is implemented with the **hypergeometric distribution conditional on the margins**, as ChatGPT noted (not binomials). Two-sided p-value: the sum of the probabilities of the tables no more likely than the observed one, with a 1e-7 relative tolerance for ties (the R and SciPy convention). The lesson names other conventions.
- **Wording.**
  - The links between mean, median and skew are now "usually" / "a tendency, not a rule", with a paragraph on exceptions.
  - n ≥ 30 is "a minimum, not a guarantee" for skewed data.
  - Published generators were not edited: `stat.skew@2` and `stat.ci-mean@2` carry the new wording, and @1 stays unchanged. One published check's explanation was kept as it was, after the fingerprint test caught the edit.

### Methods and their references
All values are checked in `stats/num.test.mjs` against SciPy 1.18.1 and NumPy 2.5.3, regenerated by `tools/stats-reference.py`:
- **Two-proportion z-test, pooled:** z and p written out from scratch in Python with `scipy.stats.norm`; agreement to 1e-10.
- **Newcombe hybrid score interval** (Newcombe, "Interval estimation for the difference between independent proportions", *Statistics in Medicine* 17, 1998, method 10): built in Python from `scipy.stats.binomtest(...).proportion_ci(method="wilson")`. The paper's published example is reproduced exactly: 56/70 vs 48/80 gives 0.0524 to 0.3339.
- **Fisher's exact test:** `scipy.stats.fisher_exact`, two-sided and one-sided, to 1e-10, plus exact products in the content tests.
- **Power and sample size** (normal approximation, two-sided): the formula is re-implemented with SciPy. Power is also checked against **20,000 simulated tests in NumPy** (independent generator): 80.0% observed at n = 3,841 per group for 10% → 12%.
- **SRM:** `scipy.stats.chisquare`.
- **Large-n binomial and log Γ:** `scipy.stats.binom`, `scipy.special.gammaln`.
- **Seeded A/B and peeking simulations** (`sim/stats.mjs`, STATS_SIM_VERSION 1). Tests check that A/A tests fire at about α, that A/B tests reach about the computed power, and that peeking at 10 looks raises false positives well above 5%.

### Content choices
- **Three blocks** (validated split): designing (unit, contamination, sessions vs users, metrics, MDE, stopping rules), reading (p-values, errors, z-test with Newcombe, power, Fisher, business significance), and what goes wrong (peeking, multiple comparisons, SRM, measurement and selection bias, novelty, seasonality, holdouts, incrementality).
- **Language rules, enforced by a test:**
  - a p-value is never presented as the probability that H0 is true;
  - "not significant" is never "no effect";
  - post-hoc "observed power" is explained as a re-expression of the p-value, not as evidence (Hoenig & Heisey, "The abuse of power", *The American Statistician* 55(1), 2001);
  - significance is kept apart from value (Wasserstein & Lazar, "The ASA statement on p-values", *The American Statistician* 70(2), 2016).
- **Practice:** SRM, peeking, novelty effects and holdouts follow industry practice as described by Kohavi, Tang & Xu, *Trustworthy Online Controlled Experiments* (Cambridge University Press, 2020). The SRM threshold of p < 0.001 is presented as a common convention.
- **Demos (seeded, never evidence):**
  - a difference with its Newcombe interval on an axis that always shows 0;
  - 200 simulated tests showing power, or false positives when the lift is 0, with the p-value histogram;
  - peeking inflation by number of looks;
  - the net value of an interval against the deployment cost.
- **Mission *Experimentation Review*:** four experiments with four different verdicts.
  - E1 is significant, but even its optimistic bound does not pay the licence.
  - E2 is promising and inconclusive: its interval includes 0 and a large gain, and the test was 14 times too small.
  - E3 has a sample ratio mismatch: no reading.
  - E4 pays across its interval once the guardrail cost (shipping) is counted.
  - Graded steps cover effects, z, SRM and sample size, and value. The recommendation is self-assessed against a nine-point grid and a model answer that shows alternative defensible choices.

### Opinions and disagreements
- **One small disagreement, about Fisher in practice.** I kept Fisher as the small-sample method, as validated. For B2B-size tests, though, I would also teach that exactness does not fix low power (the lesson says so). In the future Python environment I would add a Bayesian beta-binomial comparison, labelled as such, because product teams meet "probability to beat control" in their tools and need to know it is a different quantity from a p-value.
- **Sequential testing.** It is named, not taught (alpha-spending, always-valid p-values). It belongs in the Advanced track, with code, where its assumptions can be shown.
- **AI model comparisons (Engineering track, later).** Two situations need different statistics:
  - **Randomised experiments on users**, for example model A vs model B in production on randomly assigned users: the methods of this chapter apply (unit = user, guardrails, SRM, power).
  - **Paired evaluations**, where both models answer the same test examples: outcomes are paired, so use paired methods — McNemar's test for right/wrong answers, the paired bootstrap or a sign test for scores. Report the variance due to the sampling of examples, and correct for multiple comparisons across benchmarks and prompts. Treating paired outcomes as two independent samples wastes most of the precision; treating user-randomised outcomes as paired is simply wrong.

### Known limits (this slice)
- Normal-approximation power and sample size: no continuity correction and no exact power, and the lesson says so.
- The z-test assumes independent units: there is no ratio-metric or clustered (delta-method) analysis yet.
- Peeking is shown, not corrected: sequential methods are named only.
- Mission data are fixed, with one case. Language rules are tested on chapter 7 texts and on 20 seeds per generator.

## 10. Summit phase 5 — Advanced Marketing Analytics, Executive Decision-Making, Run a quarter

### Review observations (reproduced, then fixed)
- **`powerTwoProp(0, 0, n)` returned 0.05.** That is the nominal α, but a test of 0 vs 0 never rejects, so its effective rejection rate is 0. It now returns 0 when p₁ = p₂ ∈ {0, 1}, and α when p₁ = p₂ otherwise (nominal and effective rates match there, under the normal approximation). The code comment explains the difference.
- **`srmTest(100, 0)` was refused.** An empty group is the most serious mismatch, so it must be flagged: χ² = 100, p ≈ 1.5 × 10⁻²³. Only (0, 0) is refused.
- **`sim/stats.mjs` validation.** Probabilities must be in [0, 1]. Counts, repetitions and looks must be whole numbers within bounds. Histogram bounds must be finite with lo < hi, and 1–500 bins.
- **Bounds and performance.** `binomCdf` is capped at n ≤ 10⁶: 60 ms, where n = 10⁷ took 640 ms. All other functions stay below 1 s at their maximum sizes (tested).
- **Mission Experimentation Review, version 2 of two steps.** Steps `quality@2` and `value@2` compute from the figures as displayed (intervals with three decimals), so a learner who uses the table is right. The constants 1.96 and 0.8416 give the same sample size as the exact quantiles (20,915). Version 1 stays published and unchanged.
- **Model answer.** E2 no longer suggests an opportunistic extension. The valid options are a protocol-planned extension, a sequential method, or a new independent test of about 20,915 users per group. "The lift is real" was replaced by conditional wording ("under the test's assumptions…", "if it held after deployment…"). The projected gains are stated as depending on the effect's stability, traffic and costs. A test now forbids "the lift is real".

### Chapter 8 — Advanced Marketing Analytics (6 lessons, 12 generators, 24 questions)
- **Attribution.** Rules (last-click, linear) split credit; they do not measure incrementality. The over-credit ratio, attributed ÷ incremental (from a holdout), shows which channels rules flatter: typically brand search and retargeting. No model proves incrementality; experiments calibrate models.
- **Simple regression.** OLS checked against `scipy.stats.linregress`. Covered:
  - slope, intercept, prediction, residuals, R²;
  - extrapolation outside the observed range;
  - confounders, such as season driving both spend and sales.
  
  Simple regression comes before any multivariate model, which is left to Python.
- **MMM ideas.** Adstock (carry-over, λ) and saturation (half-saturation point), plus collinearity and why a reliable causal model is not claimed on small data. Nothing is fitted in the Academy.
- **Geo experiments.** Regions are the units, compared over a reference period. The expected value is ratio-adjusted, unlike the naive before/after. Contamination and the small number of units are discussed.
- **RFM.** Scores with explicit cuts (lower recency is better), segments, the value share of each segment, and a win-back action that is valued and then tested.
- **Forecasting.**
  - Naive and seasonal-naive baselines.
  - A chronological train/test split (the last three months held out), measured with MAE and MAPE (MAPE is undefined at zero).
  - Leakage, such as random splits of time series.
  
  A model that does not beat the seasonal-naive baseline adds nothing.
- **Demos (never evidence):**
  - a regression with one unusual week and far extrapolation;
  - carry-over and saturation;
  - expected value against downside, simulated over 1,000 companies.

### Chapter 9 — Executive Decision-Making (6 lessons, 12 generators, 28 questions)

`exec.question` (“From a question to a number”) opens the chapter since December 2026: the learner chooses the measure (`exercises/questions.mjs`).
- **Lessons:**
  - dashboards built from the objective (indicator → decision), with the information that is missing;
  - allocation between growth, profit and cash under a cash floor;
  - expected value against downside, scenario trees and the value of information;
  - reporting: answer first, honest axes;
  - decision quality against outcome.
- **What is graded:** calculations and the identification of what is missing. Open recommendations are self-assessed with grids, never auto-graded.

### Mission Run a quarter (`sim/quarter.mjs`, QUARTER_SIM v1; `games.mjs`)
- **Realism level.** Three channels with diminishing returns (customers ∝ spend^e, e between 0.45 and 0.85) and different loyalty. Repeat purchases come from `cohort.mjs`'s return curve. The rest of the model:
  - a declining base of older customers;
  - variable costs, of which 70% are paid to suppliers the following month: the only timing difference, enough to separate cash from profit;
  - fixed costs.
  
  Deliberately left out: stock, VAT, financing, seasonality and competitors' reactions — all stated in the brief.
- **Determinism and fairness.** Luck depends only on (seed, month): common random numbers.
  - A later decision cannot change an earlier month.
  - Reference strategies (keep last quarter, full cap, hindsight) face the same luck as the learner.
  - A noise-free replay gives the expected figures for the same decisions.
- **Persistence.** Only decisions are saved, and a game replays with the model version it was played with.
  - Months are append-only, and recording is idempotent: a double click or a re-sent form records one month.
  - A month is recorded only if the save succeeds.
  - A second tab is read-only.
  - An unknown model version is kept and shown read-only.
  - On import, a copy that extends ours is taken; a divergent copy is a conflict, and ours is kept.
- **Evaluating decisions without confusing competence and luck.** Four distinct things are kept apart:
  1. **Calculations:** graded preparation steps on a fixed dossier, independent of the game.
  2. **Risk understanding and justification:** written each month, self-assessed.
  3. **The simulated result:** shown, never rated.
  4. **The post-decision analysis:** self-assessed.
  
  The debrief shows, for each month, observed against expected figures, so luck is visible.
  
  The hindsight reference is labelled as using knowledge the learner did not have.
  
  The "value ahead" figure (contribution expected from the customers acquired) is an estimate that depends on loyalty holding.

### Opinions requested
- **Chapter 8 scope.** Six lessons is right for the Essential track. Each lesson is meant to make a marketer a sharp *reader* of these analyses, not a modeller. Anything that needs fitting, such as multivariate regression, MMM, bootstrap or proper time-series models, goes to the Python Workspace, where assumptions can be shown in code. I resisted adding a "cohort-based LTV model" lesson because chapter 4 already covers it.
- **Realism of Run a quarter.** Deliberately thin: one timing difference and three channels are enough to create real trade-offs between growth, profit and cash. A stock or financing model would double the explanations without teaching more marketing finance. The engine is pure and versioned, so a v2 (seasonality, a promotion lever, price) can come later without touching saved games. **One disagreement with the spec:** I did not model a "stock" in a simplified form. A fake stock would teach wrong intuitions, so it is listed as out of scope instead.
- **Competence against luck.** No single score: the result is never converted into a grade. Common random numbers make the comparison with references fair. Expected values make luck visible. The self-assessment rates the process. Automatic grading of the decision itself would reward knowing the hidden curves.
- **Closure criteria for Finance Lab v1.** An audit as a test (no blocking finding), green suites, the documented known gaps, and the alpha checklist in FINANCE-LAB-V1.md. Then use it before adding content.
- **Python Workspace.** Pyodide in a Web Worker, separate storage, termination on timeout, packages pinned and self-hosted (PYTHON-WORKSPACE.md). Built only after the mobile Python content is mapped and a throwaway prototype has measured mobile performance.

### Known limits (this phase)
- Regression is single-variable only, MMM is explained but not fitted, and forecasts use baselines only.
- The quarter model has one market and no seasonality. Its per-seed calibration makes some companies profitable and some not at last quarter's budgets, so the absolute result says little.
- The "value ahead" figure uses the hidden loyalty parameters (shown only in the debrief, labelled as an estimate).
