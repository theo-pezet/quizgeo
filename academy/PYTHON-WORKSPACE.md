# Python Workspace — architecture (Forge tranche 1: prototype results and decisions to review)

**Status:**
- The proposal from Summit phase 5 has been revised after ChatGPT's review and after a throwaway prototype (`prototypes/python-runner/`).
- No workspace exists in Academy yet. The real interface and the first module will be validated together after this tranche.
- The programme and the map of the mobile content are in PYTHON-CURRICULUM.md.

## 1. Decisions already validated (ChatGPT, Forge brief)

- Real Python with Pyodide, loaded only when the workspace opens and never on the Academy home page.
- Execution off the main thread.
- The learner's code stored separately from Academy saves.
- Exercises and environments versioned.
- Export to a local Python for heavier projects.

## 2. Isolation: correction to the Summit proposal

**ChatGPT is right: a Web Worker alone is not a security boundary.** In the prototype, without further measures, Python could reach these worker APIs through `import js`:

- `fetch`;
- IndexedDB and the Cache API;
- `pyodide.code.run_js` (JavaScript `eval`).

None of them gives access to the page's DOM or `localStorage`, but they share the page's **origin**. If the worker ran on Academy's origin, Python could read and write anything Academy stores in IndexedDB or the Cache API, and could send it anywhere.

**Proposed design (tested in the prototype):**

```
Academy page (origin A)                         Runner page (origin B, iframe)            Worker (origin B)
 editor · tests · saves (skilltrail.python.v1)   validates messages · limits · restarts     Pyodide · learner code
        └── postMessage {v:1,…} ──────────────▶  checks e.origin === A, e.source === parent ──▶ run
        ◀── output / figures / done ─────────── capped, schema-checked ◀──────────────── stdout/stderr
Academy checks e.origin === B and e.source === the iframe.
```

1. **A distinct origin for the runner.** Python then runs where nothing private exists: Academy's storage is on another origin, which the same-origin policy keeps out of reach.
2. **A strict Content-Security-Policy on every runner response:**
   - `default-src 'none'`;
   - `script-src 'self' 'wasm-unsafe-eval'` (WebAssembly allowed, JavaScript `eval` refused);
   - `connect-src 'self'` (no request to any other origin);
   - `worker-src 'self'`;
   - `frame-ancestors <Academy origin>` (only Academy can embed it).
3. **Explicit, validated messages in both directions.** Each side checks the exact origin and the source window, the version, the type, the sizes and the file names. Anything else is ignored or rejected.
4. **Defence in depth inside the worker.** Network and storage APIs the learner does not need are removed along the prototype chain: XMLHttpRequest, WebSocket, EventSource, IndexedDB, the Cache API, BroadcastChannel and WebTransport. `fetch` stays (Pyodide needs it to load packages), but the CSP limits it to the runner's own static files.
5. **Limits:**
   - time per run, enforced first by a gentle `KeyboardInterrupt` when the pages are cross-origin isolated, then by `terminate()` and a restart;
   - output capped at 200,000 characters;
   - 5 files of at most 5 MB each, and 5 figures;
   - a clean `/data` for every run.
6. **The runner stores nothing.** Saves stay in Academy, so a compromised runner can at worst lie about one run's output. Local tests are therefore feedback, never certification.

**Verified in the prototype** (headless Chrome 158, 33/33 checks): Python could not reach any of the following:

- `localStorage`, the Academy save, or the DOM;
- `fetch` to Academy's origin or to the internet;
- `run_js`, IndexedDB, the Cache API, WebSocket or XMLHttpRequest.

Message forgeries are rejected or ignored in both directions, the limits hold, and the runtime recovers after a forced stop.

**Not proven, and not promised:**
- absolute isolation in every browser (only Chrome was tested);
- a strict memory limit (`terminate()` stops code; it does not cap memory, and the browser may still kill the tab);
- resistance to browser bugs.

The design must be tested again in Firefox and Safari before any learner uses it.

**What the second origin costs.** It must be a really different origin: another host name, not another path.
- **Locally:** another port or host name is enough.
- **Online:** a second free static site (another project on the same zero-cost host), or a sandboxed iframe with an opaque origin (to evaluate: it complicates workers and caching).

The hosting choice is Théo's decision, as is everything about hosting.

## 3. Measurements (prototype, `prototypes/python-runner/results.json`)

**Conditions:**
- Headless Chrome 158 on a cloud VM: Linux, 2 vCPU Xeon at 2.1 GHz, no GPU.
- Both origins on loopback.
- **No phone and no laptop of Théo's was used.** These numbers are a floor for downloads (loopback) and a rough reference for CPU.

| | Median |
|---|---|
| Python ready, first visit | 2.6 s (compiling WebAssembly and starting CPython dominate; downloads are free on loopback) |
| Python ready, later visits | 2.6–2.9 s (caching saves the download, not the start-up) |
| Python ready offline (service worker) | 1.7 s |
| Small program | 23 ms |
| Restart after `terminate()` | ≈ 2.0 s |
| Core download | 13.5 MB unpacked, 6.4 MB gzipped (WebAssembly 3.6 MB, standard library 2.5 MB) |

**Not measured, because this environment cannot download them:** NumPy, pandas, matplotlib and SciPy. They are not on npm or PyPI for Pyodide's platform, and the Pyodide CDN and GitHub release files are blocked here.

To get these figures, run `FULL=1 ./fetch-pyodide.sh`, then the prototype's **Benchmark** button, on Théo's computer and, through `adb reverse`, on an Android phone. The button prints a JSON report to paste into the review.

