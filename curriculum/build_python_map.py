"""Builds curriculum/python.json from an explicit, hand-reviewed mapping.
Every link names its mobile unit and, where a unit covers several concepts,
the card terms it relies on (resolved to card ids from the inventory). No
link is inferred from names: each line below was written after reading the
unit's cards and exercises. Run from the repository root: python3 curriculum/build_python_map.py curriculum/python.json"""
import json, sys
inv = json.load(open("curriculum/inventory/mobile-python.json", encoding="utf-8"))
U = {u["id"]: u for u in inv["units"]}
BY = "Claude (Forge lot A, read from the mobile content; to be confirmed by Théo and ChatGPT)"
DATE = "2026-12-15"

def cards(unit, *terms):
    ids = []
    for t in terms:
        hit = [c["id"] for c in U[unit]["cards"] if c["term"] == t]
        assert hit, (unit, t)
        ids += hit
    return ids

# concept id -> (label, category, [(unit, [card terms] or None for the whole unit)], note)
# category: practice (needs a computer), theory (mobile is enough), later (another lab), extension (Academy only, no mobile lesson)
C = {
 # ---------- Foundations
 "python-programs": ("Running a Python program and printing output", "practice", [("py-start-1", None), ("py-2", ["print()", "len()"]), ("py-concepts-1", ["Comment"])]),
 "variables-and-types": ("Variables and basic types (int, float, str, bool, None)", "practice", [("py-start-2", None), ("py-2", ["type()", "int()", "str()", "float()"]), ("py-concepts-1", ["Variable", "Multiple assignment", "Boolean", "None"])]),
 "user-input": ("Reading user input", "theory", [("py-2", ["input()"])], "input() is rarely used in data work; scripts read files and arguments instead."),
 "arithmetic-operators": ("Arithmetic operators (/, //, %, **)", "practice", [("py-8", None)]),
 "comparisons-and-logic": ("Comparisons and boolean logic", "practice", [("py-start-3", ["Comparison operators", "Equality (==)", "and / or / not", "True and False"])]),
 "conditionals": ("Conditions: if, elif, else", "practice", [("py-start-3", ["elif", "Colon and indented block"]), ("py-3", ["if / else"]), ("py-concepts-1", ["Indentation"])]),
 "loops": ("Loops: for, while, range", "practice", [("py-start-4", ["Loop variable", "Counter (+= 1)", "range(n)"]), ("py-3", ["for loop", "while loop", "range()"])]),
 "functions": ("Functions: def, parameters, return", "practice", [("py-start-5", None), ("py-3", ["def", "return"]), ("py-concepts-2", ["Default argument", "Scope", "Lambda function"])]),
 "lists": ("Lists: indexing, append, sorting", "practice", [("py-start-4", ["List index", "Negative index", "in (membership test)"]), ("py-4", ["list []", "append()", "sum()", "max()", "sorted()"])]),
 "dictionaries": ("Dictionaries", "practice", [("py-4", ["dict {}"])]),
 "tuples-and-sets": ("Tuples, sets, mutability", "practice", [("py-concepts-1", ["Tuple", "Set", "Mutable / immutable"])]),
 "slicing-and-comprehensions": ("Slicing and comprehensions", "practice", [("py-concepts-2", ["Slicing", "List comprehension"])]),
 "string-methods": ("Working with text: string methods", "practice", [("py-5", None), ("py-6", [".startswith()", ".endswith()", ".find()", ".count()", ".isdigit()", ".isalpha()", ".isspace()", ".lstrip()", ".rstrip()"]), ("py-4", ["split()", "join()"])]),
 "string-formatting": ("Formatting text: f-strings and format()", "practice", [("py-2", ["f-strings (f\"\")"]), ("py-6", [".format()"])]),
 "modules-and-packages": ("Modules, packages, imports, pip", "theory", [("py-3", ["import"]), ("py-concepts-2", ["Module", "Package", "pip and PyPI", "PEP 8"])], "Imports are practised everywhere; packaging and pip belong to the local environment."),
 "classes-and-objects": ("Classes, objects, dataclasses", "practice", [("py-oop-1", None)]),
 "advanced-functions": ("Idiomatic Python: *args, generators, decorators, context managers, enumerate and zip", "practice", [("py-advanced-1", None)]),
 # ---------- Files and data formats
 "files-and-paths": ("Files and paths: open, with, pathlib, listing folders", "practice", [("py-13", None), ("py-regex-1", ["pathlib.Path"])]),
 "csv-and-json-stdlib": ("CSV and JSON with the standard library", "practice", [("py-regex-1", ["json.loads() / json.dumps()", "csv.DictReader / DictWriter"]), ("py-web-1", ["JSON"])]),
 "urls-and-tracking-parameters": ("URLs and tracking parameters (urllib.parse, UTM)", "practice", [("py-regex-1", ["Business regexes: email and UTM"]), ("py-12", ["params={}"])], "Added in Forge tranche 2 for Module 1 and the UTM cleaner; the cards are also linked to their main concepts."),
 "regular-expressions": ("Regular expressions (search, findall, sub, groups)", "practice", [("py-regex-1", ["re module: search, findall, sub", "Character classes and quantifiers", "Capture groups", "Business regexes: email and UTM"])]),
 "dates-and-times": ("Dates and times: datetime, strptime, timedelta, time zones", "practice", [("py-regex-1", ["datetime.now() and strftime()", "strptime() and timedelta", "zoneinfo and ISO 8601"]), ("py-data-1", ["datetime"])]),
 # ---------- Errors, debugging, quality
 "reading-tracebacks": ("Reading tracebacks and error types", "practice", [("py-err-1", None), ("py-err-2", None), ("py-err-3", None), ("py-7", None), ("py-start-1", ["Error message (traceback)"])]),
 "exception-handling": ("Handling errors: try, except, else, finally, raise", "practice", [("py-err-4", None), ("py-3", ["try / except"]), ("py-pratiques-1", ["Error handling"])]),
 "debugging-and-logging": ("Debugging and logging", "practice", [("py-outils-1", ["breakpoint()", "logging"])]),
 "code-quality": ("Clean code: names, docstrings, type hints, DRY", "practice", [("py-pratiques-1", ["Docstring", "Type hints", "DRY", "Naming conventions"])]),
 "testing-with-pytest": ("Testing: assert, pytest, fixtures, parametrize", "practice", [("py-test-1", None), ("py-pratiques-1", ["assert", "pytest"])]),
 "reviewing-generated-code": ("Reviewing code written by an AI assistant", "practice", [("py-audit-1", None)]),
 "local-dev-environment": ("Local environment: terminal, venv, requirements, notebooks, .env", "later", [("py-1", None), ("py-outils-1", ["Virtual environment", "requirements.txt", "Jupyter notebook", "Script vs notebook", "if __name__ == \"__main__\"", "Environment variables and .env"])], "Needs a real machine: practised through the export path and the local setup guide, not in the browser."),
 "version-control": ("Version control with Git", "later", [("py-pratiques-1", ["Git commit"])], "Practised in the future Web Development Lab, on a real repository."),
 # ---------- Data
 "pandas-reading-data": ("pandas: reading and inspecting data", "practice", [("py-9", None), ("py-data-1", ["DataFrame", "Series", "dtype", "Export"])]),
 "pandas-selecting": ("pandas: selecting rows and columns (loc, iloc, filters)", "practice", [("py-11", ["df.loc[]", "df.iloc[]", "df['col'].unique()"]), ("py-data-1", ["Index"])]),
 "pandas-cleaning": ("pandas: cleaning (missing values, types, renaming)", "practice", [("py-10", ["df.rename()", "df.drop()", "df.dropna()", "df.fillna()"]), ("py-11", ["df.astype()"]), ("py-data-1", ["NaN"])]),
 "pandas-aggregating": ("pandas: grouping, aggregating, pivot tables", "practice", [("py-10", ["df.groupby()", "df.sum()", "df.mean()", "df.sort_values()"]), ("py-11", ["df.value_counts()", "df.pivot_table()", "df.apply()"]), ("py-data-1", ["Aggregation"])]),
 "pandas-joining": ("pandas: joining tables", "practice", [("py-11", ["pd.merge()"]), ("py-data-1", ["Join (merge)"])]),
 "charts-with-matplotlib": ("Charts with matplotlib", "practice", [("py-data-1", ["matplotlib"])], "Mobile has one card: practice and chart choices are mostly an Academy extension."),
 "sql-from-python": ("SQL from Python (sqlite3, parameterised queries, read_sql)", "practice", [("py-sql-1", None)]),
 # ---------- Web and automation
 "http-requests": ("HTTP requests and status codes", "practice", [("py-12", None), ("py-http-1", ["requests", "raise_for_status()", "Timeout", "Retries with exponential backoff"])], "In the browser workspace, practised on recorded responses (no live network)."),
 "web-apis-and-secrets": ("Web APIs, authentication and secrets", "practice", [("py-web-1", ["REST API", "Endpoint", "API key", "Timeout and HTTP errors", "Rate limiting"]), ("py-http-1", ["Tokens in headers"])], "Secrets are never typed into the workspace; practised with fake tokens and recorded responses."),
 "web-scraping": ("Web scraping, responsibly", "practice", [("py-web-1", ["BeautifulSoup", "Responsible scraping"])], "Practised on saved HTML files, never on live sites."),
 "automation-and-scheduling": ("Automating recurring tasks (scheduling, spreadsheets)", "later", [("py-web-1", ["gspread", "Scheduling (cron)"]), ("py-case-1", None)], "Scheduling needs a machine that keeps running: designed in Academy, run through the export path."),
 "web-backends": ("Serving an API (FastAPI)", "later", [("py-http-1", ["FastAPI"])], "Web Development Lab."),
 # ---------- AI
 "numpy-arrays": ("NumPy arrays, vectors and matrices", "practice", [("py-ia-1", None)], "py-ia-1 also covers the next two concepts; its exercises are not split by card."),
 "model-training-loop": ("A model's training loop (loss, gradient, PyTorch)", "later", [("py-ia-1", None)], "AI Engineering Lab; PyTorch is not available in the browser runtime."),
 "tokens-and-transformers-in-code": ("Tokens and transformers, read in code", "later", [("py-ia-1", None)], "AI Engineering Lab."),
 # ---------- Academy extensions (no mobile lesson)
 "writing-code-from-scratch": ("Writing code from a blank file", "extension", [], "Mobile exercises read, predict, order and fix code (431 of 523 read code) but never ask the learner to write and run a program. This is the main gap the workspace fills."),
 "descriptive-statistics-in-python": ("Descriptive statistics with pandas and NumPy", "extension", [], "Bridges the Finance Lab (Applied Statistics) and Python."),
 "statistical-tests-in-python": ("Statistical tests and intervals with SciPy", "extension", [], "Bridges the Finance Lab (Marketing Experimentation): re-analyse an A/B test in code."),
 "time-series-in-pandas": ("Time series in pandas (resample, rolling, seasonality)", "extension", [], "Needed for marketing reporting and forecasting (Finance Lab chapter 8)."),
 "data-validation": ("Checking data before trusting it (schemas, ranges, duplicates)", "extension", [], "Mobile teaches cleaning functions, not systematic checks; reports built on unchecked exports are the usual failure."),
 "reproducible-analysis": ("Reproducible analysis (seeds, pinned versions, scripts over notebooks)", "extension", [], "Partly touched by py-outils-1 (notebooks) and py-ia-1 (seeds); not taught as a practice."),
 "seo-technical-audit": ("Technical SEO audit on saved HTML and explicit crawl fixtures", "extension", [], "Prepared for the SEO track: observable metadata, canonical, robots, link and duplicate checks on local synthetic HTML and explicit crawl fixtures; never a live crawl or a full-site ranking claim."),
 "data-engineering-pipelines": ("Data pipelines: extract, validate, deduplicate, load idempotently and export", "extension", [], "Mobile covers APIs, JSON and sqlite3 as vocabulary; Academy adds end-to-end reliability with simulated transports, logged rejects, idempotent loads and deterministic exports."),
 "sql-queries": ("SQL queries: choose, sort and group rows, with missing values", "extension", [], "Mobile shows SQL inside Python as vocabulary; writing queries from a question needs a database and a computer."),
 "sql-joins": ("SQL joins: facts from several tables, without lost or repeated rows", "extension", [], "Not taught on mobile. Lost and repeated rows are the usual cause of a wrong total."),
 "sql-analysis": ("SQL for analysis: periods, steps (WITH), rankings and changes (window functions)", "extension", [], "Not taught on mobile. Business questions about months, returning customers and rankings need these tools."),
 "logistic-regression-from-scratch": ("Logistic regression from scratch with NumPy (stable sigmoid, log-loss, gradients, threshold)", "extension", [], "Mobile introduces Python for AI as reading vocabulary; Academy implements a classifier in NumPy with stable numerics, exact gradients and explicit prediction thresholds."),
 "honest-model-evaluation": ("Honest model evaluation: leak-free splits, baselines, imbalanced metrics, threshold and overfitting", "extension", [], "Mobile has no modelling workflow; Academy practises train/validation/test separation before learned transformations, majority baseline, confusion metrics, cost-based validation threshold and limits of accuracy."),
}
assert all(c in U for v in C.values() for c, _ in v[2]), "unknown unit"
concepts, links = [], []
for cid, v in C.items():
    label, cat, refs = v[0], v[1], v[2]
    note = v[3] if len(v) > 3 else None
    concept = {"id": cid, "labels": {"en": label}}
    # Skills (python.<concept>.<facet>) live in academy/python/skills.mjs and
    # are listed per activity in curriculum/python-activities.json.
    status = {"practice": "practice-planned", "theory": "theory-only", "later": "practice-planned", "extension": "academy-extension"}[cat]
    reason = {
        "practice": "Taught on mobile by reading code; needs writing and running code on a computer.",
        "theory": "Mobile coverage is enough; practised in passing in other exercises.",
        "later": "Needs practice on a computer, outside the browser workspace or in a later lab.",
        "extension": "No mobile lesson; needed for data analysis or AI work in Academy.",
    }[cat] + (" " + note if note else "")
    concept["decision"] = {"status": status, "reason": reason, "by": BY, "date": DATE}
    if cat == "later":
        concept["where"] = "local" if cid in ("local-dev-environment", "automation-and-scheduling") else "later-lab"
    concepts.append(concept)
    for unit, terms in refs:
        link = {"from": f"mobile:{unit}", "type": "teaches", "to": f"concept:{cid}", "reviewedBy": BY}
        if terms:
            link["cards"] = cards(unit, *terms)
        links.append(link)
