# Python Workspace — v1 (Forge tranche 2)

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
| Content | Module 0 (12 exercises), Module 1 (6 exercises) and Project 1, the UTM cleaner, in 6 steps (PYTHON-CURRICULUM.md §3) |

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

## 3. Evidence (Bedrock rules, applied)

- Running a program is not evidence.
- A test run is evidence of correct behaviour **on the tested cases**. Each function exercise also tests **new data drawn at every test run** (seeded).
- Hints and the solution are recorded separately, and the status says what happened: *on your own*, *with n hints*, *after the solution*, then *again on new data*.
- Documentation, Stop and runtime crashes are never held against the learner.
- The project is assessed with a grid of seven criteria: self-assessment and review, not evidence.
- Python results are not yet shown in the Skill passport. Linking them is a tranche 3 decision.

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

## 5. Measurements

The only figures are those of tranche 1, measured on a cloud VM with headless Chrome. They are **not** Théo's computer or phone.

The scientific stack (NumPy, pandas, matplotlib, SciPy) is not offered and not measured. It will be measured before it is integrated, with the prototype's Benchmark page (`prototypes/python-runner/`, procedure in `TESTING-PYTHON.md`, optional).
