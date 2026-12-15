# Python Workspace — v1 (Forge tranches 2–3)

**Status:**
- Built in Academy, in `academy/python/` (interface, storage, content) and `academy/python-runner/` (the runner, served on its own origin).
- The throwaway prototype of tranche 1 is still in `prototypes/python-runner/`, for reference and for its device **Benchmark** page.
- Nothing is deployed.

Related documents:
- `python/PROTOCOL.md`: the messages between Academy and the runner.
- `python/STORAGE.md`: the save format.
- `PYTHON-CURRICULUM.md`: the content and the map.
- `TESTING-PYTHON.md`: Théo's test procedure.

## 1. What exists

| Part | Content |
|---|---|
| Workspace page | Three columns: instructions (goal, "seen on mobile" units, files, three progressive hints, free documentation, the tests in full, solution on request); editor (a textarea: Tab and Shift+Tab indent, Enter keeps the indentation, Ctrl/⌘+Enter runs, Esc then Tab leaves the editor); results (status, console, error explanation, tests, images) |
| Actions | Run, Run the tests, Stop, Reset (with confirmation; the old code stays in the history), Export `main.py`, Export the project (`.zip`, last UTM step), backup export and import (Python page) |
| Error explanations | Plain English for 16 error types plus frequent special cases (text mixed with numbers, a `...` left in the code, `None` from a missing `return`, `int('12.5')`). They give the line in the learner's file and the mobile units that teach the error |
| Storage | `skilltrail.python.v1`, independent of the Finance Lab save (STORAGE.md): autosave, revision history, test runs, hints and solution, project grids, validated import |
| Content | Module 0 (12 exercises), Module 1 (6 exercises), Project 1 (the UTM cleaner, 6 steps), Module 2 (12 activities on errors, debugging and tests), and Module 3's first look at a dataset with the standard library (2 exercises). See PYTHON-CURRICULUM.md §3–4 |

**Python loads only when an exercise page opens.** The Finance Lab never creates the runner iframe and never requests Pyodide (tested). The Finance Lab single-file preview has no runner: its Python page explains how to start the local server.

**CodeMirror: not adopted, for now.** The enhanced textarea covers indentation, running from the keyboard and leaving the editor with the keyboard. CodeMirror 6 (MIT) would add syntax colours, bracket matching and line numbers, at the cost of a dependency to bundle and keep accessible. Proposal: decide after Théo's first week of daily use, if the textarea is the main friction.

## 2. Isolation and security (verified)

**Architecture** (validated in tranche 1):
- Academy embeds the runner, from **another origin**, in a hidden iframe.
- The runner runs Pyodide 314.0.8 in a module **Web Worker**.
- Messages follow protocol v1 and are validated on both sides.

| Requirement | What is in place | How it was checked |
|---|---|---|
| CSPs actually applied | Runner, as headers: `default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; img-src 'self'; style-src 'self'; frame-ancestors <Academy>; base-uri 'none'; form-action 'none'`, plus a `<meta>` fallback. Academy (proposed for hosting and applied by the local server): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; frame-src <runner>; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'` | The headers are read back in the browser tests. Finance Lab and Python pages are used under Academy's CSP with no violation reported |
| Origin and source of messages | Academy: `event.source` must be the iframe and `event.origin` the configured runner. Runner: `event.source` must be its parent and `event.origin` must be listed in `config.json`, then the first one is fixed | A message posted by Academy's own window during a run is ignored. Malformed messages are rejected with their reason |
| Request ids, stale replies | One run at a time, each with a random id. A reply with another id is dropped. A second run while one is active gets `busy`. A watchdog drops the run and rebuilds the runner if it stops answering | Code review and browser tests |
| Message sizes | Code ≤ 100,000 characters, tests ≤ 60,000, 5 files of at most 2 MB each, timeout 0.1–60 s, `argv` ≤ 10 × 200. Output in blocks of at most 16,000 characters, 100,000 per run, then a visible truncation note. At most 50 test results, with each field capped | Browser tests (rejections, output cap) |
| Files given to Python | Only the files of the open exercise, copied into a `/data` folder that is emptied before every run | Browser test: `os.listdir('/data')` shows only those files |
| Text and image output | Text is inserted with `textContent` only, and test results are escaped. An image must be base64 PNG and is shown in an `<img>`. **HTML or SVG from Python is never inserted** | Code review. No figure-producing package is offered yet |
| Academy saves protected | The runner never receives a save. Python cannot read `localStorage`, the DOM, IndexedDB or the Cache API, cannot evaluate JavaScript, and cannot fetch Academy's files | The isolation probes run in Chromium, Firefox and WebKit (below), and the Academy save is checked unchanged |
| Cookies | Neither Academy nor the runner sets any cookie, and no response carries `Set-Cookie`. For hosting, see §4: the runner should not share a site with anything that has cookies | Browser test (headers, `document.cookie`) |
| Network | The CSP blocks every connection outside the runner origin. The runner origin holds only static, public files | Probes: fetch to Academy, fetch to the internet, WebSocket |
| Forced stop and recovery | `KeyboardInterrupt` first (with isolation), then `terminate()` and a new worker. The code is saved by Academy before each run | Browser test: an endless loop is stopped, then code runs again |

