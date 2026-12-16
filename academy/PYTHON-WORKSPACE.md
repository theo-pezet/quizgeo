# Python Workspace — v1 (Forge tranches 2–4)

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
| Storage | Format 2 in IndexedDB (`skilltrail-python`), migrated from `localStorage` (`skilltrail.python.v1`, kept), independent of the Finance Lab save (STORAGE.md): autosave, revision history, test runs, hints and solution, projects, grids, validated import |
| Projects (tranche 4) | Multi-file projects: files and folders, an explicit entry point, data files, the learner's own test files, README; history per file, deleted files kept and restorable, export `.zip`, bounded `.zip` import (§2) |
| Reviews (tranche 4) | Python Reviews v1: pick a skill, get another activity, start from its starting code (§3) |
| Content | Module 0 (12 exercises), Module 1 (6 exercises), Project 1 (the UTM cleaner, 6 steps), Module 2 (12 activities on errors, debugging and tests), Module 3 part 1 (standard library, 2 exercises), Module 3 part 2 with pandas (5 activities) and Project 2, the Campaign Performance Report. See PYTHON-CURRICULUM.md §3–5 |

**Python loads only when an exercise or project page opens, and the scientific packages only when code imports them.** The Finance Lab never creates the runner iframe and never requests Pyodide (tested). The Finance Lab single-file preview has no runner: its Python page explains how to start the local server.

**CodeMirror: still not adopted** (opinion in §6). The enhanced textarea covers indentation, running from the keyboard and leaving the editor with the keyboard. CodeMirror 6 (MIT) would add syntax colours, bracket matching and line numbers, at the cost of a dependency to bundle and keep accessible. Proposal: decide after Théo's first week of daily use, if the textarea is the main friction.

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
| Message sizes | Code ≤ 200,000 characters (one project file), a project ≤ 30 files and 5 MB, tests ≤ 60,000, 5 files of at most 2 MB each, timeout 0.1–60 s, `argv` ≤ 10 × 200. Output in blocks of at most 16,000 characters, 100,000 per run, then a visible truncation note. At most 50 test results, with each field capped | Browser tests (rejections, output cap) |
| Files given to Python | Only the files of the open exercise, copied into a `/data` folder that is emptied before every run; for a project, only the open project's current files, under `/project`, emptied before every run | Browser tests: `os.listdir('/data')` and `os.listdir('.')` show only those files; a second project does not see the first one's |
| Text and image output | Text is inserted with `textContent` only, and test results are escaped. An image must be base64 PNG and is shown in an `<img>`. **HTML or SVG from Python is never inserted** (matplotlib figures are rendered to PNG inside the worker) | Code review; CI benchmark (a matplotlib figure arrives as PNG) |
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

### Projects and imports (tranche 4)

- **Paths** (`python/projects.mjs`, checked again by the runner): relative, at most two folder levels, segments of `[A-Za-z0-9_.-]` not starting with a dot, no `.` or `..`, no backslash, at most 120 characters; types from the extension (`.py`, `.csv`, `.json`, `.txt`, `.md`); two paths that differ only by case are refused; a `.py` file named like a library module (`pandas.py`, `csv.py`…) is refused with the reason, because it would be imported instead of the library.
- **Sizes:** 30 files, 200,000 characters per code file, 2 MB per data file, 5 MB per project, 30 revisions per file.
- **Every change is transactional:** applied to a copy, validated, then stored; a refused change leaves nothing half-done.
- **ZIP import** (`python/unzip.mjs`, no dependency): archive ≤ 6 MB, ≤ 200 entries; ZIP64, encryption and methods other than stored/deflate refused; absolute paths, `..`, backslashes, drive letters, links and special files refused; one top folder is removed (our exports have one); system files (`__MACOSX`, `.DS_Store`, `__pycache__`, `.pyc`) skipped and counted; every file must be UTF-8 text. **Sizes written in the archive are not trusted:** decompression runs through the browser's `DecompressionStream` and stops as soon as a file or the total exceeds the limits, so a zip bomb costs at most the limits; a declared ratio above 200:1 is refused early. An import always creates a new project (never overwrites one).
- **The runner receives only the open project's files**, never the save; origins and CSPs are unchanged.

