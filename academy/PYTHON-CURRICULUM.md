# Python in Skilltrail: map of the mobile content and Academy programme proposal (Forge tranche 1)

**Status:** lots A and B, for review by ChatGPT and Théo. Nothing in the mobile app was changed. No Academy Python content is built yet.

**Files:**
- `curriculum/inventory/mobile-python.json` is the snapshot of the mobile content, generated read-only by `academy/tools/mobile_python_inventory.py`.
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
There are 50 concepts, each with a dated, reviewable decision:

| Decision | Concepts | Detail |
|---|---|---|
| Practice planned | 42 | 36 in the browser workspace; 2 on the learner's computer (local environment, scheduling); 4 in later labs (Git, FastAPI, the training loop, transformers) |
| Theory only | 2 | `user-input`, `modules-and-packages` |
| Academy extension | 6 | writing from scratch, descriptive statistics, statistical tests, time series, data validation, reproducible analysis |

The map also has 79 `teaches` links from mobile, and 56 `applies` links from 7 proposed projects. **Every link was written after reading the unit**, never inferred from a name. Each one is marked as reviewed by Claude, pending confirmation by Théo and ChatGPT.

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
| 6 | **Web data** — HTTP and APIs on recorded responses, parsing saved HTML, SQLite | `py-12`, `py-http-1`, `py-web-1`, `py-sql-1` | no live network in the browser | **Project 5 — SEO crawl audit** (prepares the SEO track); **Project 6 — API data pipeline** (run live locally) |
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