**Browsers:**
- **Chromium:** Chrome 158, the environment of this work.
- **Firefox and WebKit:** Playwright's builds, in GitHub Actions; this environment cannot download them. In WebKit, a fetch refused by the CSP did not fail: it never answered, and the time limit stopped the run. Nothing was read either way.
- **Playwright's WebKit is not Safari.** No real Safari test was done.

**Not promised:**
- **Absolute isolation:** it rests on browsers' same-origin policy and CSP.
- **A strict memory limit:** `terminate()` stops code, it does not cap memory, and a tab can still be killed by the browser.
- **Tamper-proof tests:** learner code runs before the tests in the same interpreter and can interfere with them.

### Interpreter state (tranche 3)

A new Python namespace is **not** a new interpreter. Learner code can change modules, builtins, `sys` settings, the environment, and files outside `/data`. What we do:

- **Every test run uses a fresh interpreter.** A spare worker is prepared after each run, so the switch is usually instant.
- **Plain runs reuse the interpreter after a partial reset:**
  - modules first imported by learner code are dropped;
  - builtins, `sys.path`, the recursion limit, trace and profile functions, the environment and the current folder are restored;
  - `/tmp` and `/home/learner` are emptied.
- **Not reset:** a change to a module that Pyodide itself had already loaded (for example `json`) survives a plain run. A test proves this limit; it is the reason why test runs start fresh.

**Test reports.** Only the exercise's own tests are run and reported. Their names are parsed from the exercise's test source, on both sides. A `test_` function written by the learner is never reported, and a missing expected test fails. Learner code still runs before the tests in the same interpreter and could interfere with them: the tests remain feedback, not tamper-proof certification.

**Start-up.** A runner that does not answer within 60 s is removed, the learner sees why, and a "Try again" button starts it again. When Python cannot load at all, the runner says so instead of retrying forever.

## 3. Evidence: Python policy `python@1` (`python/evidence.mjs`, tranche 3)

**Skills.** Skills are named `python.<concept>.<facet>` (`python/skills.mjs`). The facets are:
- **read**: read and understand code;
- **write**: write code;
- **debug**: debug and repair;
- **test**: build tests;
- **apply**: apply in a project;
- **interpret**: interpret professionally.

Every expected test or question of every activity names **one** skill. A program that passes does not show every notion it uses: it shows the skills its tests were written for, on the cases they check.

**What counts:**
- Test runs and answered questions are evidence. Plain runs are not.
- A skill is shown in an attempt when all its tests in that attempt pass, and it has at least one test.

**Help is contextual:**
- Hints or the solution seen on the **same** activity make an attempt "with help".
- That help stops counting once the learner has reset the activity **and** at least 7 days have passed. Writing it again from the start later is independent. Seeing a solution therefore never blocks a future independent proof forever.
- Documentation, Stop and crashes never count against the learner.

**Generalisation versus new proof.** The same code passing again on new data (a new seed, with no reset since an earlier success) checks generalisation. It is shown separately and is not a new proof. Running a saved program again is not writing a new one.

**Retention.** It requires independent success on **two different activities** that show the same skill, **at least 7 days apart**. The passport suggests the next activity, dated from when it would count.

**Records:**
- Records are never rewritten: the policy is computed from them, and its version is shown.
- Attempts recorded before policy 1 (without per-test results) are kept and not read.
- The Finance Lab's evidence policy is separate and unchanged.

**Projects** are assessed by a review grid (self-assessment, and a reviewer if there is one). They are never scored automatically.

**In the Skill passport:**
- A separate "Python" section lists the skills by facet, with their status, proofs, generalisations, the next useful activity, and the project grid.
- Finance and Python evidence are never mixed.

## 4. Hosting proposal (no change made; needs Théo's go)

| | Proposal | Why |
|---|---|---|
| Academy | `academy.<Théo's domain>`: a free static project (for example Cloudflare Pages) with `academy/_headers.example` filled in | Théo's domain and brand; static files only |
| Runner | A **separate registrable domain**, e.g. the free `<project>.pages.dev` address of a second static project, with `python-runner/_headers` (CSP with `frame-ancestors https://academy.<domain>`) | A subdomain of the same domain is the same *site*: cookies set for the parent domain would be sent to it, and some protections apply per site. A different site avoids both, at zero cost |
| Configuration | Academy: `python/runner-origin.json` holds the runner's origin. Runner: `config.json` → `hostOrigins` holds Academy's origin. Pyodide files are copied into the runner project by `fetch-pyodide.sh` before upload | Both are static files, and nothing secret is involved |