# ---------- Proposed projects (Lot B) and the concepts each one applies.
P = {
 "campaign-performance-report": ("Campaign performance report: from a raw ads export to CPA and ROAS by channel, a chart and a written conclusion",
   ["writing-code-from-scratch", "files-and-paths", "csv-and-json-stdlib", "functions", "dictionaries", "pandas-reading-data", "pandas-cleaning", "pandas-aggregating", "charts-with-matplotlib", "data-validation", "descriptive-statistics-in-python"]),
 "utm-url-cleaner": ("UTM and URL cleaner: normalise tracking parameters in an analytics export and flag anomalies, with tests",
   ["string-methods", "regular-expressions", "urls-and-tracking-parameters", "dictionaries", "csv-and-json-stdlib", "files-and-paths", "functions", "testing-with-pytest", "exception-handling", "data-validation", "local-dev-environment"]),
 "weekly-report-automation": ("Weekly report automation: a folder of exports becomes a week-over-week report, logged and robust; run on a schedule on your own computer",
   ["files-and-paths", "dates-and-times", "pandas-joining", "pandas-aggregating", "time-series-in-pandas", "exception-handling", "debugging-and-logging", "code-quality", "local-dev-environment", "automation-and-scheduling"]),
 "ab-test-reanalysis": ("A/B test re-analysis: recompute a test's effect, interval and power in code and compare with the Finance Lab",
   ["statistical-tests-in-python", "descriptive-statistics-in-python", "numpy-arrays", "charts-with-matplotlib", "reproducible-analysis", "functions"]),
 "seo-crawl-audit": ("SEO crawl audit: status codes, titles, canonicals and duplicates from a crawl export and saved pages (prepares the SEO track)",
   ["web-scraping", "http-requests", "regular-expressions", "urls-and-tracking-parameters", "seo-technical-audit", "data-validation", "csv-and-json-stdlib", "local-dev-environment"]),
 "api-data-pipeline": ("API data pipeline: paginate, retry and store simulated API responses in SQLite with validation, deduplication, deterministic exports and tests; runs locally with no live network or real key",
   ["http-requests", "web-apis-and-secrets", "exception-handling", "testing-with-pytest", "sql-from-python", "data-engineering-pipelines", "data-validation", "csv-and-json-stdlib", "debugging-and-logging", "local-dev-environment"]),
 "churn-model-from-scratch": ("Churn model from scratch: logistic regression in NumPy, leak-free train/validation/test split, imbalanced metrics, validation threshold and honest evaluation (bridge to AI Engineering)",
   ["numpy-arrays", "logistic-regression-from-scratch", "honest-model-evaluation", "data-validation", "reproducible-analysis", "reviewing-generated-code", "writing-code-from-scratch", "files-and-paths", "csv-and-json-stdlib"]),
}
ids = {c["id"] for c in concepts}
projects = []
# Project 1 is built as exercise steps and Projects 2-7 as implemented templates
# (academy/python/content/projects.mjs); checked by academy/curriculum.test.mjs.
AVAILABLE = {"utm-url-cleaner", "campaign-performance-report", "weekly-report-automation", "ab-test-reanalysis", "seo-crawl-audit", "api-data-pipeline", "churn-model-from-scratch"}
for pid, (label, applied) in P.items():
    projects.append({"id": pid, "labels": {"en": label}, "status": "available" if pid in AVAILABLE else "proposed"})
    for cid in applied:
        assert cid in ids, cid
        links.append({"from": f"project:{pid}", "type": "applies", "to": f"concept:{cid}", "reviewedBy": BY})
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as f:
    json.dump({"version": 0, "domain": "python", "concepts": concepts, "projects": projects, "links": links}, f, ensure_ascii=False, indent=1)
print(len(concepts), "concepts", len(links), "links")
# Coverage: every Python unit is linked; card coverage.
linked_units = {l["from"].split(":")[1] for l in links}
print("unlinked units:", [u for u in U if u not in linked_units])
used = {c for l in links for c in l.get("cards", [])}
whole = {l["from"].split(":")[1] for l in links if "cards" not in l}
print("cards not mapped:", [(u["id"], c["term"]) for u in inv["units"] if u["id"] not in whole for c in u["cards"] if c["id"] not in used])
