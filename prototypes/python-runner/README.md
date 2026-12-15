# Python runner — throwaway prototype (Forge tranche 1, lot C)

**Not part of Academy.** Nothing here is built, bundled or deployed with Academy. It exists to measure Pyodide and to test an isolation design before the real workspace is designed. It may be deleted once tranche 2 has decided.

## What it is

- **Host** (`host/`, served at `http://127.0.0.1:8765`): stands in for Academy. It holds the editor, the saves (`skilltrail.python.v1`, separate from every Academy key), the exercise's tests and the interface.
- **Runner** (`runner/`, served at `http://localhost:8766`): a **different origin**, embedded as an iframe.
  - It runs Pyodide in a Web Worker and checks every message it receives.
  - It enforces time, output, file and figure limits, and restarts the worker after a forced stop.
  - It stores nothing.
  - Every runner response carries a strict Content-Security-Policy:
    - files may load only from the runner origin;
    - no connection is allowed anywhere else;
    - no JavaScript `eval` (`'wasm-unsafe-eval'` only);
    - only the host may embed it.
- `sw.js` precaches the runtime, so the runner works offline after one visit.

## Run it

```bash
./fetch-pyodide.sh            # Pyodide 314.0.8 core from npm (13.5 MB unpacked), into runner/pyodide/ (git-ignored)
FULL=1 ./fetch-pyodide.sh     # + numpy, pandas, matplotlib, scipy from the official GitHub release (sha256 checked)
python3 serve.py              # then open http://127.0.0.1:8765
python3 serve.py --isolated   # cross-origin isolated: gentle KeyboardInterrupt before termination
CHROME_PATH=/usr/bin/google-chrome python3 measure.py --runs 5   # automated checks → results.json
```

**Measuring on a phone (Android, Chrome):**

1. With USB debugging on, run `adb reverse tcp:8765 tcp:8765` and `adb reverse tcp:8766 tcp:8766`.
2. Open `http://127.0.0.1:8765` on the phone. The phone then sees the same two local origins, which count as secure contexts, so the service worker and isolation work.
3. Press **Benchmark** and copy the report it prints.

Plain LAN addresses (`http://192.168…`) are not secure contexts: the service worker and isolation would silently be off. An iPhone needs HTTPS, which is not set up here.

## Measured (results.json)

These measurements come from `measure.py`, run by Claude on 15 Dec 2026, under these conditions:

- **Browser:** Chrome 158 (headless).
- **Machine:** a Linux cloud VM with 2 vCPUs (Intel Xeon, 2.1 GHz) and no GPU.
- **Network:** loopback.

**This is not a phone and not Théo's computer.** On a real network, the first visit also has to download the files.

| Measure | Result (median of 5) |
|---|---|
| Python ready, first visit (new profile) | 2.6 s |
| Python ready, later visits (HTTP and service-worker cache) | 2.6–2.9 s: no gain on loopback, because the cost is compiling WebAssembly and starting CPython, not downloading |
| First small run after ready | 23 ms |
| Runtime ready offline (service-worker cache) | 1.7 s |
| Restart after a forced stop (`terminate()`) | ≈ 2.0 s |
| Core files (unpacked / gzip) | 13.5 MB / 6.4 MB, of which `pyodide.asm.wasm` is 9.6 / 3.6 MB and `python_stdlib.zip` 2.5 / 2.5 MB |

**33 of 33 checks passed.** The list and the details are in `results.json`:

- Standard Python runs, with stdout and stderr captured separately and tracebacks on stderr.
- **CSV files:**
  - an imported CSV is readable at `/data`;
  - `/data` holds only the files sent with the run.
- **Exercise tests:**
  - the starter solution passes;
  - a wrong solution fails, with an explanation;
  - one test uses hidden, seeded data.
- **What Python cannot reach:**
  - `localStorage` and the Academy save;
  - the page's DOM;
  - `fetch` to the host or to the internet (blocked by the CSP);
  - JavaScript `eval` through `run_js` (blocked by the CSP);
  - IndexedDB, the Cache API, WebSocket and XMLHttpRequest (removed from the worker).
- **Messages:**
  - forged worker messages are ignored;
  - the host ignores messages that do not come from the runner frame;
  - the runner rejects malformed messages.
- **Limits:**
  - output is capped at 200,000 characters;
  - an infinite loop is stopped at the time limit (2.0 s) and Python works again afterwards;
  - deep recursion ends with `RecursionError`;
  - runaway allocation ends with `MemoryError`, and Python is usable afterwards.
- **The learner's code** survives a reload and a worker crash. The Academy save is unchanged.
- **Offline:** the runner reloads and runs from its cache.
- **Isolated mode:**
  - a loop is interrupted gently (`KeyboardInterrupt`), and Python state survives;
  - code that swallows the interrupt is terminated after the grace period.

**Not measured here.** The scientific packages (NumPy, pandas, matplotlib, SciPy) are not published on npm or PyPI for this platform, and this environment cannot reach the Pyodide CDN or GitHub release files. Their load times and sizes, and the chart test, need `FULL=1` on Théo's machine; the **Benchmark** button prints the report.

## Limits that stay true whatever the measurements

- `terminate()` stops runaway code. It does not give a strict memory limit: a tab can still run out of memory, and the browser may kill it.
- Local tests are feedback, not certification. Learner code can print a fake test report.
- The CSP and the removed APIs keep Python away from the network and from the host's storage, in the browsers tested. That is not a proof of absolute isolation.
