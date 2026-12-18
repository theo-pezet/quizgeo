# Skilltrail — Mobile and Academy: roadmap of the common map

*Recorded in Summit phase 3, slice 2; updated in Summit phase 4, slice 1 (15 Dec 2026). A requirement and an architecture proposal. Only the schema is prepared (`curriculum/`, not in use); the mobile app is not modified.*

## 1. The requirement (Théo, Product Owner)

Skilltrail Academy must not become only a financial calculation platform.

- **The mobile app teaches**: concepts and knowledge, in short sessions.
- **Academy applies them**: exercises, simulations and real projects on a computer.

| Mobile (knowledge) | Academy (practice) |
|---|---|
| Finance, marketing analytics | Spreadsheets, financial analysis, budget reviews |
| SEO | Site audits, SEO strategies |
| Python | Programming, data analysis |
| HTML / CSS / JavaScript | Building sites and applications |
| AI | Building neural networks, small Transformers, RAG, agents |
| Management | Decisions and simulated professional situations |

- All mobile knowledge counts in the learner's overall path, but **not every lesson needs a dedicated PC exercise**.
- **One project can draw on several lessons**, sometimes from several subjects. For example, an SEO audit uses HTML, analytics and writing.
- The future common map links:
  - mobile lesson ids;
  - skill ids;
  - Academy practical activities;
  - prerequisites;
  - professional projects;
  - a teaching coverage status.

## 2. What exists today (ids only, observed in the repository)

- **Mobile.** Subjects (`marketing`, `ia`, `python`, `html`, `css`, `js`, `secu`) contain units (`mkt-analytics-1`, `py-3`…, 105 units). Units contain cards whose keys name a concept: `mkt-paid-1:def:marketing-roas`, `mkt-analytics-1:cloze:marketing-ctr`. Card keys are frozen by tests (`keys-v1.2.json`), so they are a stable base for references.
- **Academy.**
  - Lessons have ids such as `acq.roas-mer` and `bud.marginal`; exercises have ids within their lesson (`acq.roas-mer/roas`) and generators have versioned ids (`acq.roas@1`).
  - Missions have ids too (`mission.qbr`).
  - Skills have ids of the form `<domain>.<concept>.<facet>`. They live in a registry (`academy/skills.mjs`, version 7) designed from the start to become the common registry.
- **The gap.** Mobile has no Finance subject. The finance chapters in Academy rely on mobile's marketing analytics concepts: ROAS, CPA, CTR, AOV, subscription and repurchase.

## 3. Proposed architecture (Claude's opinion, for ChatGPT's review)

### Principle: map ids, never copy content

Each app keeps its own content and its own way of teaching. The map holds only **identifiers and typed links**. A definition, a question or an exercise is never duplicated in the map. That avoids two texts drifting apart.

### One small, versioned data package, in this repository

A folder `curriculum/` at the root, independent of both apps. It holds JSON with a JSON Schema and no runtime code:

| File | Holds | Owner |
|---|---|---|
| `skills.json` | Skill ids (`finance.roas.apply`…), labels (en, fr), facet, aliases (ids never change) | Shared; the Academy registry moves here |
| `concepts.json` | Concept ids shared by both apps (`roas`, `ctr`, `ltv`), each with its skills | Shared |
| `mobile.json` | Mobile unit or card-concept → concept ids (`marketing-roas` → `roas`) | Mobile side |
| `academy.json` | Academy lessons, exercises and missions → skill ids. Generated from `academy/content`, never typed by hand | Generated |
| `projects.json` | Professional projects: the skills they apply, the lessons they draw on, their prerequisites | Academy side |
| `coverage.json` | Not stored: computed by a script and published as a report | Computed |

### Links are typed and stay at the concept or skill level

- **Link types:**
  - `teaches`: a mobile card or unit teaches a concept;
  - `practises`: an Academy exercise practises a skill;
  - `applies`: a project applies a skill in context;
  - `requires`: a prerequisite between skills.