### Interpreter state (tranche 3)

A new Python namespace is **not** a new interpreter. Learner code can change modules, builtins, `sys` settings, the environment, and files outside `/data`. What we do:

- **Every test run uses a fresh interpreter.** A spare worker is prepared after each run, so the switch is usually instant.
- **Plain runs reuse the interpreter after a partial reset:**
  - modules first imported by learner code **from its own files** (`/project`, `/data`, `/tmp`, `/home/learner`) are dropped, so edits are picked up. Library modules stay (see "NumPy and re-imports" below);
  - builtins, `sys.path`, the recursion limit, trace and profile functions, the environment and the current folder are restored;
  - `/tmp` and `/home/learner` are emptied.
- **Not reset:** a change made to a library module (standard library or package, for example `json.dumps = None`) survives a plain run. A test proves this limit; it is the reason why test runs start fresh.

**NumPy and re-imports (clarified in tranche 5).** `import numpy` a second time is fine and instant (3–4 ms in CI): Python reuses the loaded module. What fails is *re-initialising* it: if `numpy` is removed from `sys.modules` and imported again **in the same process**, NumPy refuses with `ImportError: cannot load module more than once per process`. This is NumPy's own guard for its compiled extension, not a Pyodide bug — the same command fails in desktop CPython (checked: CPython 3.13, NumPy 2.5). Desktop users never see it because each `python script.py` is a new process. We met it because of our interpreter life cycle: a Pyodide worker keeps one interpreter, and tranche 3's partial reset dropped every module imported by learner code, NumPy included. Since tranche 4 the reset drops only the learner's own modules, and test runs still get a fresh interpreter (a new worker).

**Test reports.** Only the exercise's own tests are run and reported. Their names are parsed from the exercise's test source, on both sides. A `test_` function written by the learner is never reported, and a missing expected test fails. Learner code still runs before the tests in the same interpreter and could interfere with them: the tests remain feedback, not tamper-proof certification.

**Start-up.** A runner that does not answer within 60 s is removed, the learner sees why, and a "Try again" button starts it again. When Python cannot load at all, the runner says so instead of retrying forever.

## 3. Evidence: Python policy `python@2` (`python/evidence.mjs`, tranches 3–4)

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
- **Hints** stop counting once the learner has reset the activity **and** at least 7 days have passed.
- **A seen solution never expires on that activity (python@2, tranche 4).** Under python@1 it expired like hints, so "see the solution, reset, wait a week, retype it" became an independent proof on that same exercise: memory of one solution, not the skill. Now independent proof after a seen solution has to come from **another activity** — which is what Reviews offer. The same records read with python@1 still give the old result (tested); nothing was rewritten.
- Documentation, Stop and crashes never count against the learner.

**Generalisation versus new proof.** The same code passing again on new data (a new seed, with no reset since an earlier success) checks generalisation. It is shown separately and is not a new proof. Running a saved program again is not writing a new one.

**Retention.** It requires independent success on **two different activities** that show the same skill, **at least 7 days apart**. The passport suggests the next activity, dated from when it would count.

**Python Reviews v1 (tranche 4).** A page lists the skills already shown. For each: status, first success (activity, date, with or without help), successes on new data, reviews passed, and how many activities practise the skill. "Review with …" opens **another activity** — never one already passed on one's own for that skill, never one whose solution was seen — **from its starting code** (the saved code, if any, goes into the history as a reset; it is never reused). Hints and documentation stay available and are recorded as always. The attempt keeps its context (`context.review = skill`). There is no schedule, no streak and no penalty. When fewer than two activities practise a skill, the page says that retention cannot be checked yet; when all are done, it says there is nothing new to review with. **Reset + 7 days on the same activity never gives retention** (retention needs two different activities; tested with repeated resets).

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

## 5. Scientific stack (tranche 4): unblocked in GitHub Actions, offered lazily

