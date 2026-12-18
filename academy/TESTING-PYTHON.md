# Try the Python Workspace (for Théo)

You need: the repository on the `academy/forge` branch, Python 3, and Node.js (for `npm`). There is nothing to buy and nothing to deploy.

**1. Once: fetch Python for the browser.** This downloads 13.5 MB from npm into a folder that is ignored by Git:

```bash
./academy/python-runner/fetch-pyodide.sh
```

**2. Each time: start Academy with its Python runner.**

```bash
python3 academy/tools/serve-python.py
```

Open the address it prints, http://127.0.0.1:8765, in Chrome or Firefox. Stop the server with Ctrl+C.

**3. In Academy**, go to *Laboratories → Python Workspace*.

**What to try (about 20 minutes):**
1. **Run, then the tests.** Open *Click-through rate*. Run the code as it is: you get a `TypeError` with its explanation. Replace `...`, run it, then run the tests.
2. **Stop and the time limit.** Write a loop that never ends (`while True: pass`) and press **Stop**. Python restarts, and your code is still there.
3. **Hints and the solution.** Use a hint, then the solution, on another exercise. The status changes (*Passed with 1 hint*, *after the solution*).
4. **Saving.** Reload the page: your code is kept.
5. **The project.** In *Text and files*, follow the *UTM cleaner* steps 1 to 6, then **Export the project (.zip)**. On your computer:

   ```bash
   cd utm_cleaner
   python utm_cleaner.py urls.csv report.csv
   ```

   Then open `report.csv`.
6. **Your own data (optional).** Run the cleaner on a CSV of your own that has a `url` column. Read the *problems* column, then fill in the project review grid.
7. **Backup.** Export your Python work from the Python Workspace page.

**Notes:**
- The Finance Lab works as before, even without step 1.
- The single-file preview cannot run Python: it needs the two local addresses.
- If something looks wrong, note the exercise, what you did and the message. Do not paste any password or token anywhere.

**Tranche 4 additions (about 20 minutes more):**
1. **Your earlier work moved.** If you used the workspace before, open it: your code is there. The page moved it to the browser's database (IndexedDB) and kept the old copy untouched.
2. **A project.** *Python Workspace → Your projects*: create an *Empty project*, run it, run its tests, add a file (`kpis.py`), import it from `main.py`, delete a file and restore it from *Deleted files*, export the `.zip`, then import that `.zip` back (it becomes a second project).
3. **Reviews.** After passing a few exercises, open *Python reviews*: pick a skill and do the other activity it offers.
4. **pandas (optional; needs about 18 MB more, once).** Fetch the scientific packages (they are checked against their published fingerprints):

   ```bash
   python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib
   ```

   Restart the server, then do *Data analysis with pandas* and create the project *Project 2 — Campaign Performance Report*. The first `import pandas` takes a few seconds; note how long it takes on your computer (the CI figures in PYTHON-WORKSPACE.md §5 are not your computer). Exported, the project runs on your computer with `pip install -r requirements.txt`, `python main.py`, `python -m pytest`.

**Tranche 5 additions (optional, with the scientific packages; add tzdata):**

```bash
python3 academy/tools/fetch-pyodide-packages.py numpy pandas matplotlib scipy tzdata
```

1. **Statistics with Python:** do *Re-analyse the Finance Lab's A/B tests* — your figures should equal the Experimentation Review's — and *A paired comparison*.
2. **Project 3 — A/B Test Re-analysis:** create it from *Your projects*, write `abtest/stats.py` and `abtest/value.py`, run the tests, then `main.py`. Write `RECOMMENDATION.md`, then compare with the model answer.
3. **Dates, time series and automation:** *UTC timestamps, Paris days* and *Naive forecasts without peeking*.
4. **Project 4 — Weekly Report Automation:** export it, run it on your computer (`python main.py`, then with `--data data/daily-de.csv`), open the HTML report, and if you like schedule it with the README's instructions (your computer must be on at that time).
5. **CodeMirror (optional):** tick "Use CodeMirror in projects" on the Projects page and edit a project file; untick to return to the simple editor. Note anything awkward with the keyboard.

**Tranche 6 additions (no extra package needed; SQLite is standard-library):**
1. **Module 6 — Web & Data Engineering:** try *Canonical URLs for deduplication*, *Observable SEO facts from saved HTML*, *Bounded retries, backoff and Retry-After*, *A normalised SQLite schema with real constraints*, *Aggregate, join and parameterise SQL queries*, and *Idempotent load into SQLite*. Everything runs on local fixtures, simulated transports and temporary files: no internet, no real API key and no real website are touched.
2. **Project 5 — SEO Crawl Audit:** create it from *Your projects*, run "Run my tests" on the incomplete template (they fail), write `seo/extract.py` and `seo/audit.py` (or compare with the model files after self-assessment), rerun the tests (5/5), then `main.py`. Check the reported scope/limits: crawl fixture statuses are never inferred from saved HTML, and the report is not a full crawl. Export the `.zip` and run the README commands locally if you wish.
3. **Project 6 — API Data Pipeline:** create it, run the incomplete template's tests (they fail), write `pipeline/client.py`, `pipeline/transform.py` and `pipeline/store.py`, rerun the tests (5/5), then `main.py`. It uses a clearly fake local demo token and a scripted simulated API (503/429/timeout retries, pagination, duplicates, invalid rows), writes SQLite and deterministic CSV/JSON plus `run.log`, and rerunning leaves the database/exports unchanged. Never put a real token in the workspace, code, fixtures, logs or a report; exported projects read one from an environment variable if adapted locally.

**Tranche 7 additions (needs the NumPy wheel already fetched for the scientific stack; still no new package):**
1. **Module 7 — Towards AI Engineering:** fetch the scientific packages as for tranche 5 if not already done (`numpy` is enough for this module; no PyTorch/TensorFlow/scikit-learn). Try *Arrays, shapes and axes*, *Boolean masks and class profiles*, *A sigmoid that never overflows*, *Log-loss and its gradients, checked against finite differences*, *Train logistic regression with gradient descent*, *Split first, then fit the scaler on training rows only*, *The majority-class baseline on imbalanced data*, *Choose a threshold on validation by business cost*, *Early stopping on validation loss only* and *Repair an AI-written evaluation pipeline that leaks*. Answer the two question sets (*Read arrays, probabilities and evaluation results critically* and *Audit an AI-written churn evaluation script*) and compare with their explanations.
2. **Project 7 — Churn Model from Scratch:** create it from *Your projects* (template *Project 7 — Churn Model from Scratch*), run "Run my tests" on the incomplete template (they fail), implement `churn/prepare.py`, `churn/model.py` and `churn/evaluate.py` (or compare with the model files after self-assessment), rerun the tests (4/4), then `main.py`. Check that the report is honest: train/validation/test split before scaling, scaler fitted on training rows only, majority baseline and imbalanced metrics, threshold chosen on validation and frozen for test, synthetic-data and non-causal limits. `SYNTHESIS.md` is self-assessed with the 8-point grid and model answer. Export the `.zip` and run it locally with `numpy` and `pytest` only if you wish; no network or real customer data is involved.
3. **Backup/history:** export your Python work and re-import it; Module 7 attempts and the Project 7 files/history stay intact, and the passport/Reviews treat a pass after seeing the solution as with-help (never independent).
