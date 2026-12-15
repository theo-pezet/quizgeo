# Finance Lab v1 — closure (Summit phase 5, lot D)

The Finance Lab is **coherent enough for Théo's daily use as a personal alpha**. It is not exhaustive, not a professional certification, and its evidence is practice data stored in one browser (not tamper-proof). Nothing here is deployed.

## 1. What v1 contains (computed by `node academy/tools/audit.mjs`)

9 chapters · 73 lessons · 3 missions · 173 exercise levels · 279 questions · 212/214 registry skills evaluated

| Chapter | Lessons | Missions |
|---|---|---|
| Mathematical Foundations | 6 | 0 |
| Business Finance | 10 | 0 |
| Acquisition Economics | 7 | 0 |
| Customer Economics | 6 | 0 |
| Budgeting & Forecasting | 11 | 1 |
| Applied Statistics | 12 | 0 |
| Marketing Experimentation | 11 | 1 |
| Advanced Marketing Analytics | 6 | 0 |
| Executive Decision-Making | 5 | 1 |

### Blocking (0)
None.

### Registry skills not evaluated anywhere (2)
- finance.paid-media-cac.interpret
- finance.ad-budget.decide

### Notes (1)
- chapter business still lists planned lessons: Income statement, Net profit

The audit is also a unit test (`content.test.mjs`): it fails on any blocking finding. Its rules:

- every lesson is in a chapter;
- every prerequisite exists and comes earlier in the programme;
- every evaluated skill is in the registry and can be reviewed outside missions;
- each lesson has ≥ 2 exercise levels, ≥ 2 questions and a worked example;
- each question-tested skill has ≥ 2 questions;
- each mission has a grid, a model answer and a brief that says the company is fictional.

## 2. Known gaps, kept on purpose

- **Two registry skills have no item:** `finance.paid-media-cac.interpret` and `finance.ad-budget.decide`. They come from the first CAC workspace, where interpretation and the budget decision are an open written recommendation. The Academy does not claim to grade open recommendations automatically, so they stay unassessed and the passport shows them as such.
- **Business Finance still lists two planned lessons**, *Income statement* and *Net profit*. They are useful but not needed by the later chapters (operating profit and cash are taught in Budgeting). They are kept visible as planned rather than written in a hurry.
- **Missions are not review items.** Each mission has one fixed case, and their skills are reviewed through lesson items.
- **Ratio metrics, clustered designs, sequential tests, multivariate regression and fitted MMM** are named, not taught. They belong to the Advanced track, in Python (PYTHON-WORKSPACE.md).

## 3. Sources and assumptions

- **Formulas and conventions:** PROGRAM.md §§1–10, with sources per chapter. Statistics are checked against SciPy/NumPy references (`tools/stats-reference.py`), and regression against `scipy.stats.linregress`.
- **Simulations:** world (SIM v1), cohort v1, forecast v1, stats v1 and quarter v1 are teaching models. Their simplifications are written in the lessons and briefs; they are not forecasts of a real business.
- **Every company and figure is fictional.** "Rules of thumb" (LTV/CAC 3, the SRM p < 0.001 threshold, 80% power) are presented as conventions, never as universal rules.

## 4. Ergonomics review (desktop 1280 px and phone 390 px, screenshots of this phase)

- **Fixed now:**
  - long data tables in the quarter scroll horizontally on phones instead of breaking words;
  - the quarter's radios sit on one line;
  - the mission panel shows the game's progress.
- **Accepted for v1:**
  - mission tabs wrap onto three lines on phones;
  - chapters 6 and 7 are long (11–12 lessons);
  - the dense debrief tables are best read on a computer.
- **Next, if alpha use confirms:**
  - a "continue where I stopped" entry per chapter;
  - a print-friendly mission report;
  - a compact phone layout for the debrief.

## 5. Alpha checklist (before any hosting, which needs Théo's explicit go)

- [x] `node --test "academy/**/*.test.mjs"` and the browser suite pass, and CI is green on the branch.
- [x] The closure audit has no blocking finding.
- [x] Saves:
  - versioned and validated;
  - unreadable saves are quarantined and never overwritten;
  - backups export and import with a merge (duplicates, conflicts where ours wins, extended games);
  - a second tab is read-only.
- [x] Published generators are fingerprinted, so a changed generator fails the tests.
- [x] No secret, no tracking, no network call from the Academy. Fonts and scripts are local.
- [x] CSV export is protected against formula injection, and the formula engine uses no `eval`.
- [ ] Théo uses it daily for one to two weeks and notes friction (not a code task).
- [ ] Hosting choice at zero cost (static), with the conditions in PROGRAM.md §7. **Not done: needs Théo's go.**
- [ ] A short "what this is / is not" page for any future tester, saying: practice data, not a certificate, a fictional company.
