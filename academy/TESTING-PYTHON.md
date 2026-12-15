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

**Later, optional: speed of the full data stack.** This needs more downloads, so it is not needed now. It uses `prototypes/python-runner/`:
1. Run `FULL=1 ./fetch-pyodide.sh`.
2. Run `python3 serve.py`.
3. Open http://127.0.0.1:8765, press **Benchmark**, and copy the report it prints.
