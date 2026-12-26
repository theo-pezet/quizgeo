# Python in Skilltrail: map of the mobile content and Academy programme proposal (Forge tranche 1)

**Status:**
- Lots A and B were validated by ChatGPT (Forge tranche 1).
- **Forge tranche 2 built Module 0, Module 1 and Project 1** (the UTM cleaner). They are listed in `curriculum/python-activities.json`, which is generated from the content and checked in CI.
- **Forge 6 (tranche 6) built Module 6 and Projects 5 and 6** on `academy/forge-6`: 15 Module 6 activities, two new Academy-extension concepts (`seo-technical-audit`, `data-engineering-pipelines`), 12 new skills and 16 appended frozen referentials (15 `py6.*@1` + `py6.load-sqlite@2`; 91 entries in the append-only manifest). Projects 5 and 6 are templates plus project-tagged module activities and are marked `available` in the map.
- **Forge 7 (tranche 7) built Module 7 and Project 7** on `academy/forge-7`: 15 Module 7 activities (NumPy arrays/vectorisation, logistic regression from scratch, leak-free split/scaling, imbalanced metrics, baseline, cost-based validation threshold, early stopping, AI-written code audit), two new Academy-extension concepts (`logistic-regression-from-scratch`, `honest-model-evaluation`), six new skills and 15 appended frozen referentials (`py7.*@1`; manifest 91 → 106 entries). Project 7 — Churn Model from Scratch is implemented with a reproducible synthetic local dataset. The project availability source was corrected through `academy/python/content/projects.mjs`: all implemented templates (Projects 2–7) and Project 1's steps are now `available` in the map. Total: 103 activities, 61 skills, 55 concepts, 7 available projects.
- Nothing in the mobile app was changed.

**Files:**
- `curriculum/inventory/mobile-python.json` is the snapshot of the mobile content, generated read-only by `academy/tools/mobile-inventory.mjs` (Node, since Forge tranche 3).
- `curriculum/python.json` is the map: concepts, decisions, links and proposed projects. It is built from the explicit mapping in `curriculum/build_python_map.py`.
- `academy/curriculum.test.mjs` checks the map against the live mobile files on every Academy CI run, including runs triggered by changes to those mobile files.

## 1. What the mobile app really teaches (lot A)

| World | Units | Cards | Exercises | Of which read code |
|---|---|---|---|---|
| 1 · Getting started | 9 (`py-start-1`…`5`, `py-1`, `py-2`, `py-concepts-1`, `py-3`) | 63 | 118 | 101 |
| 2 · Structures | 6 (`py-4`, `py-concepts-2`, `py-5`, `py-6`, `py-oop-1`, `py-regex-1`) | 55 | 110 | 93 |
| 3 · Errors and good code | 11 (`py-err-1`…`4`, `py-7`, `py-8`, `py-pratiques-1`, `py-outils-1`, `py-advanced-1`, `py-audit-1`, `py-test-1`) | 80 | 134 | 107 |
| 4 · Data | 6 (`py-9`, `py-10`, `py-11`, `py-data-1`, `py-sql-1`, `py-ia-1`) | 44 | 99 | 84 |
| 5 · Python and the web | 5 (`py-12`, `py-13`, `py-web-1`, `py-http-1`, `py-case-1`) | 27 | 62 | 46 |
| **Total** | **37** | **269** | **523** | **431** |

The exercise forms break down as follows:

| Form | Exercises |
|---|---|
| Multiple choice, mostly "what does this code print?" | 395 |
| True/false | 48 |
| "Which line is wrong?" | 38 |
| Rebuild a line from shuffled pieces | 31 |
| Ordering | 5 |
| Multi-step cases | 6 |

### Observations, from reading the units, not from a generic Python syllabus
1. **The mobile course is broad and serious, and it is a reading course.** It goes well beyond basics:
   - classes and dataclasses, regular expressions, dates and time zones;
   - the exception hierarchy, pytest with fixtures and mocks;
   - generators, decorators and context managers;
   - SQL with parameterised queries, HTTP with retries and backoff;
   - NumPy and a PyTorch training loop;
   - a unit that audits AI-written code.

   Even so, **no exercise asks the learner to write a program and run it.** Of the 523 exercises, 431 make the learner read, predict, order or fix code. The mobile sandbox (`src/lib/sandbox.ts`) runs HTML, CSS and JavaScript only, not Python. *Writing code from a blank file* is therefore the single biggest gap, and it is exactly what a computer adds.
2. **Data analysis is taught as vocabulary.**
   - pandas has four units of commands and concepts (`py-9`…`py-11`, `py-data-1`).
   - Charts are one card (`matplotlib`), with no practice.
   - There is nothing on descriptive statistics in code, statistical tests, time series (resample, rolling) or systematic data checks. Those are Academy extensions in the map.
3. **Strong professional angles already exist.**
   - `py-case-1` covers automating the Monday report, cleaning a CRM export, and a CPA of €0.
   - `py-audit-1` has 12 AI-generated scripts, each with a flaw.
   - `py-web-1` covers responsible scraping, rate limits and API keys.

   The Academy projects build on these cases rather than invent new ones.
4. **Some content needs a real machine, not a browser:** terminal, venv, `.env`, cron, Git, FastAPI, PyTorch. These are marked `where: local` or `later-lab`, and practised through the export path or in later labs.
5. **Ids are preserved.** The map uses the mobile unit ids and card ids as they are. A card-level link is checked to belong to its unit. All 269 cards are covered, because every unit is either mapped whole or split card by card.

### The map in numbers (`curriculum/python.json`)
There are 55 concepts, each with a dated, reviewable decision (updated in Forge 7):

| Decision | Concepts | Detail |
|---|---|---|
| Practice planned | 43 | 37 in the browser workspace; 2 on the learner's computer (local environment, scheduling); 4 in later labs (Git, FastAPI, the training loop, transformers) |
| Theory only | 2 | `user-input`, `modules-and-packages` |
| Academy extension | 10 | writing from scratch, descriptive statistics, statistical tests, time series, data validation, reproducible analysis, SEO technical audit, data-engineering pipelines, logistic regression from scratch, honest model evaluation |

