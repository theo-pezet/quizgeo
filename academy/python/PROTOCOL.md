# Academy ↔ Python runner protocol, version 1

The two pages talk only through `postMessage`.

- **Academy** (`python/client.mjs`) owns the code, the saves and the interface.
- **The runner** (`python-runner/`, served on another origin) runs Pyodide in a worker and stores nothing.

## Who is listened to

**Academy accepts a message only if:**
- `event.source` is the runner iframe's window;
- `event.origin` is the configured runner origin (`python/runner-origin.json`, never Academy's own origin);
- `data.v === 1`.

Replies whose `id` is not the current run's are stale and dropped.

**The runner accepts a message only if:**
- `event.source` is its parent window;
- `event.origin` is in `config.json` → `hostOrigins`.

The first origin that says `hello` is then fixed. The runner posts only to that origin.

## Messages

**Academy → runner:**

| Message | Meaning |
|---|---|
| `{v:1, type:"hello"}` | Repeated every 300 ms until `ready` |
| `{v:1, type:"run", id, code, files, tests, timeoutMs, argv?, project?}` | Run code, then the tests if given |
| `{v:1, type:"stop"}` | Stop the current run |

**Fields of `run`:**
- `id`: `[A-Za-z0-9_-]{1,64}`.
- `code`: a string of at most 200,000 characters. For a project, it must be exactly the entry file's text.
- `files`: at most 5 files, each `{name, bytes: ArrayBuffer ≤ 2 MB}`. A name is `[A-Za-z0-9_.-]`, at most 64 characters, with no `..`.
- `tests`: `null`, or `{code: string ≤ 60,000, seed: integer}`.
- `timeoutMs`: from 100 to 60,000.
- `project` (tranche 4, optional): `{entry, files: [{path, text}], runTests?}`. At most 30 files, 200,000 characters per code file, 2 MB per data file (`.csv`, `.json`, `.txt`, inert `.html`), 5 MB in total; paths checked again by the runner (relative, ≤ 3 segments of `[A-Za-z0-9_.-]` not starting with a dot, no `.`/`..`, allowed extensions, no case-insensitive duplicates); `entry` must be one of the `.py` files. The worker writes the files under `/project` (emptied before every run), makes it the working folder and the first entry of `sys.path`, and runs the entry with `__file__` and `sys.argv[0]` set to it; packages imported by **any** project file are loaded. With `runTests: true` (always in a fresh interpreter), the entry is not run: each `test_*.py` or `tests/…` file is imported and its `test_` functions are called — a small runner, not pytest.
- Rejection reasons added: `bad project`, `bad project files`, `bad project file`, `project file too large`, `duplicate project path`, `project too large`, `bad entry`, `bad project mode`, `code is not the entry file`.

**Runner → Academy:**

| Message | Meaning |
|---|---|
| `starting` | Sent once, at the first `hello`: the runner page is up, Python may still be loading. Lets Academy tell "the runner page never answered" from "Python is slow to load" |
| `ready {pyodide, loadMs, isolated, interrupt}` | Python is loaded |
| `failed {reason}` | Python could not be loaded (the worker failed twice). Since the runner cache `…-v7`, a cut download of `pyodide.asm.wasm` counts as a failure at once, instead of after 60 s; a package lost on the way ends the run with `ModuleNotFoundError: … could not be loaded here`; and a file cut on the way is never stored for the next starts (size of Pyodide's files, last line `end of file` of ours) |
| `stdout` / `stderr {id, text}` | Output, in blocks of at most 16,000 characters, 100,000 per run in total, then a truncation note |
| `tests {id, results:[{name, doc, ok, message, file?}], own}` | At most 50 results, each text field capped; `own: true` for a project's own test files (`file` names the test file) |
| `started {id}` | Added with the runner cache `…-v6`: Python is up and the program begins. Before it, Academy waits 60 s more: each check starts a fresh Python |
| `loading {id, names}` | Added with the runner cache `…-v6`, at most once per run: packages are on their way, then started (what the program imports from them). Their time (180 s at most) is not the learner's: `timeoutMs` starts again at `packages` |
| `packages {id, names, ms}` | Scientific packages loaded for this run (tranche 4), and how long it took |
| `figure {id, png}` | Base64 PNG of at most 1.5 MB, 3 per run. Displayed as `<img src="data:image/png;base64,…">`, never as HTML or SVG |
| `written {id, files:[{path, size, text}], more}` | Added with the runner cache `…-v4`, once, after a successful run of a project's program (never its tests): the files created or changed under `/project`. At most 12 files, 200,000 characters each and 500,000 in total; `text` is `null` for a file that is too long or is not UTF-8 text; `more` counts the files left out. Same path rules as a project, any extension. Links, hidden files and `__pycache__` are left out |
| `done` / `error` / `stopped {id, …}` | The run is over |
| `rejected {reason}` | The message was invalid: bad envelope, bad id, bad code, code too long, bad timeout, too many files, bad file, bad tests, busy |
| `restarted` | The worker was terminated and rebuilt |

## What crosses, and what never does

- **Crosses:** the code of the open exercise, its tests, and its own data files; or the current files of the open project. That is all.
- **Never crosses:** Academy saves (Finance Lab progress, Python history), other exercises, and anything else in Academy's storage.

**Display rules in Academy:**
- Text output is written with `textContent` only.
- A file written by a project is shown as escaped text and downloaded as a file; it is never opened as a page, saved with the project, or counted as evidence.
- Test results are escaped.
- Images must pass a base64 check.

## Worker generations and recovery (QA12 INDEPENDENT FINAL FIX 01)

- Each `spawn()` is one worker generation. Only the active generation may send run results (`stdout`, `stderr`, `tests`, `figures`, `written`, `packages`, `done`, `error`); messages and errors from a replaced, stopped or spare generation are ignored.
- If the active worker fails before `loaded`, its waiting `ready` promise is settled as failed and it is terminated; the first such failure is replaced by a new generation and the waiting `hello` handshake follows the active generation, so a successful second `loaded` produces `ready`. Two consecutive failed initializations produce `failed` and no `ready`; the counter resets after a successful `loaded`.
- `stop` received while a run is waiting for initialization does not wait for that worker: the run receives `stopped {id, message, restarted:true}`, the generation is terminated and replaced, `restarted` is sent once the replacement is ready, and the cancelled run is never posted to the replacement. A new `run` after recovery executes on the new generation.
- No message type, origin check, CSP or sandbox rule changes. The Runner service worker cache name advances with these cached files (D-273): `skilltrail-python-runner-314.0.8-v5`. A QA9 profile (cache v3) and a QA12 rehearsal profile (cache v4) discard the old cache on activation and fetch the fixed `runner.mjs`.

## Loading the runner page

- Academy opens the runner at `/` (never `/index.html`: the hosted runner redirects it to `/`).
- The runner's service worker never stores or serves a redirected response. A redirected page response is refused by the browser for a page load, which made every start after the first one fail (QA-001, fixed in cache `…-v2`).
- **QA4 → QA5 transition (cache `…-v3`):** existing QA4 profiles can execute the cached QA4 runner for their very first Runner load after the QA5 deployment, until the new Service Worker activates and removes the old cache. That old runner rejects inert `.html` project files with `bad project file`. The Academy UI presents this cache explanation provisionally (it is one possible cause, not a certainty for every `bad project file` rejection) and reports the **actual persistence state** of the code from that run (QA-006): once IndexedDB confirms the save it may say that the code from this run was saved and advise a reload; while a write is pending it says `Saving…` / `Do not reload yet`; in a read-only tab or after a write failure it says that code is not saved and points to `Export (.zip)` before any reload. `Export (.zip)` protects only the current unsaved file in the editor, not earlier unsaved edits in other files. Any newer edit immediately invalidates the old reload advice and blocks an old asynchronous confirmation from applying to the new content; the refusal message then stays neutral while the editor's own save indicator handles the newer edits. It does not claim the project has no tests. A normal reload finishes the Service Worker update; subsequent cold/warm loads use the QA5 runner. No pedagogical data is deleted or rewritten by this transition.

## Stopping

1. When the pages are cross-origin isolated (`serve-python.py --isolated`), the runner first sets the interrupt buffer, and Python raises `KeyboardInterrupt`.
2. After a grace period of 1.5 s (or at once without isolation), the runner calls `terminate()` on the worker and starts a new one.
3. If the runner itself stops answering, Academy gives up on the run `timeoutMs` + 15 s after it started (180 s more while packages load), removes the iframe, and builds a new one on the next run.

**Not guaranteed:**
- a strict memory limit;
- protection against the browser killing a tab that runs out of memory.