**How.** This environment cannot download the Pyodide packages (CDN and GitHub releases blocked). GitHub Actions can: the workflow `.github/workflows/python-scientific-stack.yml` (push on `academy/forge` touching the runner, the Python content, the tools or the scientific tests, or by hand):
1. fetches the Pyodide core (npm) and the packages with `academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib scipy` — dependencies resolved from Pyodide's lock file, downloaded from the official CDN (`cdn.jsdelivr.net/pyodide/v314.0.8/full/`), falling back to the official release archive; **every wheel is checked against the sha256 in the lock file**, and only verified wheels are written;
2. caches the wheels with `actions/cache` (key: Pyodide version + hash of the lock file);
3. writes the packages report (version, size, sha256, licence fields and licence files found in each wheel) and the benchmark to the job summary;
4. runs `academy/tests/scientific/bench.py` in Chromium through the real runner and the real client;
5. runs the content tests with the packages present, so the pandas exercises' solutions, starters and wrong answers are checked **in Pyodide**.

No artifact is uploaded, no secret is used, no binary is committed: the wheels stay in the cache. Results are read from the logs and the summary.

**Free-tier limits (GitHub docs, December 2026).** Standard GitHub-hosted runners are free and unmetered on public repositories (this one is public). The Actions cache is a separate allowance of 10 GB per repository; the wheels take 31.5 MB of it. Artifact storage (500 MB on GitHub Free) is not used; logs and job summaries do not count towards storage. Larger runners would be billed even on public repositories: the workflow uses `ubuntu-latest`. If the repository became private, each run (about 3–4 minutes) would draw on 2,000 free minutes a month.

**Packages (Pyodide 314.0.8, Python 3.14.2, all sha256 verified in CI):**

