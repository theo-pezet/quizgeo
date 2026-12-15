# Python Workspace — architecture proposal (Summit phase 5, not built)

Status: **proposal for review** (ChatGPT, then Théo). No runtime, no dependency and no code are added by this document. Before any exercise is written, the mobile Python content is mapped (ROADMAP.md §3–4).

## 1. What it must do

- Run real Python (CPython, not a subset), locally in the learner's browser: no server, no paid service, nothing sent anywhere.
- Import a CSV chosen by the learner, analyse it (pandas), chart it (matplotlib), compute statistics (NumPy, SciPy; statsmodels later).
- Check exercises with automatic tests, with the same evidence rules as the Finance Lab (hints and solutions recorded; a passed test is evidence of the code, not of understanding).
- Save and export the learner's code; restore it; never lose it when the runtime crashes.
- Progressive projects (several files, a dataset, a short report) for the Advanced and Engineering depth tracks.

## 2. Options considered

| Option | For | Against | Verdict |
|---|---|---|---|
| **Pyodide** (CPython compiled to WebAssembly) in a Web Worker | Real CPython and the scientific stack (NumPy, pandas, SciPy, matplotlib) as prebuilt packages; runs offline once cached; free; mature (releases now follow Python versions: 314.0 in June 2026) | Large first download (runtime plus packages: tens of MB with pandas and SciPy — to be measured on a prototype); slow start (seconds) on phones; no threads, no real sockets in the browser; some packages unavailable; memory limited by the browser tab | **Recommended**, loaded lazily, only in the workspace |
| MicroPython / PyScript-MicroPython | Small, fast start | Not CPython; no pandas or SciPy | Rejected for data work |
| Server-side execution (container per learner) | Full Python, any package | Costs money, needs a backend, security work, data leaves the device | Rejected (zero euro, no paid backend) |
| Learner's local Python (instructions + a checker script) | Full power, zero cost | Setup friction; no in-app checking; not mobile | Kept as an **export path** for Engineering projects, not the default |

## 3. Proposed architecture

```
Academy page (main thread)              Python worker (one per workspace)
 ├─ editor (textarea first; CodeMirror later if needed)
 ├─ run / test / stop buttons  ──postMessage──▶ Pyodide runtime
 ├─ output, figures (PNG/SVG) ◀──postMessage── stdout, stderr, figures, test report
 ├─ CSV import (File API → bytes)  ───────────▶ virtual FS (/data/<name>.csv), read-only
 └─ saves (own storage key)                     no access to localStorage, DOM or Academy state
```

- **Isolation.** Python runs in a dedicated Web Worker, which has no access to the page, the DOM or `localStorage`. The page sends code, files and tests; the worker returns text, images and a structured test report. Academy saves are never readable or writable from Python code.
- **Separate storage.** Code is saved under its own key (`skilltrail.python.v1`), with its own schema and version, append-only snapshots (like mission notes) and its own export. A corrupted Python save never blocks the Finance Lab, and the reverse holds too. Large data (datasets) go to IndexedDB, not `localStorage`.
- **Time and resource limits.** Each run has a wall-clock budget (for example 10 s for exercises, 60 s for projects). On timeout, the page terminates the worker and starts a new one: the only reliable way to stop WebAssembly. An interrupt buffer (`SharedArrayBuffer`) allows a gentle `KeyboardInterrupt` first, where cross-origin isolation is available. Output is capped (for example 200 kB), and so are figure count and size, and imported files (for example 20 MB). Memory is bounded by the browser: a crash ends the worker, never the page.
- **Packages.** Only packages from the Pyodide distribution, pinned per workspace version (lock file), loaded on first use. No `micropip` installs from arbitrary URLs in exercises. Network access from Python is off by default.
- **Hosting at zero cost.** The runtime and packages are static files: either served with the Academy (same origin, cacheable, works offline after the first visit) or from the official CDN (no hosting cost, but a third-party request — to be decided with Théo; the self-hosted option is preferred for privacy).
- **Tests.** Exercise tests are Python functions shipped with the exercise (assert-based, run after the learner's code in a fresh namespace); hidden tests vary data with a seed so that hard-coding an answer fails. The report lists which checks passed, never the hidden values. Results feed the same evidence model as Finance Lab items.
- **Determinism.** Seeds are passed in, `random` and NumPy generators are seeded, and the workspace version is recorded with each attempt (as generators are today).
- **Export.** One `.py` or a `.zip` project (code, dataset copy, README with the Pyodide/package versions) that runs with a local Python as well.

## 4. Risks and how a prototype would test them

1. **Mobile performance:** measure the time to first run on a mid-range phone, with and without pandas. If it is too slow, keep the Python Workspace desktop-first and give mobile a read-only "code walkthrough".
2. **Download size and caching:** measure the cold and warm loads; check behaviour offline.
3. **Stopping runaway code:** an infinite loop, a huge allocation, deep recursion — each must end with a clear message and a fresh worker, with the code kept.
4. **Storage:** quota errors, private browsing, two tabs (same single-writer rule as the Academy).
5. **Pedagogy:** a test that passes is not understanding; keep interpretation questions next to code exercises.

## 5. Order of work (proposal)

1. Map the mobile Python content (concepts and skills, ids only) and choose the first module (likely "pandas for marketing data" for the Advanced track).
2. A throwaway prototype (outside the Academy build) to measure points 1–3 of §4. No content is written yet.
3. Decide the hosting of the runtime with Théo.
4. Only then: a workspace v1 with three exercises and one small project, behind its own feature entry.