- **Zero euro:** two free static projects, with no backend and no paid add-on.
- **To decide with Théo:**
  - the domain;
  - whether the Pyodide files (13.5 MB) live in the runner project (preferred: offline use and no third party) or come from the Pyodide CDN;
  - the access (public or private alpha).
- **Local development does not depend on any of this:** `python3 academy/tools/serve-python.py`.

## 5. Scientific stack (tranche 3 check): not available here, not claimed

| Package | In Pyodide 314.0.8's lock file | Licence (as published by each project; to confirm from the wheel metadata at download) | Size and load time |
|---|---|---|---|
| NumPy 2.4.6 | yes | BSD-3-Clause | not measured |
| pandas 3.0.2 (+ python-dateutil, pytz, six, tzdata) | yes | BSD-3-Clause (dateutil: Apache-2.0/BSD; pytz: MIT) | not measured |
| matplotlib 3.10.8 (+ contourpy, cycler, fonttools, kiwisolver, packaging, pillow, pyparsing) | yes | Matplotlib licence (PSF-based, BSD-compatible); dependencies MIT/BSD/Apache-2.0/HPND | not measured |
| Pyodide itself | — | MPL-2.0 | core measured in tranche 1 |

**Why nothing is measured.** These wheels are built for Pyodide's platform (`pyemscripten_2026_0_wasm32`) and are not published on npm or PyPI. They come from the Pyodide CDN or the GitHub release archive, and this environment cannot reach either (blocked by its network policy, checked in tranche 1). Nothing is claimed beyond the lock file's contents.

**What is ready instead:**
- the dataset;
- its expected results, computed twice independently (Python standard library and JavaScript);
- Module 3's standard-library first look (offered);
- the pandas project, specified step by step but not offered (`PANDAS_DRAFT`).

**To unlock it:**
1. Run `FULL=1 ./fetch-pyodide.sh` and the Benchmark (`prototypes/python-runner/`) on Théo's computer.
2. Copy the wheels into `python-runner/pyodide/` with their sha256 checked.
3. Allow them in `worker.mjs` (`PACKAGES`).
4. Measure the load time when cached and uncached.
5. Then write the pandas steps' tests against the same expected figures.

## 6. Opinions requested (tranche 3)

- **A Python review mode: yes, but as "new activity for the same skill", not as replaying an old exercise.** Re-running saved code proves nothing about memory. The passport already proposes the next activity once 7 days have passed. A light "Python reviews" page (due skills, one new activity each) can reuse it. It needs about two activities per skill; Modules 0–2 have that for the main *write* and *debug* skills, but not yet for every one.
- **Behaviour tests versus competence.** Tests prove behaviour on the tested cases, with new data drawn each run to catch hard-coding. Competence is a claim about the person; it needs the context of how the tests were passed (help, reset, interval, a different activity). That is why each test names a skill, and why the passport separates *shown with help*, *on your own*, *generalises* and *retained*.
- **IndexedDB: before Module 3 offers datasets or multi-file projects, not before.** Today's data (code under 100 kB, a few thousand records) fits `localStorage`, and the format is versioned. The migration will copy `skilltrail.python.v1` into IndexedDB, keep the old key until the copy is verified (as Academy did for its saves), and be tested on real exported backups.
- **Multi-file projects.** A project is a set of files (`main.py`, modules, `tests/`, `data/`) with one entry point, all stored in Academy and sent per run within the existing message limits. The runner writes them under `/project`, puts it on `sys.path`, and runs the entry point. Tests import the learner's modules. The export is the `.zip` that already exists. Build this with Module 3, together with IndexedDB.
- **Independent mobile updates.** Settled in curriculum/README.md:
  - Academy reads a committed snapshot;
  - drift is reported, not imposed;
  - aliases preserve old links;
  - evidence never depends on mobile question keys.
- **Transition to scientific analysis.** Standard library first (offered now), then pandas on the **same** dataset and the **same** expected figures. The learner sees that pandas gives the same answer faster, not a different one. Charts come last, with honest-chart checks (axis from zero, titles, units).

## 7. Measurements

The only figures are those of tranche 1, measured on a cloud VM with headless Chrome. They are **not** Théo's computer or phone.

The scientific stack (NumPy, pandas, matplotlib, SciPy) is not offered and not measured. It will be measured before it is integrated, with the prototype's Benchmark page (`prototypes/python-runner/`, procedure in `TESTING-PYTHON.md`, optional).