- **Concept or skill level, not card by card:**
  - mapping each of the ~1,900 mobile cards to exercises would be unmaintainable;
  - a card key already names its concept (`def:marketing-roas`), so the mobile mapping is mostly derived.

### Statuses: computed availability, explicit decisions (updated, phase 4)

ChatGPT's statuses are adopted, with one rule that separates facts from choices:

| Status | Kind | Meaning |
|---|---|---|
| **Practice available** | computed | At least one Academy exercise `practises` a skill of the concept |
| **Project available** | computed | At least one project `applies` a skill of the concept |
| **Theory only** | decision | Mobile teaches it; practice on a computer is not useful (reason required) |
| **Practice planned** | decision | Practice is needed, not built yet |
| **Academy extension** | decision | Taught in Academy with no mobile lesson (e.g. confidence intervals today) |
| **Unmapped** | default | No link and no decision yet |

- **Computed statuses** come from the existing activities, so they cannot go stale.
- **Decisions** carry a reason, an author and a date, and stay reviewable.
- A computed status takes precedence over a decision: once an exercise exists, "practice planned" shows as "practice available". The decision record is kept for history.

A script in each app's CI checks that every id in the map exists, and fails on dangling references. That lets the map evolve without silent breakage.

### Why not a database, a backend or a shared npm package now

- Zero cost, nothing to host.
- Both apps already validate their content with tests.
- JSON files read by tests in both CIs are enough.
- Revisit only if non-developers must edit the map: then a small editor that writes the same JSON.

### What to avoid

- Two registries of skills: the Academy registry becomes the shared one. The mobile app reads it later, when Théo decides; nothing changes on mobile now.
- Ids that encode a language or a title: ids stay English, kebab-case and permanent, with aliases.
- Linking content by text similarity: links are explicit and reviewed.
- "Coverage = number of exercises". A project that applies five skills in context can be worth more than ten drill exercises.

## 4. Order of work (proposal)

1. **Done (this slice).** Record the requirement and the architecture (this file).
2. **Prepared (phase 4, slice 1).**
   - `curriculum/schema.json` (proposal v0) and a two-concept example.
   - A test that checks that every id in the example exists: Academy lessons and exercises, skills, and mobile card keys, read-only from `keys-v1.2.json`. That test is the prototype of the dangling-id check.
   - Links carry `reviewedBy` and are never inferred from similar names or card keys.
3. **Next, after the mobile content is mapped and reviewed.** Move the Academy skill registry into `curriculum/` and generate `academy.json` from content. Academy only; no mobile change.
4. **Then.** Map the mobile **marketing** concepts that Academy finance uses (ROAS, CPA, CTR, AOV, retention, subscription). Produce the first coverage report.
5. **Later, with Théo's go for mobile changes.**
   - The mobile app reads `skills.json` to show "practise this on a computer".
   - Academy shows which mobile lessons prepare a project.
6. **Each new Academy lab** (SEO audit, Python data analysis, web building, AI builds) starts by listing the mobile concepts it applies. Projects come first; drill exercises fill the gaps.

## 5. Illustration (not the full map)

```
concept roas          teaches  ← mobile mkt-paid-1:def:marketing-roas, mkt-paid-1:cloze:marketing-roas
skill   finance.roas.apply  practises ← academy acq.roas-mer/roas, CAC workspace (Professional)
skill   acquisition.roas-mer.interpret  practises ← academy acq.roas-mer quick checks
project mission.qbr   applies  → customer.ltv-cac.apply, budget.marginal.apply, budget.scenario.apply …
status  roas: taught and practised; applied in mission.qbr through LTV/CAC
```

## 6. Depth tracks (recorded in Summit phase 4, slice 2)

Skilltrail will offer three depths. They are recorded here so that the shared map can tag skills by depth; **none of them is built now.**