**Consequences for the design:**
1. Python start-up (~2.5 s here, likely more on a phone) must happen **once per workspace visit, in the background**, while the learner reads the instructions. It never happens on the Academy home page.
2. After a forced stop, the restart costs another 2 s. A gentle interrupt (cross-origin isolation) avoids it in the common case.
3. Exercises that need only the standard library are much cheaper. The programme starts with them on purpose (PYTHON-CURRICULUM.md: first project, the UTM cleaner).

## 4. Availability in Pyodide 314.0.8 (checked in the lock file and by running it)

- **Works:**
  - the standard library, including `sqlite3`, `zoneinfo`, `csv`, `unittest`, `doctest` and `ssl`;
  - from the lock file: NumPy, pandas, matplotlib, SciPy, scikit-learn, statsmodels, BeautifulSoup and lxml, polars, duckdb, pytest.
- **Does not work:**
  - threads (`RuntimeError: can't start new thread`);
  - `tkinter`;
  - PyTorch (not in the distribution);
  - live HTTP to third-party sites (by design here, and also limited by CORS in general).

  Projects that need these run through the export path.

## 5. Alternatives considered

| Option | Verdict |
|---|---|
| **Pyodide in an isolated runner** (above) | **Recommended.** Real CPython and the data stack, free, offline after one visit |
| JupyterLite (notebooks on Pyodide) | Same runtime with a full notebook interface. It is heavy, has its own storage and interface, and is hard to fit into Academy's identity and evidence model. It may be offered later as a free-play notebook, never for graded work |
| MicroPython in the browser | Starts fast but has no pandas or SciPy. Rejected for data work |
| A server per learner (containers) | Costs money, needs a backend, and the data leaves the device. Rejected (zero euro, no paid backend) |
| The learner's local Python only | Full power, but setup friction and no in-app feedback. **Kept as the export path** for projects 4 and 6 and for AI Engineering |

## 6. Storage of Python projects

**In the prototype:** one `localStorage` key, `skilltrail.python.v1`, separate from every Academy key. It holds versioned projects with the last 20 versions of each file. This storage was verified to survive a reload and a worker crash.

**For the real workspace:**
- **IndexedDB** (on Academy's origin, never the runner's), with one object store per entity:
  - projects (id, exercise version, environment version, files, `savedAt`);
  - an append-only history of saves;
  - imported datasets (bytes, name, sha256, at most 5 MB each).
- **The same single-writer rule as Academy** (one tab writes), and a quarantine for unreadable data.
- **Export and import** as one `.zip`: files, datasets and a `manifest.json` with versions. The import merges by project id and revision, never by overwriting, like Academy games. The same export runs with a local Python.
- **Evidence** (attempts, hints, test results) would go into the Academy save through the normal progress API, by the page and never by the runner. A test result stays practice data, not a certificate.

## 7. Offline

Feasible and measured. A service worker on the runner's origin precaches the runtime on install. After one online visit, the runner reloads and runs code with the network off: ready in 1.7 s. The scientific packages would be cached on first use.

Academy's own page would need its own offline cache. That is a separate decision, not needed for alpha use.

## 8. UX proposal (lot D)

The prototype's host page is a first, deliberately plain version (`prototypes/python-runner/host/`). It uses the Academy palette, type and buttons, and a three-column desktop layout:

1. **Instructions:** the objective, the "seen on mobile" recap (unit ids), progressive hints (`details`, each opening recorded as help, as in Finance Lab items), documentation excerpts, files and datasets, import.
2. **Editor:** a textarea in the prototype, with these behaviours:
   - Tab inserts four spaces;
   - Ctrl/⌘ + Enter runs the code;
   - no wrapping;
   - saved on this device after 400 ms.

   Buttons: Run, Run the tests, Stop, Export. A code editor (for example CodeMirror 6, MIT licence; size to measure) is worth evaluating in tranche 2 for indentation, brackets and highlighting, but only if the textarea proves painful in daily use.
3. **Results:** the console (stderr in a different colour, a "Finished / Stopped" line with the time), tests with ✓/✗ and an explanation for each failure, and figures.

**Rules carried over from the Finance Lab:**
- Python loads only inside the workspace, never on the home page.
- Nothing is evidence unless graded.
- Open projects are assessed with a grid, never auto-graded.
- A stop is never a failure.
- On a phone, the workspace is read-only (code and results) until phone measurements say otherwise.

## 9. Recommendations for Forge tranche 2

1. **Théo runs `FULL=1`** and the Benchmark on his computer and on an Android phone, then pastes the reports. Packages are decided on those figures.
2. **Decide the runner's origin for alpha hosting** (Théo). Locally, the second port already works.
3. **Port the runner into Academy** as `academy/python/`, a lazily loaded module with its own tests:
   - message protocol v1 and its validation;
   - the CSP (as `<meta>` where headers are not available, with `frame-ancestors` handled by the host, because a `<meta>` CSP cannot set it);
   - IndexedDB storage, export and import.
   Rerun the 33 checks in CI. Pyodide would be fetched in CI from npm; the packages would be cached, or their tests skipped with a visible notice.
4. **Module 0, "From reading to writing"** (about 12 exercises), then **Project 1, the UTM cleaner**: standard library only, so the whole first module works with the 6.4 MB core.
5. **Test the isolation in Firefox** (Playwright) and, if possible, Safari, before any outside tester.