| Package | Version | Size | Licence (from the wheel's metadata) |
|---|---|---|---|
| numpy | 2.4.6 | 2.96 MB | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 |
| pandas | 3.0.2 | 4.18 MB | BSD-3-Clause |
| python-dateutil · pytz · six | 2.9.0.post0 · 2026.1.post1 · 1.17.0 | 0.23 · 0.51 · 0.01 MB | Apache-2.0 / BSD-3-Clause (dual) · MIT · MIT |
| matplotlib | 3.10.8 | 6.98 MB | Matplotlib licence (PSF-based, BSD-compatible) |
| contourpy · cycler · fonttools · kiwisolver · packaging · pillow · pyparsing | | 0.12 · 0.01 · 1.15 · 0.04 · 0.10 · 1.04 · 0.12 MB | BSD-3 · BSD-3 · MIT · BSD-3 · Apache-2.0 OR BSD-2-Clause · MIT-CMU · MIT |
| scipy | 1.18.0 | 14.03 MB | BSD-3-Clause |

Downloads per first use: **pandas ≈ 7.9 MB** (with NumPy and its three dependencies), **matplotlib ≈ 9.6 MB more**, SciPy 14 MB more (not used by any activity yet). All 14: 31.5 MB.

**Redistribution.** Every licence above is permissive: serving the unmodified wheels is allowed provided the copyright and licence notices travel with them — they do, inside each wheel's `.dist-info` (the report lists the licence files found). Pyodide itself is MPL-2.0: unmodified files can be served; its source is public. If Academy is hosted, the wheels are copied into the runner project by the same script (with the same checks), never committed to this repository.

**Measurements (CI machine — GitHub-hosted Linux runner, 4 vCPUs, headless Chromium 153, loopback network; not Théo's computer or phone):**

| Step | Wall time | Of which loading packages |
|---|---|---|
| Python ready + print | 10 ms | — |
| `import numpy` (first) | 0.6–0.9 s | 0.27–0.33 s |
| `import numpy` again, same interpreter | 3–4 ms | 0 |
| `import pandas` + read the dataset | 2.2–2.8 s | 0.38–0.40 s |
| KPIs by channel with pandas | 30–45 ms | 0 |
| `import matplotlib` + a chart (PNG returned) | 2.0–2.3 s | 0.35–0.40 s |
| `import scipy` + a t-test | 3.3–3.8 s | 1.1–1.2 s |
| Test run (fresh interpreter): pandas again, from the browser cache | 2.7–3.1 s | 0.58–0.68 s |
| Project 2: its own tests (fresh interpreter) | 3.0 s | — |
| Project 2: `python main.py` | 1.6 s | — |

Checked in each run: no wheel is requested before code imports a package; pandas KPIs equal the standard-library reference; matplotlib returns a PNG figure; SciPy works; Project 2's own tests pass and `main.py` prints the reference KPIs. Ranges cover the successful runs of this tranche; the first runs (bb1c2e1, 935eda9) failed and found two real problems: NumPy cannot be re-initialised in a process once removed from `sys.modules` (§2), and pandas 3 reads empty cells as NaN even with `dtype=str`. On a phone, expect several times slower; Théo's own measurement remains optional (TESTING-PYTHON.md).

**In the workspace.** The runner offers only the packages whose wheels (and dependencies) are present (`serve-python.py` → `config.json`). They load at the first `import` (`loadPackage`), with a status line "Loaded pandas in 0.4 s". The Finance Lab never creates the runner; Modules 0–3 part 1 import nothing from these packages (a content test checks that `requires` matches the imports). Without the wheels, an import says plainly that this copy of the workspace does not have them and how to add them.

**Local procedure (Théo, optional, if he wants pandas locally):**
```
cd academy/python-runner && ./fetch-pyodide.sh && cd ../..
python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib --report /tmp/packages.json
python3 academy/tools/serve-python.py
```
The second command needs access to `cdn.jsdelivr.net` (or `github.com` releases); it verifies every sha256 and writes nothing unverified. `python3 academy/tests/scientific/check_content_cpython.py` checks the pandas exercises with a local CPython that has pandas (developer check; the authoritative one runs in Pyodide in CI).

## 6. Opinions requested (tranche 4)

- **GitHub Actions for the scientific stack: yes, as the place where packages are fetched, verified and measured** — not as a host. It has the network this environment lacks, costs nothing on a public repository, keeps wheels in a cache rather than in Git, and leaves a written trace (summary, logs) of every check. Its numbers describe a CI machine only.
- **Free-tier limits that matter here:** the 10 GB cache (31.5 MB used; entries unused for 7 days are evicted, the next run downloads again — 30 s); artifacts (500 MB, deliberately unused); larger runners (never use them). Nothing else is close.
- **IndexedDB migration.** Done as proposed: copy, verify, mark, keep the old key. I prefer keeping the `localStorage` copy until Théo has used format 2 for a while and exported a backup; deleting it can be a later, explicit button ("remove the old copy"), never automatic.
- **Multi-file architecture.** One document per learner (projects inside the Python save) is right at this size (5 MB per project, a few projects). If projects grow (datasets of tens of MB), store data files as separate IndexedDB records referenced by hash, and keep code in the document. Not needed now.
- **CodeMirror after multi-file: now worth trying,** behind a setting, for projects first. Several files and longer modules make line numbers, bracket matching and colours more valuable than in 15-line exercises. CodeMirror 6 is MIT and can be vendored (no CDN). Keep the textarea as the accessible fallback, and test with keyboard and screen reader before switching the default.
- **Python Reviews.** Built as "another activity for the same skill", with python@2 closing the memorised-solution path. The limit is content: several skills have one activity only, and the page says so. The next content effort should add a second activity to the skills Théo uses most, rather than more first activities.
- **Towards Statistics with Python.** The same dataset again: descriptive statistics by channel (distribution of weekly CPA, median vs mean), then a comparison of two channels with a test whose assumptions are stated (and never "p = P(H0 true)"). SciPy is already verified in CI; it costs 14 MB more, so load it only in that module.
- **Towards NumPy and AI engineering.** NumPy first as "what pandas stands on" (arrays, vectorised operations, broadcasting) on the same data; then a small, honest modelling step (a linear model of conversions on spend, with a train/test split) before any AI library. Large libraries (scikit-learn ≈ 10 MB+ in Pyodide, no deep-learning frameworks) should be measured in CI first, exactly like this tranche.

## 7. Measurements

- Tranche 1: cloud VM, headless Chrome (core only).
- Tranche 4: GitHub Actions, headless Chromium (scientific stack, §5).

**None of these is Théo's computer or phone.**