| Track | For | Content | Environment |
|---|---|---|---|
| **Essential** | Marketing and business roles | Applied maths and statistics for marketing: the current Finance Lab, chapters 1–7 | Academy (sheets, demos) |
| **Advanced** | Analysts | Data analysis and deeper statistics: regression, bootstrap, sequential tests, Bayesian A/B, clustered and ratio metrics | Python workspace (pandas, SciPy, statsmodels; Pyodide or local) |
| **Engineering** | ML/AI builders | Mathematics for machine learning: vectors and matrices, derivatives and gradients, optimisation, probability distributions, information theory; evaluation statistics (paired tests, McNemar, bootstrap, multiple comparisons) | AI Engineering Lab (Python) |

- The same concept appears at several depths. For example, a confidence interval is computed in a sheet (Essential), by bootstrap (Advanced), and for model accuracy across benchmark samples (Engineering).
- In `curriculum/`, a skill will carry a `depth` tag. `requires` links will cross tracks (e.g. `ml.evaluation.paired.apply` requires `stats.confidence.apply`).
- **AI model comparisons:**
  - randomised user experiments use chapter 7's methods;
  - paired evaluations (two models, same examples) use paired methods (McNemar, paired bootstrap).
  - Taught in the Engineering track (PROGRAM.md §9).

## 7. After this slice: closing the Finance Lab v1, then other labs

1. **Scope the last two Finance Lab chapters**, small, to close v1. Proposal:
   - **Advanced Marketing Analytics** (5–6 lessons): attribution models and their biases; marketing mix modelling, the ideas behind it without fitting; geo experiments; customer segmentation (RFM); forecasting with seasonality. Each is linked to an Advanced-track Python follow-up.
   - **Executive Decision-Making** (4–5 lessons plus the "Run a quarter" mission on the multi-period simulator, SIM_VERSION 2): decisions under uncertainty, expected value and downside, portfolio of bets, communicating uncertainty to a board.
2. **Personal alpha hosting**, at zero cost, with Théo's explicit go (conditions in PROGRAM.md §7).
3. **The real mobile curriculum map**: concepts, decisions and links, reviewed.
4. **Web Development Lab**, **Python Workspace**, **AI Engineering Lab**, in an order set after the map. The Python Workspace is the natural next step, because it serves Advanced statistics and AI Engineering alike.

**Update (Summit phase 5).** Item 1 is done.

- Chapters 8 and 9 and the mission *Run a quarter* are written.
- The Finance Lab v1 is closed for personal alpha use (FINANCE-LAB-V1.md).
- The quarter simulator is QUARTER_SIM v1, separate from SIM_VERSION 1, which stays unchanged.

Next, in this order:

1. Théo's daily use for one to two weeks.
2. Alpha hosting, only with his explicit go.
3. The mobile curriculum map, starting with the Python content.
4. The Python Workspace prototype (PYTHON-WORKSPACE.md).

## 8. Forge (Python), tranche 1 — what changed in the plan

- **The mobile Python content is mapped.** The map is in `curriculum/python.json` and the report in PYTHON-CURRICULUM.md. It is the first real use of the `curriculum/` schema, and its ids are checked in CI.
- **The Python Workspace comes before the AI Engineering Lab.** The isolation design is a runner on a separate origin with a strict CSP (PYTHON-WORKSPACE.md §2). It was measured in a throwaway prototype.
- **Next (tranche 2), in this order:**
  1. Théo's package and phone measurements.
  2. Théo's decision on the runner's origin for hosting.
  3. The runner ported into Academy.
  4. Module 0 and the first project (UTM cleaner).
  5. Firefox and Safari isolation tests.
- **The Finance Lab is in use and maintenance:** observations are fixed when they come up, with no new chapters.

## 9. Forge tranche 2 — Python Workspace v1

Built:
- **The workspace:** runner on a separate origin, strict CSPs, validated messages, independent storage.
- **Content:** Module 0, Module 1 and the first project (UTM cleaner), all tested in real Python.
- **Isolation tests:** run in Chromium, Firefox and WebKit (CI).