The map also has 81 `teaches` links from mobile, and 65 `applies` links from 7 projects, all 7 marked available (Project 1 by its exercise steps; Projects 2–7 by their implemented multi-file templates registered in `academy/python/content/projects.mjs`). **Every link was written after reading the unit**, never inferred from a name. Each one is marked as reviewed by Claude, pending confirmation by Théo and ChatGPT. Historical attempts and proofs were not modified by this map correction.

## 2. Proposed Academy programme (lot B)

**Principle:** Academy does not re-explain what mobile teaches. Each module opens with a "you have seen this on mobile" recap: two lines and the mobile unit ids. The module then turns reading into writing, through four kinds of activity:

1. **Guided:** code is given with gaps, and tests explain each failure.
2. **Autonomous exercises:** a blank function with visible tests plus hidden, seeded tests.
3. **Debugging:** broken code to fix, building on `py-audit-1` and the `py-err-*` units.
4. **Projects:** open, several files, a written conclusion assessed with a grid (never auto-graded, as in the Finance Lab missions).

| # | Module | Builds on (mobile) | Practice | Ends with |
|---|---|---|---|---|
| 0 | **From reading to writing** — variables, conditions, loops, functions, lists and dicts, on marketing micro-tasks (a CTR, a budget split, a list of campaigns) | `py-start-1`…`5`, `py-2`, `py-3`, `py-4` | ~12 short exercises with tests | — |
| 1 | **Text and files** — string methods, f-strings, regular expressions, CSV and JSON with the standard library, paths | `py-5`, `py-6`, `py-regex-1`, `py-13` | exercises and debugging | **Project 1 — UTM and URL cleaner** |
| 2 | **Errors, debugging and tests** — reading tracebacks, try/except, logging, writing tests | `py-err-1`…`4`, `py-7`, `py-pratiques-1`, `py-test-1`, `py-audit-1` | debugging katas; the learner writes tests for Project 1 | — |
| 3 | **Data analysis with pandas** — read, check, clean, group, join, chart | `py-9`, `py-10`, `py-11`, `py-data-1` | guided notebooks-as-scripts on one campaign dataset | **Project 2 — Campaign performance report** |
| 4 | **Statistics with Python** — descriptive statistics, intervals, tests, power, all re-done in code | Finance Lab ch. 6–7 (Academy extension) | each result is checked against the Finance Lab figures | **Project 3 — A/B test re-analysis** |
| 5 | **Dates, time series and automation** — datetime, resample, rolling, week-over-week; scripts that run unattended | `py-regex-1` (dates), `py-outils-1`, `py-web-1` (cron), `py-case-1` | in the browser, then exported | **Project 4 — Weekly report automation** (scheduled on the learner's computer) |
| 6 | **Web data** — HTTP and APIs on recorded/simulated responses, parsing saved HTML, SQLite | `py-12`, `py-http-1`, `py-web-1`, `py-sql-1` | no live network in the browser | **Project 5 — SEO crawl audit** (local HTML + explicit crawl fixture; prepares the SEO track); **Project 6 — API data pipeline** (simulated local fixture, no live network or real key) |
| 7 | **Towards AI Engineering** — NumPy arrays, a model from scratch, honest evaluation | `py-ia-1`, `py-advanced-1`, `py-oop-1` | NumPy only (no PyTorch in the browser) | **Project 7 — Churn model from scratch** |

### Opinions (argued)
- **First project: the UTM and URL cleaner**, not the campaign report. My reasons:
  - it needs only the standard library, so it starts in the measured ~2.6 s, without waiting for pandas and its dependencies (their size is still to be measured with `FULL=1`);
  - it is small and testable, with a clear right answer per URL;
  - it builds directly on `py-regex-1` and `py-5`/`py-6`;
  - it is useful to Théo straight away (messy UTM tags are a daily marketing problem).

  The campaign report is the second project and the "showcase" one. It is the right *flagship*, but a poor *first* contact, because loading the data stack and doing pandas at the same time doubles the friction.
- **Learning order.** Writing first (module 0), then files, then tests, *before* pandas. Learners who skip tests in their first data projects build reports nobody can trust. Statistics comes after pandas, because it reuses the Finance Lab and closes the loop between the two labs.
- **What not to do:** no Academy lesson on terminal, venv or Git in the browser. These are taught on mobile and practised for real on the learner's computer through the export path. A fake terminal would teach the wrong reflexes.
- **Towards AI Engineering:** module 7 is a bridge, not the lab. PyTorch is not in the Pyodide distribution, and training belongs on a real machine or a free notebook service. The AI Engineering Lab will start where module 7 ends: NumPy fluency, evaluation without leakage, reading AI-written code critically. That last skill is `py-audit-1`'s, and it becomes a recurring exercise type.

## 3. Built in Forge tranche 2

The map of available activities, `curriculum/python-activities.json` (generated by `academy/tools/python-activities.mjs` and checked by `academy/curriculum.test.mjs`), lists every exercise. For each one it gives the mobile unit ids it builds on and the concepts it practises (`practises` links).

In `curriculum/python.json`, a project is `available` exactly when Academy has its steps. Today that is `utm-url-cleaner` only; the six others are `proposed`. One concept was added, `urls-and-tracking-parameters`, taught on mobile by the cards `py-regex-1` (business regexes: email and UTM) and `py-12` (`params={}`).

| Module | Exercises | Builds on (mobile) |
|---|---|---|
| 0 · From reading to writing | **Guided:** click-through rate; numbers that arrive as text. **Functions:** budget pacing (`//`, `%`); scale/keep/cut (conditions and their limits); conversion rate with a zero guard; total and best day (`for`, `enumerate`); losing campaigns (lists, tuples); months of cash (`while`, with a guard against a loop that never ends); conversions by channel (dictionaries); splitting a budget to the cent. **Program:** a campaign report with exact formats. **Combination:** a channel summary (nested dictionaries) | `py-start-1`…`5`, `py-2`, `py-3`, `py-4`, `py-6`, `py-8`, `py-concepts-1`, `py-concepts-2`, `py-err-2` |
| 1 · Text and files | Tidy a campaign name (`split`/`join`), KPI lines (formats), a query string by hand (`partition`), a URL taken apart (`urllib.parse`), campaigns found in text and slug validation (`re`), CSV to CSV (`csv`) | `py-5`, `py-6`, `py-12`, `py-13`, `py-regex-1`, `py-err-3`, `py-2`, `py-4` |
| Project 1 · UTM and URL cleaner, 6 steps | Rules as functions → refuse what is not a URL → extract and check → clean without breaking → a whole file → a command-line tool. Each step gives less help than the one before. The final script runs with a local Python 3.10+ and is exported with pytest tests, the example data and a README | `py-5`, `py-regex-1`, `py-err-4`, `py-4`, `py-12`, `py-13`, `py-err-3`, `py-outils-1`, `py-case-1` |

**Rules of the UTM cleaner**, written at the top of the script and checked by the tests:
- Only the six `utm_` parameters are touched. Names are matched case-insensitively, and values are cleaned by an explicit rule.
- **Everything else is kept byte for byte** (order, encoding, `#fragment`). The step 4 tests include a "wrong answer" that uses `urlencode`, which re-encodes parameters the cleaner does not own, and the tests catch it.
- A repeated UTM parameter keeps its first value and is reported. Missing required parameters are reported.
- A URL that is not http(s), or has no host or contains spaces, is reported as invalid with a reason, never silently skipped.

**How the content is checked.** Each solution runs in real Python (Pyodide in Node, the same runtime and harness as in the browser) on four seeds and must pass. Each starter and each listed wrong answer must fail. The exported project runs with the system Python and passes its pytest tests (browser test).

## 4. Built in Forge tranche 3

**Module 2 · Errors, debugging and tests (12 activities).** It builds on `py-err-1`…`4`, `py-7`, `py-pratiques-1`, `py-test-1` and `py-audit-1`.

| Kind | Activities |
|---|---|
| Read and explain (questions, no Python run) | A traceback: the line, the type, the cause (case-sensitive key). AI audit: a mutable default argument (predict, cause, fix) |
| Repair | A report that will not start (syntax, indentation); KeyError and IndexError on incomplete data (fixed without changing how ties are resolved); AI-written deduplication with two bugs |
| Write | Amounts typed by people (`€1 204,50`; raise `ValueError` quoting the text; never return 0.0); row validation that lists every problem; raise where detected, handle where decided (the report keeps going) |
| Build tests | The learner writes `test_` functions. They must pass on the correct code and catch hidden faulty versions (mutation checks): `cpa()` (zero case, rounding, inverted division) and the UTM cleaner's `normalise_value` (case, repeated `_`, trimming, edges) |
| Change safely | `roas_action` gains a "learning" rule with a default parameter, and the old tests stay green. The UTM cleaner gains source aliases (fb → facebook); the earlier tests catch the tempting shortcut of aliasing every UTM value |

Tests are plain functions with `assert`, in the pytest style. **pytest is not offered in the browser**; the exported project keeps its pytest file for a local run.

**Module 3 · Data analysis.**
- **Offered now: a first look with the standard library.** It is presented as a transition, not as pandas.
  - Profile the export: rows, empty cells per column, channel spellings.
  - Compute channel KPIs under written cleaning rules: drop the TOTAL line and duplicates, normalise channels, read `€1 204,50`, leave out (and report) rows with missing or impossible values, and compute ratios from totals.
- **The dataset:** `python/datasets/campaigns-2026-q3.csv`, a fictional shop over 13 weeks: 7 campaigns, 5 channels, 93 rows. It has 11 deliberate defects, listed by `academy/tools/make-campaign-dataset.py`.
- **Expected results** (`campaigns-2026-q3.expected.json`) come from `datasets/reference.py` (standard library). A second, independent JavaScript implementation recomputes them in the content tests.
- **The pandas part was prepared here and is offered since tranche 4 (§5).**

**Skills.** `curriculum/python-activities.json` now also lists, for each activity, the skills its tests evidence.

## 5. Built in Forge tranche 4

**Module 3, part 2 · Data analysis with pandas** (`python/content/module3-pandas.mjs`), offered because pandas and matplotlib now load in the workspace and are checked in CI (PYTHON-WORKSPACE.md §5). Same dataset, same rules, same expected figures as part 1.

| Activity | What the learner does | Checked against |
|---|---|---|
| Load and inspect | `read_csv(dtype=str, keep_default_na=False)` — and why: pandas turns `''` and `n/a` into NaN even with `dtype=str`; shape, empty cells, channel spellings | the file read with `csv` |
| Clean with written rules | Remove (TOTAL line, duplicates), correct (channel spellings, `DD/MM/YYYY` dates, `€1 204,50` amounts), exclude and list (missing or unreadable values, negative spend, conversions above clicks); a report counts what each rule did | the standard-library reference, re-implemented in the tests |
| KPIs by channel | `groupby().sum()` then CTR, conversion rate, CPA, ROAS **from the totals**; a wrong answer averaging row ratios is rejected | `campaigns-2026-q3.expected.json` (reference.py, recomputed in JavaScript) |
| A chart that tells the truth | Bar chart of CPA by channel: sorted, axis from zero, title, unit — checked on the figure object | expected CPAs |
| Read the results like an analyst | Questions: mean of ratios, what a ROAS below 1 does and does not show, why report exclusions, cut axes | — |

**New data in every test run.** The tests generate another export from the dataset (other rows and amounts, the same kinds of defects, a duplicate, a TOTAL line) with the run's `SEED`, and compare with the standard-library rules applied to that export. One cent of tolerance is allowed there, because sums in another order can differ in the last digit once rounded; the main dataset is compared exactly.

**Project 2 · Campaign Performance Report** — a multi-file project template (Projects page):
- `main.py` (the whole run), `report/cleaning.py` (given: the cleaning step), `report/kpis.py` and `report/charts.py` (to write), `tests/test_report.py`, `data/campaigns.csv`, `requirements.txt`, `SYNTHESIS.md` (to write), `README.md`;
- deliverables: the script, the cleaned dataset, the anomaly report, the channel performance table, the chart, the synthesis and recommendations (`outputs/…` when run locally);
- **its tests use small hand-made data, not the campaign file**, so a script that prints the expected figures without computing them fails;
- **recommendations are not scored automatically:** a seven-point self-assessment grid, then a professional model answer on request, presented as one good answer among others.

**Mobile links.** All activities point at the mobile pandas units (`py-9`, `py-10`, `py-11`, `py-data-1`). These Academy activities go further than the mobile units (written cleaning rules with counts, tests on generated data, honest-chart checks, a multi-file project); the mobile content is unchanged and remains the place where the notions are first taught.

**Skills added:** `pandas-reading-data.write`, `pandas-cleaning.write`, `pandas-aggregating.write` and `.interpret`, `charts-with-matplotlib.write` and `.interpret`, `data-validation.interpret`.

## 6. Built in Forge tranche 5

**Module 4 · Statistics with Python** (`python/content/module4.mjs`, 11 activities). Every activity names its Finance Lab lessons (chapters 6 and 7) instead of repeating them.

| Activity | Reproduces / extends |
|---|---|
| Describe order values with NumPy | Centre, quartiles (type 7), sample vs population variance — on 1,149 orders |
| SD, SE and a t interval | The Finance Lab's z interval, now with t for small samples |
| Re-analyse the Finance Lab's A/B tests | Pooled z-test and Newcombe interval: the Brightleaf dossier (E1, E2, E4) and Newcombe's published example, to 1e-6 |
| Check the split before reading a test | SRM with `chisquare`: the banner test's "significant" p-value is unreadable |
| Sample size, and power by simulation | 3,841 per group (10% → 12%), then 2,000 seeded simulated tests |
| A bootstrap interval for the median basket | Percentile bootstrap, seeded; compared with the t interval for the mean |
| A paired comparison: two prompts | McNemar exact vs a wrong independent test (p 0.009 vs 0.26) — the shape of AI evaluations |
| Compare two means | Welch's t on observational channels — a description, not an effect |
| Correlation and a simple regression | `linregress` on Search weeks, with dependence and causality stated |
| Chart the effects with their intervals | Error bars with zero visible |
| Read statistics like a professional | 8 questions: variance choice, SE, value vs significance, SRM, observational data, dependent weeks, paired design, bootstrap limits |

**Data** (`tools/make-stats-datasets.py`, seeds 4101–4204): orders (observational), three randomised user-level tests (clean, SRM, dirty with a revenue metric) and one paired evaluation. **References:** `datasets/stats_reference.py` (standard library only: t distribution, quantiles, normal, exact binomial written out) and a third computation in JavaScript with the Finance Lab's `stats/num.mjs` in the content tests.

**Project 3 · A/B Test Re-analysis** — four experiments, four problems (inconclusive, SRM, dirty data with a skewed revenue metric, paired evaluation); the learner writes the statistics and the money; the seed is in `config.py`; tests use published examples and exact sums, not the project's data; eight-point grid and a model answer (with model code).

**Module 5 · Dates, time series and automation** (`python/content/module5.mjs`, 11 activities with lot C): date validation (three formats, refusals), calendar vs rolling vs incomplete periods, UTC timestamps to Paris days across both daylight-saving changes (`tzdata`), weekly resampling with coverage, rolling means that stay undefined across gaps and week-over-week from complete weeks, a missing-vs-zero repair, naive and seasonal-naive forecasts with a chronological split and a test that rewrites the future to catch leakage, a logging loader for two export formats, a monthly-summary repair, interpretation (including local scheduling), and a dashboard review.

**Data** (`tools/make-timeseries-datasets.py`, seeds 5101–5103): a French shop's daily export with a three-day outage (missing rows) and a closed day (true zero), a German shop's export (semicolons, decimal commas, DD.MM.YYYY, a duplicated day, a missing day), and UTC payment timestamps around both DST changes. **References:** `datasets/timeseries_reference.py` (standard library, `zoneinfo`).

**Project 4 · Weekly Report Automation** — a command-line program (`main.py`, `weekly/` package, `config.json`) that loads either export, compares the last complete week with the previous one, flags anomalies, draws a chart and writes Markdown and escaped static HTML plus a log, with exit code 1 on failure. The learner writes the periods and the KPIs. The README explains scheduling on the learner's own computer (cron, launchd, Task Scheduler) and its limits. Academy never displays the generated HTML.

**Lot C · consolidation.** Every skill now has at least two different activities: ranking with eligibility and ties; form fields to types; a weekly digest's three crashes; an email normalisation that merged people; a three-function traceback; an AI helper's side effect; another shop's export by month in pandas; a logging validation step; a monthly-summary repair; a dashboard review covering the interpretation skills.

**Mobile.** Module 5 links to the existing units (Regex, dates and files; Files, modules and network errors; The developer's workshop; Handle errors). Statistics with SciPy and time series in pandas are Academy extensions (no mobile unit), shown as such on their pages; the mobile content is unchanged.

## 7. Built in Forge 6 (tranche 6)

**Module 6 — Web & Data Engineering** (`python/content/module6.mjs`, 15 activities: 13 coding exercises and 2 question sets) covers the five requested blocks on local synthetic fixtures and injected transports only. No live network, real API key or real-site crawl is used, and saved HTML is parsed as text, never executed.

| Block | Activities |
|---|---|
| URLs, encoding, dedup, link analysis | `py6.normalize-url` (canonical URLs, tracking removal, sorting, percent-encoding, refusals), `py6.link-map` (saved HTML anchors with `html.parser`, internal/external/duplicates/skipped) |
| Saved HTML and technical SEO | `py6.seo-page` (observable title/description/robots/canonical/headings), `py6.seo-duplicates` (duplicate titles/descriptions, 3-word shingle Jaccard near-duplicates, short snippets and missing values ignored) |
| HTTP / APIs | `py6.http-status` (status families, JSON content-type parsing, retryable set incl. 408/429 and 500/502/503/504 vs 501), `py6.pagination` (cursor loop guard and max_pages refusal), `py6.retry` (bounded retry, capped exponential backoff, numeric Retry-After, no secret leaks), `py6.api-key` (environment token, header validation, redaction of raw and URL-encoded secrets) |
| SQL | `py6.sql-schema` (SQLite primary keys, foreign key + cascade, CHECK constraints, nullable conversions, index), `py6.sql-queries` (LEFT JOIN, GROUP BY, HAVING threshold, NULL counts, ORDER BY, parameterised `?` against injection) |
| Data engineering | `py6.transform` (validation reasons, normalisation, first valid id wins, missing discount stays None vs 0), `py6.load-sqlite` (validation before transaction, upsert idempotence, rollback, SQL NULL preserved), `py6.export` (deterministic sorted CSV/JSON, two-decimal amounts, quoting, empty/null missing values), `py6.read-api` and `py6.read-data` (interpretation questions) |

**SQLite availability.** The browser Runner was checked directly in Pyodide 314.0.8: `import sqlite3` works and reports SQLite 3.39.0 with in-memory foreign keys, CHECK constraints and `ON CONFLICT` upserts. No new wheel or package was added; Module 6 and Projects 5–6 need only the standard library.

**Skills added (12):** `web-scraping.write/interpret`, `seo-technical-audit.write/interpret`, `http-requests.write/interpret`, `web-apis-and-secrets.write/interpret`, `sql-from-python.write/interpret`, `data-engineering-pipelines.write/interpret`. New Academy-extension concepts `seo-technical-audit` and `data-engineering-pipelines` were added to `curriculum/python.json`; the project links for SEO (removed the unused pandas concepts) and API now match the actual projects. Every new skill is evidenced by at least two distinct activities so Python Reviews can check retention, and the 15 `py6.*@1` entries plus `py6.load-sqlite@2` were appended to `referentials.mjs` and the append-only manifest (75 → 91 entries) without touching any historical referential. The v2 bump maps `test_idempotent_rerun_and_update` to the interpretation skill; `py6.load-sqlite@1` stays frozen.

**Fixtures.** `datasets/seo/crawl.csv` and `datasets/seo/site/*.html` form the fictional Brightleaf corpus: 9 explicit crawl rows (200, 301 redirect, 404, 500, network timeout) and 6 saved HTML pages with deliberate observable issues (missing description, duplicate title/copy with canonical pointing elsewhere, missing h1/canonical, noindex, skipped heading level, duplicate/broken/redirecting internal links). `datasets/api/fixture.json` is a scripted 3-page simulated API (503 retry, 429 with Retry-After, timeout retry, 12 raw records → 5 accepted, 7 rejected) loaded only by the given `FixtureTransport`. Both fixtures use reserved `.example` domains and a dummy local token.

**Project 5 — SEO Crawl Audit** (`python/content/project5.mjs`, template `seo-crawl-audit`). Files: given `main.py`, `seo/crawl.py`, `seo/report.py`, tests and README; learner writes `seo/extract.py` and `seo/audit.py` plus `SYNTHESIS.md`. It merges saved HTML facts with the explicit crawl export, never infers HTTP status from HTML, validates link targets only against supplied rows, produces prioritised JSON/CSV/Markdown reports deterministically (18 issues on the fixture) and logs errors with exit code 1. Eight-point self-assessment grid, model answer and model files; own tests use hand-made HTML/crawl rows. `.html` files are now allowed as inert text data in projects and fixtures, still never rendered or executed.

**Project 6 — API Data Pipeline** (`python/content/project6.mjs`, template `api-data-pipeline`). Files: given `main.py`, `pipeline/fixture_api.py` (deterministic `FixtureTransport`, no network), tests and README; learner writes `pipeline/client.py`, `pipeline/transform.py`, `pipeline/store.py` plus `SYNTHESIS.md`. It retries bounded transient failures/Retry-After, validates JSON/envelopes, follows cursors with loop guard, normalises/deduplicates with rejects rationale, loads SQLite via upsert in one transaction, exports deterministic `orders.csv`/`orders.json`/`rejects.csv` and appends a secret-free `run.log`; token comes from an environment variable or a clearly fake demo token. Eight-point grid, model answer and model files; own tests use hand-made transports/fixtures and demonstrate token non-leakage, rerun idempotence and failure logging.

**Mobile.** Module 6 links to the existing web/SQL mobile units (`py-12`, `py-13`, `py-web-1`, `py-http-1`, `py-sql-1`, `py-10`, `py-9`, `py-1` etc. as appropriate); the two new concepts are marked Academy extensions, shown as such on the page. Nothing in mobile was changed.

## 8. Built in Forge 7 (tranche 7)

**Module 7 — Towards AI Engineering** (`python/content/module7.mjs`, module id `towards-ai-engineering`, 15 activities: 13 coding/debug exercises and 2 question sets) is the bridge from scientific Python to the future NEURAL lab. It uses **NumPy and the standard library only** (`requires: ["numpy"]` on coding exercises), introduces no PyTorch, TensorFlow, scikit-learn or new package, and does not create or enable a NEURAL/AI Engineering lab.

| Block | Activities |
|---|---|
| NumPy arrays, axes, masks, broadcasting, matrix product | `py7.numpy-shapes` (column profiles along axis 0, population std, centred matrix), `py7.numpy-masks` (boolean masks, class counts/means and imbalance first look), `py7.numpy-linear` (matrix product scores and broadcast scaling with zero-variance columns) |
| Logistic regression from scratch | `py7.sigmoid-stable` (stable exp(-|z|) branch, no overflow at ±1000/±10000), `py7.log-loss-gradient` (stable logaddexp loss, exact gradients, L2, finite-difference check, extreme logits), `py7.logistic-train` (zero init, pre-update history, simultaneous gradient descent, L2, separable data, multiple seeds), `py7.logistic-predict` (stable probabilities, threshold boundary >=, raw logits not probabilities) |
| Leak-free preparation and honest evaluation | `py7.split-scale` (seeded split, scaler fitted on training rows only, zero-variance guard, coverage/alignment), `py7.metrics` (TP/FP/TN/FN, accuracy, precision, recall, harmonic F1, undefined metrics None), `py7.baseline` (majority baseline on training labels, accuracy trap), `py7.threshold` (validation-only cost minimisation, highest threshold on tie, boundary), `py7.early-stop` (validation-loss-only patience/min_delta, no test curve argument) |
| AI-written code audit | `py7.debug-leakage` (repair an AI-written pipeline that stacks all splits for scaling and chooses its threshold on test), `py7.read-model` (7 interpretation questions), `py7.ai-audit` (7 questions auditing an AI-written NumPy churn script: leakage, shapes, threshold, accuracy trap, hard-coded readiness, causal overclaim, repair order) |

**Skills added (6):** `numpy-arrays.write/interpret`, `logistic-regression-from-scratch.write/interpret`, `honest-model-evaluation.write/interpret`. New concepts `logistic-regression-from-scratch` and `honest-model-evaluation` are Academy extensions; `numpy-arrays` remains the mobile-taught concept. Each new skill is evidenced by at least two distinct activities; every coding activity has verified starter failure, reference solution success on multiple seeds, and plausible wrong answers caught by tests. The two question sets carry explanations on success/failure and emphasize reading arrays, coefficients, thresholds and claims critically.

**Project 7 — Churn Model from Scratch** (`python/content/project7.mjs`, template `churn-model`, project id `churn-model-from-scratch`): fictional Brightleaf Subscriptions, synthetic local dataset `datasets/churn/churn-2026.csv` generated by `academy/tools/make-churn-dataset.py` (seed 7101; 1,000 customers, 7 numeric features, 277 churned = 27.7%, no missing values/duplicate ids, documented generator parameters explicitly not causal). Files: given `main.py`, `churn/load.py` (stdlib CSV + NumPy loader), `churn/report.py` (deterministic JSON/Markdown/predictions CSV, no timestamps) and `README.md`; learner implements `churn/prepare.py` (exploration, split before scaling, train-only scaler), `churn/model.py` (stable sigmoid/log-loss/gradients/gradient descent/prediction), `churn/evaluate.py` (confusion metrics with undefined None, majority baseline, validation-only cost-based threshold) and `SYNTHESIS.md`. Independent hand-made tests (`tests/test_churn.py`, 4 tests, not the bundled CSV) explicitly test leakage (flipping only test labels cannot move scaler, model, baseline, threshold or validation metrics; changing validation/test features cannot move scaler/weights), numerical stability (extreme logits, zero-variance column, finite-difference gradients), baseline/threshold/undefined metrics and deterministic end-to-end outputs. 8-point self-assessment grid, model answer (with actual fixture metrics) and model files. On the bundled fixture main.py reports 1,000 rows, 27.7% churn, baseline validation accuracy 0.775 / recall 0, validation at threshold 0.3234: accuracy 0.800, precision 0.535, recall 0.844, F1 0.655; test at frozen threshold: accuracy 0.750, precision 0.545, recall 0.737, F1 0.627.

**Project availability correction.** The source of the FORGE 6 inconsistency (Projects 2–4 templates existed but the test derived availability only from project-tagged exercise steps) is now `academy/python/content/projects.mjs`, the canonical `PROJECT_TEMPLATES` registry with `PROJECT_ID_BY_TEMPLATE` and `AVAILABLE_PROJECT_IDS`. `ui.mjs` builds its project templates from it; `tools/python-activities.mjs` emits `availableProjects` in `curriculum/python-activities.json`; `curriculum.test.mjs` checks map `available` against the union of Project 1's step activities and `availableProjects`. No historical attempt, proof, referential or backup format was changed.

**Validation and limits.** Content tests execute all 15 Module 7 activities in Pyodide with all wheels (solutions pass, starters and wrong answers fail); a dedicated local run verified the 13 coding activities on 4 seeds (1, 2, 3, 12345), while the content harness runs the 2 standard seeds for package exercises. `forge7.test.mjs` covers skill reviews, solution-seen with-help policy, backup/merge/history and dataset/project-map non-regression. `bench.py` now runs a stable-sigmoid Module 7 Runner control and Project 7's own tests + `main.py` in the real browser Runner. No real network, external API, real customer data, chatbot/NEURAL lab or deployment is involved.

## 9. Clôture technique FORGE (18 décembre 2026 — `academy/forge-final-gate`)

L'audit de clôture confirme le périmètre livré : **9 entrées de modules, 103 activités** (91 exercices codables et 12 activités de questions), **61 compétences Python** (chacune pratiquée par au moins deux activités), **106 référentiels append-only** inchangés, **7 projets disponibles**. Les sept projets ont été exécutés dans le Runner réel : les gabarits incomplets échouent sur leurs `NotImplementedError` de façon attendue et les implémentations de référence passent tous leurs tests et produisent les sorties de référence ; l'export/réimport ZIP, la persistance et la fusion de sauvegarde sont vérifiés, sans réseau ni API facturable. Le texte d'aide à l'import ZIP mentionne désormais `.html` (correctif UX-005). Aucun résultat attendu, référentiel, test existant ou tolérance scientifique n'a été modifié pour obtenir ces résultats. Détails, limites et réserves dans `FORGE-FINAL-GATE-01-REPORT.md` (racine du checkout de travail).

## 10. Module SQL (25 décembre 2026)

**`python/content/module8.mjs`**, identifiant `sql-questions`, 14 activités (10 à écrire, 2 à réparer, 2 de questions). Il est placé avant Web & Data Engineering, qui demandait déjà du SQL sans l'avoir enseigné. À l'écran, c'est le Module 7 ; Web & Data et Towards AI passent à 8 et 9. Les identifiants enregistrés ne changent pas.

| Étape | Activités (`py8.*`) | Piège travaillé |
|---|---|---|
| Une table | `select-where`, `null`, `group`, `predict` | limite incluse, valeur manquante, `WHERE` ou `HAVING` |
| Plusieurs tables | `join`, `left-join`, `counted-twice` | prix du jour, lignes perdues, lignes répétées |
| Analyse | `months`, `came-back`, `best-of-each`, `month-change` | dernier soir du mois, division entière, ex æquo, mois absent |
| Jugement | `audit`, `trust`, `monday` | requête d'assistant fausse trois fois ; questions sans méthode donnée |

**Correction.** Les lignes attendues sont calculées en Python, jamais par une autre requête : les tests visibles ne donnent pas la réponse. La requête est jouée sur la boutique de l'exercice, sur de petits cas exacts et sur quatre boutiques tirées à chaque essai. Toute requête qui donne les bonnes lignes passe (`module8.test.mjs` : 18 autres écritures).

**Compétences ajoutées (5) :** `sql-queries.write/interpret`, `sql-joins.write/debug`, `sql-analysis.write`. Chacune repose sur au moins deux activités.

**Limites.** SQLite seulement ; les différences avec PostgreSQL sont signalées, pas pratiquées. `INSERT`, `UPDATE`, index et droits ne sont pas traités ici. Aucun apprenant réel n'a essayé ce module.

## 11. Premiers pas avec pandas (25 décembre 2026)

**`python/content/pandas-steps.mjs`** ajoute dix activités au début du module pandas : `py3.pd-columns`, `pd-filter`, `pd-top`, `pd-missing`, `pd-groups`, `pd-shares`, `pd-merge`, `pd-repeated` (à réparer), `pd-pivot`, `pd-predict` (questions). Avant elles, le module passait de la lecture d'un fichier à un nettoyage de 60 lignes. La notion `pandas-joining` était dans la carte, sans aucun exercice.

- Une table de 12 commandes, vérifiable à la main ; un outil par activité ; le même piège qu'en SQL (lignes perdues ou répétées par une jointure).
- Lignes attendues calculées sans pandas, sur le fichier, sur de petits cas exacts et sur des tables tirées à chaque essai.
- 18 autres écritures justes passent (`pandas-steps.test.mjs`, aussi joué par le travail CI « Python scientific stack »).
- **Compétences ajoutées (2) :** `pandas-selecting.write`, `pandas-joining.write`.

## 12. Premiers pas avec les données du web (25 décembre 2026)

**`python/content/web-steps.mjs`**, module `web-first-steps`, huit activités `py9.*` entre SQL et Web & Data Engineering, dont la première fonction demande 46 lignes : `json-answer`, `missing-field`, `build-address`, `status`, `all-pages`, `page-titles`, `read-exchange` (questions), `catalogue` (synthèse).

Rien ne part sur le réseau : les réponses sont des textes ou une fonction donnée à l'apprenant. Aucune compétence nouvelle ; celles du module suivant reposent maintenant sur plus d'activités. `web-steps.test.mjs` vérifie que d'autres écritures justes passent.

## 13. Un premier modèle à la main (25 décembre 2026)

**`python/content/model-steps.mjs`**, module `first-model`, neuf activités `py9.model-*` entre Web & Data Engineering et Towards AI Engineering : `guess` (la prédiction la plus simple et son erreur), `rule`, `boxes` (les quatre cases, le piège de l'exactitude), `learn` (choisir le seuil avec les données), `unseen` (juger sur des clients jamais vus), `same-people` (à réparer : les mêmes clients des deux côtés), `probability`, `one-step` (un pas d'entraînement), `trust` (questions).

Python simple, listes courtes, aucune bibliothèque à télécharger. Le module suivant reprend les mêmes idées avec NumPy et la validation des entrées. Aucune compétence nouvelle.

## 14. Premiers graphiques (25 décembre 2026)

**`python/content/chart-steps.mjs`**, module `first-charts`, huit activités `py9.chart-*` juste avant First look : `bars`, `ranking`, `time` (un trou dans les dates), `two-years`, `relation`, `repair` (un axe coupé), `message`, `choice` (questions). Avant, la compétence `charts-with-matplotlib.write` ne reposait que sur deux activités.

- Listes simples et matplotlib, sans pandas. Chaque fonction rend `ax`.
- Les contrôles lisent ce que dit le graphique (barres, dates, points, légende, unité), jamais son style. Huit autres écritures justes passent (`chart-steps.test.mjs`).
- matplotlib n'est pas dans la CI générale : ces tests et `test_python_charts.py` sont joués par « Python scientific stack ».

## 15. Premiers pas avec le texte et les motifs (25 décembre 2026)

**`python/content/text-steps.mjs`**, module `text-first-steps`, onze activités `py9.text-*` entre le Module 0 et « Text and files » : `pieces`, `ends`, `search`, `shape` (`fullmatch`), `findall`, `groups`, `replace` (`re.sub`), `greedy` et `inside` (motifs à réparer), `choice` et `kept` (questions). Avant, les expressions régulières avaient une seule activité, suivie d'un outil de 153 lignes qui en utilise partout.

- Un ou deux signes nouveaux par activité ; la dernière question demande quand un motif est inutile.
- **Compétences ajoutées (2) :** `regular-expressions.read`, `regular-expressions.debug`.
- 18 autres écritures justes passent, dont plusieurs sans aucun motif (`text-steps.test.mjs`) ; le code des questions est exécuté.

## 16. Premières statistiques (25 décembre 2026)

**`python/content/stat-steps.mjs`**, module `stats-first-steps`, neuf activités `py9.stat-*` juste avant Statistics : `spread`, `median`, `day`, `chance`, `shuffle` (test A/B par mélange), `interval`, `again` (bootstrap), `early` (arrêt trop tôt, à réparer), `trust` (questions).

- Python simple, sans bibliothèque. Les fonctions qui tirent au sort reçoivent un générateur `rng` : même graine, même résultat.
- Les simulations sont comparées à la valeur exacte, avec une marge de plus de 4,5 erreurs types ; d'autres façons de tirer passent (`stat-steps.test.mjs`).
- Aucune compétence nouvelle.

## 17. Premiers pas avec les erreurs et les tests (25 décembre 2026)

**`python/content/test-steps.mjs`**, module `tests-first-steps`, huit activités `py9.fix-*` juste avant Errors, debugging and tests : `read` (questions), `print`, `first-test`, `edge`, `odd-cases`, `empty-tests` (des tests d'IA qui ne vérifient rien), `bug-first`, `hidden-error`.

- Les tests de l'apprenant sont joués sur la fonction juste puis sur des versions fausses, comme `py2.tests-cpa`.
- Les erreurs montrées dans les questions sont comparées à celles que Python donne vraiment (`test-steps.test.mjs`).
- Aucune compétence nouvelle.

## 18. Premiers tableaux NumPy (25 décembre 2026)

**`python/content/array-steps.mjs`**, module `arrays-first-steps`, neuf activités `py9.array-*` après pandas et avant les premières statistiques : `whole`, `mask`, `table`, `part`, `shares` (formes à réparer), `copy` (vue ou copie), `scores` (`@`), `scale`, `predict` (questions).

- NumPy est la seule bibliothèque demandée. Les tests ont toujours une table carrée, où une erreur d'axe reste silencieuse.
- D'autres écritures justes passent, et les réponses des questions viennent de NumPy (`array-steps.test.mjs`, joué par « Python scientific stack »).
- Aucune compétence nouvelle.

## 19. Premières dates (25 décembre 2026)

**`python/content/date-steps.mjs`**, module `dates-first-steps`, huit activités `py9.date-*` juste avant Dates, time series and automation : `between`, `latest`, `due`, `monday`, `month`, `holes` (à réparer), `zone`, `fair` (à réparer).

- Bibliothèque standard seulement. Fuseau fixe (heure d'hiver de Paris) ; l'heure d'été est traitée au module suivant.
- D'autres écritures justes passent (`date-steps.test.mjs`). Aucune compétence nouvelle.

La liste des modules de la page Python est rangée en quatre parties (`PARTS`, dans `content/index.mjs`).

## 20. Plans for the longest exercises

`python/plans.mjs` gives one way to build thirteen exercises whose solution adds
30 lines or more to the start code (`py3.pd-clean`, eight of Module 6, four of
Module 7). Each step has a text, a few lines to try and what they show. “Try step
n” puts those lines under the learner's code, runs it and compares. It replaces
the lines of another step, never lines that the learner wrote or changed.

A plan is a way to work, not help: it opens for everyone and is not recorded. It
lives outside the published exercises, so it needs no new version. The repair
`py7.debug-leakage` has none: its steps would name the bugs to find.
`plans.test.mjs` builds each exercise in the order of its plan. A new function
exercise of that size fails the test until it has a plan.

## 21. Un modèle de langage dans un programme (25 décembre 2026)

**`python/content/llm-steps.mjs`**, module `language-model-steps`, treize activités `py9.llm-*` à la fin du parcours : `cost` (tokens et prix, la conversation relue à chaque tour), `next-word` (un modèle minuscule), `memory` (tenir dans une limite), `label` et `json` (vérifier la réponse), `again` (nombre d'essais), `search` (trouver la page avant de demander), `quotes` (vérifier les citations), `exam` (comparer deux prompts), `actions` (à réparer : une lettre qui donne des ordres), `mixed` (à réparer : la conversation d'une cliente envoyée avec celle d'un autre), `two-prompts` et `trust` (questions).

Aucun modèle réel n'est appelé : `ask` est une fonction donnée à l'apprenant, avec des réponses préparées. Pas de réseau, pas de clé, pas de coût. Une notion ajoutée à la carte (`language-models-in-code`, extension Academy) et trois compétences (`write`, `debug`, `interpret`). `llm-steps.test.mjs` vérifie que d'autres écritures justes passent.

**Projet libre associé (`content/harbor-assistant.mjs`, `PRACTICE_TEMPLATES`) :** « Should an assistant sort the messages? ». Quarante messages triés à la main, les réponses enregistrées de deux prompts, trois fonctions à écrire (`sort_message`, `judge`, `month_cost`), puis une recommandation. Données : `tools/make-assistant-dataset.py`. Les chiffres du corrigé sont recalculés sans Python par `harbor-assistant.test.mjs`, qui exécute aussi le programme et refuse huit erreurs typiques.

## 22. Les toutes premières lignes (25 décembre 2026)

**`python/content/first-lines.mjs`**, onze activités `py0.first-*` au début du Module 0 : `print`, `order`, `name`, `quotes`, `error`, `change`, `sentence`, `list`, `total`, `choice`, `function`. Avant, le premier exercice demandait un pourcentage et le troisième une fonction : rien pour quelqu'un qui n'a jamais écrit de code. Les exercices publiés suivent, inchangés et dans le même ordre ; les modules gardent leur numéro.

Programmes de dix lignes au plus, aucune ligne plus large qu'un téléphone. Toutes prouvent seulement « Write a program that prints its result » : elles sont trop petites pour prouver les boucles ou les conditions. Une personne qui a déjà travaillé plus loin n'y est pas renvoyée ; une personne qui sait déjà coder a un lien pour les passer.

## 23. Les premières requêtes SQL (25 décembre 2026)

Quatre activités `py8.first-*` au début du module SQL : `columns` (`SELECT`), `rows` (`WHERE`), `order` (`ORDER BY`, `LIMIT`), `count` (`COUNT`, `SUM`, `AS`). Avant, la première requête demandait des colonnes, deux conditions et un double tri. Elles ont leur propre compétence, « Read one table in SQL », pour ne pas prouver à elles seules « Write SQL that filters, sorts and groups ». Tant que `ORDER BY` n'a pas été vu, l'ordre des lignes ne compte pas.

## 24. Premiers pas avec les classes (26 décembre 2026)

**`python/content/object-steps.mjs`**, module `objects-first-steps`, sept activités `py9.obj-*` après « Errors, debugging and tests » : `product`, `basket`, `shared` (à réparer), `stock`, `data` (`@dataclass`), `parent`, `choice` (questions).

- **Compétences ajoutées (3) :** `classes-and-objects.write`, `.debug`, `.read`.
- D'autres écritures justes passent, et les questions sont exécutées (`object-steps.test.mjs`).

## Du côté du serveur (26 décembre 2026)

**`python/content/server-steps.mjs`**, module `server-first-steps`, six activités `py9.srv-*` entre « Web data: first steps » et « Web & Data Engineering » : `route`, `order`, `own` (à réparer), `once` (webhook), `sign`, `trust` (questions).

- Une requête est un dictionnaire ou un texte donné à une fonction ; rien n'écoute le réseau.
- **Compétences ajoutées (3) :** `web-backends.write`, `.debug`, `.read`.

## Aller plus loin avec les fonctions (26 décembre 2026)

**`python/content/function-steps.mjs`**, module `functions-further`, cinq activités `py9.fn-*` après les classes : `key`, `yield`, `wrap` (décorateur), `once` (à réparer), `read` (questions).

- **Compétences ajoutées (4) :** `advanced-functions.write`, `.read`, `code-quality.debug`, `.read`.