Next (tranche 3, to agree):
1. Théo's daily use of Modules 0–1 and of the project on his own data.
2. Module 2 (errors, debugging, tests). Its debugging exercises can reuse `py-audit-1`'s style.
3. Show Python statuses in the Skill passport, with the same evidence rules.
4. Measure the scientific stack (Benchmark page) before Module 3 (pandas).
5. Hosting decision (PYTHON-WORKSPACE.md §4): needs Théo's go.

## 10. Forge tranche 3

**Done:**
- Review fixes.
- Module 2.
- The Python section of the Skill passport (policy `python@1`).
- Independent evolution of mobile and Academy (snapshot plus drift report).
- Module 3: standard-library first look, dataset and expected results. The pandas project is prepared but not offered.

**Next, to agree:**
1. Théo's measurement of the scientific stack (Benchmark page) and the decision to offer pandas.
2. IndexedDB storage and multi-file projects (PYTHON-WORKSPACE.md §6), before the pandas project.
3. A "Python reviews" page built on the passport's next-activity suggestions. It first needs a second activity for every skill.
4. Hosting decision (unchanged: needs Théo's go).

## 11. Forge tranche 4

**Done:**
- Scientific stack unblocked in GitHub Actions: packages fetched from official sources, sha256 verified, licences read, sizes and timings measured on the CI machine, cached without artifacts; two real bugs found and fixed (NumPy reload, pandas 3 NaN).
- Storage format 2 in IndexedDB with a verified, idempotent migration that keeps the `localStorage` copy.
- Multi-file projects (runner protocol, projects page, history, deleted files, `.zip` export and bounded import).
- Module 3 part 2 with pandas, and Project 2 — Campaign Performance Report.
- Python Reviews v1 and evidence policy `python@2`.

**Next, to agree:**
1. Théo tries tranche 4 (TESTING-PYTHON.md), including the pandas timing on his own computer.
2. A second activity for the skills that have only one (Reviews depend on it).
3. CodeMirror 6 behind a setting, for projects first.
4. Statistics with Python on the same dataset (SciPy already verified in CI), then NumPy.
5. An explicit "remove the old copy" action for the format-1 `localStorage` key, after a backup.
6. Hosting decision (unchanged: needs Théo's go).

## 12. Forge tranche 5

**Done:**
- Module 4 — Statistics with Python, and Project 3 — A/B Test Re-analysis.
- Module 5 — Dates, time series and automation, and Project 4 — Weekly Report Automation.
- A second activity for every skill that had one.
- CodeMirror 6 as an optional project editor.
- Maintenance: STORAGE.md aligned with python@2; NumPy re-initialisation clarified; the intermittent project test keeps its diagnostic (not seen again).

**Next, to agree (closing Forge):**
1. Module 6 — Web data, HTTP, APIs, HTML and SQL (recorded responses in the workspace, live calls only after export) and the SEO Crawl Audit and API Data Pipeline projects.
2. Module 7 — NumPy towards AI engineering, and the Churn Model from Scratch project.
3. A third activity for the core write skills.
4. A screen-reader check of CodeMirror before making it the default.
5. The closing audit of Python Workspace v1 (conditions in PYTHON-WORKSPACE.md §6b).
6. Hosting decision (unchanged: needs Théo's go).

## 13. Forge 6 (tranche 6) — Web & Data Engineering

**Done on `academy/forge-6` (base `academy/core` @ `10a2a4f`):**
- Module 6 — Web & Data Engineering, 15 activities: canonical URLs/link inventory, saved HTML + technical SEO audit, simulated HTTP statuses/retries/pagination/API keys, SQLite schema/queries/parameters, validation/dedup/idempotent load/deterministic CSV-JSON export, two interpretation question sets.
- Projects 5 (SEO Crawl Audit) and 6 (API Data Pipeline): multi-file templates with incomplete model files, hand-made own tests, deterministic local fixtures, 8-point self-assessment grids and model answers; both run and export locally through the isolated Runner without any live network, real key or HTML execution.
- Content integration: two Academy-extension concepts, 12 new skills (each evidenced by at least two activities), 15 appended frozen referentials and manifest entries (90 total), regenerated curriculum activities and map (Projects 5/6 available), updated UI templates.
- LOT 2 security/contract hardening: `academy/labs.mjs` now fails loudly when multiple available labs claim the same page, action, form or backup section, with documented naming/responsibility conventions and registry tests.
- Saved `.html` fixtures are supported as inert text data for projects and data files, never rendered or executed.

**Next, to agree (closing Forge):**
1. Module 7 — NumPy towards AI engineering, and Project 7 — Churn Model from Scratch.
2. A third activity for the core write skills; Projects 2–4 map-status convention review (unchanged in Forge 6).
3. A screen-reader check of CodeMirror before making it the default.
4. The closing audit of Python Workspace v1 (conditions in PYTHON-WORKSPACE.md §6b).
5. Hosting decision (unchanged: needs Théo's go).

## 14. Forge 7 (tranche 7) — Towards AI Engineering

**Done on `academy/forge-7` (base `academy/forge-6` @ `81d572b5bc42cd70df7392b25e58e3746ef612ff`):**
- Module 7 — Towards AI Engineering, 15 activities (13 coding/debug + 2 question sets): NumPy shapes/axes, boolean masks, broadcasting/matrix product, stable sigmoid, stable log-loss and gradients with finite-difference checks, gradient-descent training with L2, prediction and threshold boundary, leak-free split/scaling, confusion metrics with undefined None, majority baseline, validation cost threshold, validation-only early stopping, repair of AI-written leaky pipeline, model reading and AI-code audit questions.
- Project 7 — Churn Model from Scratch: template `churn-model` on synthetic reproducible Brightleaf Subscriptions dataset (1,000 customers, 27.7% churn, seed 7101), given loader/main/report, learner modules `churn/prepare.py`, `churn/model.py`, `churn/evaluate.py`, independent hand-made tests (4), 8-point grid, model answer with actual fixture figures, README/SYNTHESIS. NumPy + standard library only; no new package, no network, no PyTorch/TensorFlow/scikit-learn.
- Content/integration: 2 Academy-extension concepts (`logistic-regression-from-scratch`, `honest-model-evaluation`), 6 new skills each practised by ≥2 activities, 15 appended frozen referentials `py7.*@1` (manifest 91 → 106 entries; historical entries untouched), 103 activities / 61 skills / 55 concepts total.
- Project map correction: canonical `academy/python/content/projects.mjs` registry; `python-activities.json` now carries `availableProjects`; all implemented templates (Projects 2–7) plus Project 1's steps are `available` in the map, with non-regression tests and no historical proof/attempt change.
- Validation: content tests with all wheels, `forge7.test.mjs` (reviews, solution-seen with-help, backup/merge/history, dataset contract, map correction), browser tests for Module 7 exercise and Project 7, benchmark controls for stable sigmoid + Project 7 in the real Runner, capture of CP-014 and `test_warm_start_with_service_worker`.

**Next, to agree (closing Forge):**
1. Independent review of `academy/forge-7` and its draft PR to `academy/forge-6`, then closing audit of Python Workspace v1 (isolation probes in three engines, real storage migration/restore, two consecutive green scientific CI runs, Théo's own TESTING-PYTHON.md run and phone check of Finance Lab, no open intermittent failure).
2. A third activity for the core write skills where FORGE 7 did not already add one; keep `python@2` evidence policy and reviews.
3. Decide whether to start ATLAS or NEURAL on the common lab contract in a separate mission; neither is started here.
4. Decide UX-003 packaging/VERSION proposal (distinct packaging authorisation required).
5. Decide QA5 scope/hosting and Close Forge zero-cost options; no deployment is authorised by FORGE 7.
