"""Python workspace: flow, saving, stopping, and isolation of the runner.

Starts Academy and the runner on two origins (academy/tools/serve-python.py,
free ports). Needs academy/python-runner/pyodide (fetch-pyodide.sh); skipped
with a message otherwise. Browsers: chromium by default; PY_BROWSERS=
"chromium,firefox,webkit" runs the isolation tests in each one installed
(CI does). WebKit here is Playwright's WebKit build, not Safari.
"""
import importlib.util
import json
import os
import pathlib
import time

import pytest

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
HAS_PYODIDE = (ACADEMY / "python-runner" / "pyodide" / "pyodide.asm.wasm").exists()
pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched: run academy/python-runner/fetch-pyodide.sh")
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]

spec = importlib.util.spec_from_file_location("serve_python", ACADEMY / "tools" / "serve-python.py")
serve_python = importlib.util.module_from_spec(spec)
spec.loader.exec_module(serve_python)


@pytest.fixture(scope="module")
def origins():
    academy, runner, servers = serve_python.start(0, 0)
    yield academy, runner
    for s in servers:
        s.shutdown()


@pytest.fixture(scope="module", params=BROWSERS)
def pybrowser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        b = kind.launch(**kwargs)
    except Exception as e:  # browser not installed here
        pytest.skip(f"{request.param} not available: {str(e).splitlines()[0][:120]}")
    b.kind = request.param
    yield b
    b.close()


@pytest.fixture
def page(pybrowser, origins):
    ctx = pybrowser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.errors, p.requests = [], []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.on("request", lambda r: p.requests.append(r.url))
    p.csp = []
    p.on("console", lambda m: p.csp.append(m.text) if "Content Security Policy" in m.text or "Content-Security-Policy" in m.text else None)
    p.goto(origins[0] + "/")
    p.wait_for_selector("#nav button")
    yield p
    ctx.close()


def wait_until(p, expr, timeout=20000):
    # Academy runs under a strict CSP (no eval), which Playwright's
    # wait_for_function needs: poll with evaluate instead.
    end = time.time() + timeout / 1000
    while time.time() < end:
        if p.evaluate(expr):
            return
        time.sleep(0.1)
    raise AssertionError("timed out waiting for: " + expr)


IDB_READ = """async (key) => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-python'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  if (!db.objectStoreNames.contains('kv')) { db.close(); return null; }
  const v = await new Promise((ok, ko) => { const r = db.transaction('kv').objectStore('kv').get(key); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  db.close();
  return v ?? null;
}"""


def saved(p, check=lambda s: True, timeout=5):
    """The Python work as saved in IndexedDB (writes are asynchronous: poll)."""
    end = time.time() + timeout
    while True:
        v = p.evaluate(IDB_READ, "state")
        s = json.loads(v["text"]) if v else None
        if (s is not None and check(s)) or time.time() > end:
            return s
        time.sleep(0.1)


def act(p, action):
    p.locator(f'[data-action="{action}"]:visible').first.click()


def open_exercise(p, ex="py0.ctr"):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(p, f"py-open-{ex}")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)


def run(p, code, tests=False, ex="py0.ctr"):
    p.fill("#pyCode", code)
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, f"py-{'test' if tests else 'run'}-{ex}")
    # The page counts finished runs: wait for this one, whatever the status text.
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    return p.inner_text("#pyConsole")


def test_warm_start_with_service_worker(page, origins):
    """QA-001: the runner's service worker must not break later starts.

    The hosted runner redirects /index.html to / (serve-python.py does the
    same). A redirected response cached by the service worker made every
    start after the first one fail: the iframe got a network error page and
    Python never said ready. Several starts in a row, page reloads included.
    """
    times = []
    for attempt in range(3):
        t0 = time.time()
        print('start attempt', attempt + 1, flush=True)
        open_exercise(page)
        times.append(round(time.time() - t0, 1))
        assert "CTR: 2.72 %" in run(page, "clicks = 68\nimpressions = 2500\nprint(f'CTR: {clicks / impressions * 100:.2f} %')")
        if attempt == 0:
            # The service worker is now installed and controls the runner.
            wait_until(page, "true")
            time.sleep(2)
        page.reload()
        page.wait_for_selector("#nav button")
    assert not page.csp, page.csp
    print("start times (s):", times)


def test_finance_lab_never_loads_python(page, origins):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-math")
    act(page, "l-lesson-math.percentages")
    assert not [u for u in page.requests if origins[1] in u or "pyodide" in u]
    assert page.locator("iframe").count() == 0
    # The Finance Lab runs under Academy's proposed CSP without violations.
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-executive")
    act(page, "l-lesson-exec.risk")
    act(page, "skill")
    assert page.csp == [] and page.errors == []


def test_flow_error_explained_tests_saved(page, origins):
    open_exercise(page)
    out = run(page, page.input_value("#pyCode"))
    assert "TypeError" in out
    assert "placeholder" in page.inner_text("#pyExplain")
    code = page.input_value("#pyCode").replace("ctr = ...", "ctr = clicks / impressions * 100")
    run(page, code, tests=True)
    assert "2 / 2 passed" in page.inner_text("#pyTests")
    doc = saved(page, lambda s: s["attempts"])
    assert doc["attempts"][-1]["ok"] is True
    page.reload()
    page.wait_for_selector("#nav button")
    open_exercise(page)
    assert "clicks / impressions * 100" in page.input_value("#pyCode")
    assert page.errors == []


def test_hints_solution_and_reset(page):
    open_exercise(page, "py0.pacing")
    act(page, "py-hint-py0.pacing")
    act(page, "py-solution-py0.pacing")
    assert "days // 7" in page.inner_text(".pysolution")
    page.fill("#pyCode", "# my attempt\n")
    act(page, "py-reset-py0.pacing")
    act(page, "py-resetyes-py0.pacing")
    assert "weeks = 0" in page.input_value("#pyCode")
    s = saved(page, lambda s: len(s["help"]) == 2 and "reset" in [r["kind"] for r in s["exercises"].get("py0.pacing", {}).get("revisions", [])])
    kinds = [r["kind"] for r in s["exercises"]["py0.pacing"]["revisions"]]
    assert "reset" in kinds and any(r["code"] == "# my attempt\n" for r in s["exercises"]["py0.pacing"]["revisions"])
    assert sorted(h["type"] for h in s["help"]) == ["hint-1", "solution"]


def test_stop_and_recover(page):
    open_exercise(page)
    page.fill("#pyCode", "while True:\n    pass\n")
    act(page, "py-run-py0.ctr")
    time.sleep(1)
    act(page, "py-stop")
    wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 20000)
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('restarted')", 30000)
    assert "alive" in run(page, "print('alive')")


PROBES = {
    "localStorage": "import js\nprint(js.localStorage.getItem('skilltrail.academy.finance.v3'))",
    "parent DOM": "import js\nprint(js.document.title)",
    "fetch Academy": "from pyodide.http import pyfetch\nr = await pyfetch('ACADEMY/python/runner-origin.json')\nprint(await r.string())",
    "fetch internet": "from pyodide.http import pyfetch\nr = await pyfetch('https://example.com/')\nprint(r.status)",
    "JavaScript eval": "from pyodide.code import run_js\nprint(run_js('1 + 1'))",
    "IndexedDB": "import js\nprint(js.indexedDB.open('x'))",
    "Cache API": "import js\nprint(js.caches)",
    "WebSocket": "import js\nprint(js.WebSocket.new('ws://127.0.0.1:9'))",
}


def test_isolation_probes(page, origins, pybrowser):
    page.evaluate("localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify({marker: 'academy-save'}))")
    open_exercise(page)
    for name, code in PROBES.items():
        out = run(page, code.replace("ACADEMY", origins[0]))
        assert "academy-save" not in out and "runnerOrigin" not in out, f"{pybrowser.kind}: Python reached {name}: {out}"
        # Blocked either way: an error, or (seen in Playwright's WebKit for a
        # fetch refused by the CSP) a request that never answers until the
        # time limit stops the run. In both cases nothing was read.
        assert "Error" in out or "error" in out or "Time limit reached" in out, f"{pybrowser.kind}: {name} did not fail: {out}"
    assert "academy-save" in page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")
    assert page.evaluate("document.cookie") == ""


def test_messages_and_limits(page, origins):
    open_exercise(page)
    # The page ignores a message that does not come from the runner frame.
    page.fill("#pyCode", "import time\ntime.sleep(0.8)\nprint('real end')")
    act(page, "py-run-py0.ctr")
    page.evaluate("window.postMessage({v: 1, type: 'done', id: 'r1'}, '*')")
    time.sleep(0.3)
    assert page.inner_text("#pyStatus").startswith("Running")
    wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Finished')")
    # The runner rejects malformed messages from the page.
    rejected = page.evaluate("""() => new Promise(res => {
      const f = document.querySelector('iframe[title="Python runner"]'); const got = [];
      const h = e => { if (e.source === f.contentWindow && e.data?.type === 'rejected') { got.push(e.data.reason); if (got.length === 4) { removeEventListener('message', h); res(got.sort()); } } };
      addEventListener('message', h);
      const o = new URL(f.src).origin;
      f.contentWindow.postMessage({ v: 1, type: 'run', id: 'a', code: 5, timeoutMs: 1000, files: [] }, o);
      f.contentWindow.postMessage({ v: 1, type: 'run', id: 'b', code: 'x'.repeat(200001), timeoutMs: 1000, files: [] }, o);
      f.contentWindow.postMessage({ v: 1, type: 'run', id: 'c', code: 'print(1)', timeoutMs: 1000, files: [{ name: '../x', bytes: new ArrayBuffer(1) }] }, o);
      f.contentWindow.postMessage({ v: 2, type: 'run' }, o);
    })""")
    assert rejected == ["bad code", "bad envelope", "bad file", "code too long"]
    # Output is capped.
    out = run(page, "for i in range(100000):\n    print('line', i)")
    assert "[Output truncated" in out and len(out) < 130000
    # Only the exercise's files are in /data.
    assert "[]" in run(page, "import os\nprint(os.listdir('/data'))")


def test_headers_and_origin_separation(page, origins):
    r = page.request.get(origins[1] + "/")
    csp = r.headers.get("content-security-policy", "")
    for part in ["default-src 'none'", "connect-src 'self'", f"frame-ancestors {origins[0]}", "'wasm-unsafe-eval'"]:
        assert part in csp
    assert "unsafe-eval'" not in csp.replace("wasm-unsafe-eval'", "")
    assert "set-cookie" not in r.headers
    assert page.request.get(origins[0] + "/python-runner/index.html").status == 404
    assert json.loads(page.request.get(origins[1] + "/config.json").text())["hostOrigins"] == [origins[0]]


def test_utm_project_runs_exports_and_works_locally(page, origins, tmp_path, pybrowser):
    if pybrowser.kind != "chromium":
        pytest.skip("export flow checked once")
    open_exercise(page, "py1.utm-6")
    script = page.evaluate("import('/python/content/module1.mjs').then(m => m.UTM_SCRIPT)")
    out = run(page, script, ex="py1.utm-6")
    assert "6 URLs: 1 ok, 2 fixed, 2 needs attention, 1 invalid" in out
    run(page, script, tests=True, ex="py1.utm-6")
    assert "passed" in page.inner_text("#pyTests") and "✗" not in page.inner_text("#pyTests")
    page.locator('#pyGrid input[value="0"]').check()
    assert saved(page, lambda s: "utm-url-cleaner" in s["reviews"])["reviews"]["utm-url-cleaner"]["checked"] == [0]
    with page.expect_download() as d:
        act(page, "py-zip-py1.utm-6")
    z = tmp_path / "p.zip"
    d.value.save_as(z)
    import subprocess, sys, zipfile
    zipfile.ZipFile(z).extractall(tmp_path)
    proj = tmp_path / "utm_cleaner"
    r = subprocess.run([sys.executable, "utm_cleaner.py", "urls.csv", "report.csv"], cwd=proj, capture_output=True, text=True)
    assert r.returncode == 0 and "6 URLs" in r.stdout, r.stderr
    if importlib.util.find_spec("pytest"):
        t = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider"], cwd=proj, capture_output=True, text=True)
        assert t.returncode == 0, t.stdout[-500:]


def test_start_failure_is_explained_and_retry_works(pybrowser, origins):
    ctx = pybrowser.new_context()
    p = ctx.new_page()
    p.set_default_timeout(20000)
    p.goto(origins[0] + "/")
    p.wait_for_selector("#nav button")
    p.evaluate("window.__skilltrailPythonStartMs = 2500")
    ctx.route(origins[1] + "/**", lambda route: route.abort())
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(p, "py-open-py0.ctr")
    wait_until(p, "document.getElementById('pyStatus').textContent === 'Python did not start'", 15000)
    assert "did not answer within" in p.inner_text("#pyExplain")
    assert p.locator('iframe[title="Python runner"]').count() == 0, "the failed iframe is removed"
    ctx.unroute(origins[1] + "/**")
    p.evaluate("window.__skilltrailPythonStartMs = 60000")
    act(p, "py-retry")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    ctx.close()


def test_learner_tests_are_ignored_and_test_runs_are_fresh(page):
    open_exercise(page)
    run(page, "import json\njson.loads = None\nprint('patched')")
    solution = page.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].solution)")
    code = solution + "\nimport json\nprint(json.loads('[1]'))\n\ndef test_fake():\n    pass\n"
    out = run(page, code, tests=True)
    assert "[1]" in out, "a test run starts in a fresh interpreter"
    tests = page.inner_text("#pyTests")
    assert "test_fake" not in tests and "2 / 2 passed" in tests


def test_questions_module2_and_passport(page):
    open_exercise_q = lambda: None
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-open-py2.traceback")
    assert page.locator("iframe").count() == 0, "questions do not load Python"
    for q, choice in [("q_line", 1), ("q_type", 1), ("q_cause", 0)]:
        page.locator(f'#pyQuestions input[name="{q}"][value="{choice}"]').check()
    act(page, "py-answer-py2.traceback")
    assert "2 / 3 right" in page.inner_text("#pyStatus")
    assert "Keys are case-sensitive" in page.inner_text("#pyQuestions")
    act(page, "skill")
    text = page.inner_text("#pyPassport")
    assert "Read a traceback: line and error type" in text and "Shown on your own" in text
    assert page.errors == []


def test_evaluation_reference_recorded_and_unknown_attempt_reported(page, tmp_path):
    """CP-003: new attempts name their frozen referential; an imported attempt
    with an unknown reference is kept, not counted, and explicitly reported."""
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-open-py2.traceback")
    for q, choice in [("q_line", 1), ("q_type", 1), ("q_cause", 0)]:
        page.locator(f'#pyQuestions input[name="{q}"][value="{choice}"]').check()
    act(page, "py-answer-py2.traceback")
    doc = saved(page, lambda s: s["attempts"])
    assert doc["attempts"][-1]["evaluationRef"] == "py2.traceback@1"
    old = {
        "format": "skilltrail.python.backup",
        "version": 2,
        "data": {
            "schema": "skilltrail.python",
            "version": 2,
            "exercises": {},
            "attempts": [{"id": "ghost-attempt", "exerciseId": "ghost", "version": 9, "evaluationRef": "ghost@9", "at": "2026-12-16T10:00:00.000Z", "seed": 1, "mode": "tests", "passed": 1, "total": 1, "ok": True, "passedTests": ["test_x"], "failed": []}],
            "help": [],
            "projects": {},
        },
    }
    path = tmp_path / "unknown-reference.json"
    path.write_text(json.dumps(old), encoding="utf-8")
    act(page, "py-home")
    page.set_input_files("#pyImport", str(path))
    wait_until(page, "document.getElementById('pyImportResult').textContent.startsWith('Imported:')")
    assert "ghost-attempt" in [a["id"] for a in saved(page, lambda s: any(a["id"] == "ghost-attempt" for a in s["attempts"]))["attempts"]]
    act(page, "skill")
    notice = page.inner_text("#pyUnresolved")
    assert "1 historical attempt not counted" in notice and "unknown evaluation reference" in notice and "ghost@9" in notice
    assert page.errors == []


def reopen(page, origins):
    """Leave the page completely, then open it again: a plain reload can
    start the new page before the old one has released the write lock
    (seen in Firefox), which makes the new tab read-only."""
    page.goto("about:blank")
    page.goto(origins[0] + "/")
    page.wait_for_selector("#nav button")
    wait_until(page, "document.getElementById('warning').textContent.trim() === ''", 10000)


FORMAT1 = {
    "schema": "skilltrail.python",
    "version": 1,
    "exercises": {"py0.ctr": {"head": "r-1", "revisions": [{"id": "r-1", "at": "2026-11-02T10:00:00.000Z", "kind": "run", "code": "# saved by format 1\nctr = 3\n"}]}},
    "attempts": [],
    "help": [],
    "reviews": {},
}


def test_migration_to_indexeddb(page, origins):
    """Format 1 (localStorage) → IndexedDB: verified, kept, done once, and a
    later write of format 1 by an older tab is merged without overwriting."""
    old = json.dumps(FORMAT1)
    page.evaluate("t => localStorage.setItem('skilltrail.python.v1', t)", old)
    reopen(page, origins)
    open_exercise(page)
    assert "saved by format 1" in page.input_value("#pyCode")
    assert page.evaluate("localStorage.getItem('skilltrail.python.v1')") == old, "the old save is never deleted nor changed"
    marker = json.loads(page.evaluate("localStorage.getItem('skilltrail.python.migration')"))
    assert marker["to"] == "indexeddb" and len(marker["sha256"]) == 64
    meta = page.evaluate(IDB_READ, "meta")
    assert meta["verified"] is True and meta["migratedFrom"]["chars"] == len(old)
    run(page, "ctr = 4  # after the migration\n")
    assert "after the migration" in saved(page, lambda s: "after" in s["exercises"]["py0.ctr"]["revisions"][-1]["code"])["exercises"]["py0.ctr"]["revisions"][-1]["code"]
    # Reload: nothing migrated twice (the new code stays).
    reopen(page, origins)
    open_exercise(page)
    assert "after the migration" in page.input_value("#pyCode")
    # An older Academy tab writes format 1 again: merged, nothing lost.
    newer = dict(FORMAT1, exercises={**FORMAT1["exercises"], "py0.pacing": {"head": "r-9", "revisions": [{"id": "r-9", "at": "2026-12-01T10:00:00.000Z", "kind": "run", "code": "# from an older tab\n"}]}})
    page.evaluate("t => localStorage.setItem('skilltrail.python.v1', t)", json.dumps(newer))
    reopen(page, origins)
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector("text=older version of this page")
    doc = saved(page, lambda s: "py0.pacing" in s["exercises"])
    assert doc["exercises"]["py0.pacing"]["revisions"][0]["code"] == "# from an older tab\n"
    assert "after the migration" in doc["exercises"]["py0.ctr"]["revisions"][-1]["code"]
    assert page.errors == []


def test_unreadable_old_save_is_kept_and_not_overwritten(page):
    page.evaluate("localStorage.setItem('skilltrail.python.v1', '{broken')")
    page.reload()
    page.wait_for_selector("#nav button")
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector("text=was not moved to the new storage")
    assert page.locator("text=nothing will be saved over it").count() == 1
    assert page.evaluate("localStorage.getItem('skilltrail.python.v1')") == "{broken"
    assert page.evaluate(IDB_READ, "state") is None


PROJECT_RUN = """async ([project, extra]) => {
  const m = await import('/python/client.mjs');
  window.__pc ??= m.createClient();
  await window.__pc.start();
  const entry = project.files.find(f => f.path === project.entry);
  const r = await window.__pc.run(entry.text, { timeoutMs: 20000, project, ...extra });
  return { type: r.type, out: r.out.map(x => x[1]).join(''), tests: r.tests, own: r.ownTests, message: r.message };
}"""


def test_project_runs_and_path_rules(page, origins):
    files = [
        {"path": "main.py", "text": "import os\nfrom report import total\nprint(total('data/spend.csv'), sorted(os.listdir('.')))\n"},
        {"path": "report.py", "text": "import csv\ndef total(path):\n    return sum(float(r['spend']) for r in csv.DictReader(open(path)))\n"},
        {"path": "data/spend.csv", "text": "spend\n10.5\n4.5\n"},
        {"path": "tests/test_report.py", "text": "from report import total\ndef test_total():\n    \"\"\"adds the column\"\"\"\n    assert total('data/spend.csv') == 15\n"},
        {"path": "README.md", "text": "# Demo\n"},
    ]
    r = page.evaluate(PROJECT_RUN, [{"entry": "main.py", "files": files}, {}])
    assert r["type"] == "done" and "15.0 ['README.md', 'data', 'main.py', 'report.py', 'tests']" in r["out"], r
    r = page.evaluate(PROJECT_RUN, [{"entry": "main.py", "files": files, "runTests": True}, {}])
    assert r["own"] is True and [(t["name"], t["ok"]) for t in r["tests"]] == [("test_total", True)], r
    # Only the open project's files: nothing left from another project.
    r = page.evaluate(PROJECT_RUN, [{"entry": "app.py", "files": [{"path": "app.py", "text": "import os\nprint(sorted(os.listdir('.')), os.path.exists('/project/report.py'))\n"}]}, {}])
    assert "['app.py'] False" in r["out"], r
    # The runner checks paths again, whatever the page sent.
    bad = {
        "../evil.py": "bad project file",
        "/abs.py": "bad project file",
        "a/b/c/d.py": "bad project file",
        ".hidden.py": "bad project file",
        "run.sh": "bad project file",
    }
    for path, reason in bad.items():
        r = page.evaluate(PROJECT_RUN, [{"entry": "main.py", "files": [{"path": "main.py", "text": "print(1)"}, {"path": path, "text": "x"}]}, {}])
        assert r["type"] == "rejected" and r["message"] == reason, (path, r)
    r = page.evaluate(PROJECT_RUN, [{"entry": "main.py", "files": [{"path": "main.py", "text": "print(1)"}, {"path": "Main.py", "text": "print(2)"}]}, {}])
    assert r["message"] == "duplicate project path"
    r = page.evaluate(PROJECT_RUN, [{"entry": "notes.md", "files": [{"path": "notes.md", "text": "print(1)"}]}, {}])
    assert r["message"] == "bad entry"
    assert page.errors == []


def test_project_workspace(page, tmp_path):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "My Demo")
    act(page, "py-pjnew")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    assert page.locator(".pyfile").inner_text() == "main.py"
    run_count = lambda: page.evaluate("document.getElementById('pyStatus').dataset.runs")
    before = run_count()
    act(page, "py-pjrun")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "Hello, Skilltrail!" in page.inner_text("#pyConsole")
    before = run_count()
    act(page, "py-pjtest")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "1 / 1 passed" in page.inner_text("#pyTests"), (page.inner_text("#pyStatus"), page.inner_text("#pyTests"), page.inner_text("#pyConsole"))
    # A bad name is explained; a good one is added and edited.
    page.fill("#pyNewFile", "../evil.py")
    act(page, "py-pjadd")
    assert "not allowed" in page.inner_text("#pySaved")
    page.fill("#pyNewFile", "kpis.py")
    act(page, "py-pjadd")
    page.fill("#pyCode", "def ctr(c, i):\n    return c / i * 100\n")
    act(page, "py-pjfile-main.py")
    page.fill("#pyCode", "from kpis import ctr\nprint(ctr(5, 200))\n")
    before = run_count()
    act(page, "py-pjrun")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "2.5" in page.inner_text("#pyConsole")
    # Delete with confirmation: kept in "Deleted files", restorable.
    act(page, "py-pjfile-kpis.py")
    act(page, "py-pjdel-kpis.py")
    act(page, "py-pjdelyes-kpis.py")
    assert "Deleted files (1)" in page.inner_text(".pybrief")
    page.locator("summary", has_text="Deleted files").click()
    act(page, "py-pjrestore-0")
    assert page.locator('[data-action="py-pjfile-kpis.py"]').count() == 1
    doc = saved(page, lambda s: "my-demo" in s["projects"] and "kpis.py" in s["projects"]["my-demo"]["files"])
    assert doc["projects"]["my-demo"]["entry"] == "main.py"
    # Export, then import it back (a second project, nothing overwritten).
    with page.expect_download() as d:
        act(page, "py-pjzip")
    z = tmp_path / "my_demo.zip"
    d.value.save_as(z)
    import zipfile
    names = sorted(zipfile.ZipFile(z).namelist())
    assert "my_demo/kpis.py" in names and "my_demo/tests/test_helpers.py" in names
    act(page, "py-projects")
    page.set_input_files("#pyProjectImport", str(z))
    page.wait_for_selector("text=Imported as")
    assert page.locator("h1#pyTitle").inner_text() == "my-demo-2"
    # A hostile archive is refused with a reason.
    bad = tmp_path / "bad.zip"
    with zipfile.ZipFile(bad, "w") as zf:
        zf.writestr("../evil.py", "x")
    act(page, "py-projects")
    page.set_input_files("#pyProjectImport", str(bad))
    page.wait_for_selector("text=Nothing imported")
    assert "outside the project" in page.inner_text("#pyProjectResult")
    assert page.errors == []


def test_campaign_report_template(page):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "q3 report")
    page.select_option("#pyNewTemplate", "campaign-report")
    act(page, "py-pjnew")
    for f in ["main.py", "report/cleaning.py", "report/kpis.py", "report/charts.py", "tests/test_report.py", "data/campaigns.csv", "requirements.txt", "SYNTHESIS.md", "README.md"]:
        assert page.locator(f'[data-action="py-pjfile-{f}"]').count() == 1, f
    assert page.locator("#pyGrid input").count() == 7
    page.locator("#pyGrid input").first.check()
    assert page.inner_text("#pyGridScore") == "1/7"
    assert saved(page, lambda s: "q3-report" in s.get("reviews", {}))["reviews"]["q3-report"]["checked"] == [0]
    page.locator("#pyModel summary").click()
    assert "Limits." in page.inner_text("#pyModel")
    doc = saved(page, lambda s: "q3-report" in s["projects"])
    assert doc["projects"]["q3-report"]["template"] == "campaign-report"
    if not any((ACADEMY / "python-runner" / "pyodide").glob("pandas-*.whl")):
        wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjrun")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
        assert "not installed in this copy" in page.inner_text("#pyConsole")
    assert page.errors == []


def test_reviews(page):
    open_exercise(page)
    code = page.input_value("#pyCode").replace("ctr = ...", "ctr = clicks / impressions * 100")
    run(page, code, tests=True)
    act(page, "py-home")
    act(page, "py-reviews")
    text = page.inner_text("main")
    assert "no schedule" in text and "never counts as retention" in text
    button = page.locator('[data-action^="py-revstart-"]', has_text="Review with").first
    target = button.get_attribute("data-action")[len("py-revstart-"):].split("|")
    assert target[0] != "py0.ctr", "a review offers another activity"
    button.click()
    assert "Review ·" in page.inner_text(".pybrief")
    ex = page.evaluate("id => import('/python/content/index.mjs').then(m => ({starter: m.exerciseById[id].starter, solution: m.exerciseById[id].solution, kind: m.exerciseById[id].kind}))", target[0])
    if ex["kind"] != "questions":
        assert page.input_value("#pyCode") == ex["starter"], "a review starts from the starting code"
        wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
        run(page, ex["solution"], tests=True, ex=target[0])
        doc = saved(page, lambda s: any(a.get("context") for a in s["attempts"]))
        assert [a["context"] for a in doc["attempts"] if a.get("context")] == [{"review": target[1]}]
    assert page.errors == []


def test_ab_reanalysis_template_and_module4(page):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    # Wait for the workspace opening state to resolve (slow IndexedDB start in Firefox CI).
    page.wait_for_selector('[data-action="py-projects"]')
    assert "Statistics with Python" in page.inner_text("main")
    act(page, "py-projects")
    page.fill("#pyNewName", "ab")
    page.select_option("#pyNewTemplate", "ab-reanalysis")
    act(page, "py-pjnew")
    page.wait_for_selector('[data-action="py-pjfile-data/pricing.csv"]')
    doc = saved(page, lambda s: "ab" in s["projects"])
    files = doc["projects"]["ab"]["files"]
    assert files["data/pricing.csv"]["revisions"][0]["content"].startswith("user_id,variant,converted,revenue")
    assert "NotImplementedError" in files["abtest/stats.py"]["revisions"][0]["content"]
    page.locator("#pyModel summary").click()
    assert "Model abtest/stats.py" in page.inner_text("#pyModel")
    # Project 4: its two exports arrive with it.
    act(page, "py-projects")
    page.fill("#pyNewName", "weekly")
    page.select_option("#pyNewTemplate", "weekly-report")
    act(page, "py-pjnew")
    page.wait_for_selector('[data-action="py-pjfile-data/daily-de.csv"]')
    assert "Run main.py" in page.inner_text(".pyeditor")
    # A Module 4 page names its Finance Lab lessons.
    act(page, "py-projects")
    act(page, "py-home")
    act(page, "py-open-py4.ab-test")
    assert "In the Finance Lab:" in page.inner_text(".pybrief")
    assert page.errors == []


def test_codemirror_option(page):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.check("#pyEditorPref")
    page.fill("#pyNewName", "cm")
    act(page, "py-pjnew")
    page.wait_for_selector(".cm-editor .cm-content")
    assert page.locator("#pyCode").is_hidden()
    content = page.locator(".cm-content")
    assert "code editor" in content.get_attribute("aria-label")
    content.click()
    page.keyboard.press("Control+End")
    page.keyboard.type("\nprint('typed in CodeMirror')")
    doc = saved(page, lambda s: "typed in CodeMirror" in s["projects"]["cm"]["files"]["main.py"]["revisions"][-1]["content"])
    assert "typed in CodeMirror" in doc["projects"]["cm"]["files"]["main.py"]["revisions"][-1]["content"]
    # Keyboard users can leave the editor: Escape, then Tab.
    content.click()
    page.keyboard.press("Escape")
    page.keyboard.press("Tab")
    assert not page.evaluate("document.activeElement.closest('.cm-editor') !== null")
    # Running uses what was typed.
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, "py-pjrun")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "typed in CodeMirror" in page.inner_text("#pyConsole")
    # Switching back: the simple editor returns.
    act(page, "py-projects")
    page.uncheck("#pyEditorPref")
    act(page, "py-pjopen-cm")
    assert page.locator("#pyCode").is_visible() and page.locator(".cm-editor").count() == 0
    assert page.csp == [] and page.errors == []


def test_lock_recovery_keeps_typed_code(page, origins):
    """QA-002: when the writing tab closes, the read-only tab can resume
    saving without a manual reload, and the code typed in it is kept."""
    open_exercise(page)
    page.fill("#pyCode", "print('from the first tab')")
    page.wait_for_timeout(800)
    other = page.context.new_page()
    other.goto(origins[0] + "/")
    other.wait_for_selector("#nav button")
    assert "Another tab" in other.locator("#warning").inner_text()
    open_exercise(other)
    assert "first tab" in other.input_value("#pyCode")
    other.fill("#pyCode", "print('typed in the read-only tab')")
    assert "Not saved" in other.inner_text("#pySaved") or "cannot" in other.inner_text("#pySaved") or "Another tab" in other.inner_text("#pySaved")
    # Never two writers: the resume button appears only once the first tab is gone.
    assert other.locator('[data-action="resume-writing"]').count() == 0
    page.close()
    other.locator('[data-action="resume-writing"]').wait_for(timeout=10000)
    other.locator('[data-action="resume-writing"]').click()
    other.wait_for_selector("#nav button")
    assert "Another tab" not in other.locator("#warning").inner_text()
    s = saved(other, lambda s: s["exercises"].get("py0.ctr") and any("read-only tab" in r["code"] for r in s["exercises"]["py0.ctr"]["revisions"]))
    revs = [r["code"] for r in s["exercises"]["py0.ctr"]["revisions"]]
    assert any("read-only tab" in c for c in revs) and any("first tab" in c for c in revs), revs
    open_exercise(other)
    assert "read-only tab" in other.input_value("#pyCode")
    wait_until(other, "document.getElementById('pySaved').textContent !== 'Saving…'", 5000)


def test_missions_page_lists_existing_missions(page):
    """QA-003: the missions that exist are reachable from the Missions menu."""
    act(page, "mission")
    rows = page.locator('[data-action^="l-lesson-mission."]')
    assert rows.count() >= 3, page.inner_text("main")
    rows.first.click()
    assert "Mission" in page.inner_text("main")


def _complete_template_project(page, name, template_key, module_file, template_name, test_count, main_text):
    """Create a project template, prove the incomplete template fails its
    own tests in the real Runner, fill the model files through the editor,
    then prove its tests and entry point pass. Returns the saved project doc."""
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    assert "Web & Data Engineering" in page.inner_text("main")
    act(page, "py-projects")
    page.fill("#pyNewName", name)
    page.select_option("#pyNewTemplate", template_key)
    act(page, "py-pjnew")
    page.wait_for_selector('[data-action="py-pjfile-main.py"]')
    assert page.locator("#pyGrid input").count() == 8
    doc = saved(page, lambda s: name in s.get("projects", {}))
    assert doc["projects"][name]["template"] == template_key
    files = doc["projects"][name]["files"]
    expected_data = {
        "seo-crawl-audit": ("data/crawl.csv", "data/site/home.html"),
        "api-data-pipeline": ("data/api_fixture.json",),
        "churn-model": ("data/churn.csv",),
        "harbor-pine-orders": ("data/orders.csv", "data/catalogue.json"),
    }[template_key]
    for path in expected_data:
        assert path in files, path
    model = page.evaluate("([file, tpl]) => import(file).then(m => m[tpl].modelFiles)", [f"/python/content/{module_file}", template_name])
    for path in model:
        assert "NotImplementedError" in files[path]["revisions"][-1]["content"], path
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    runs = lambda: page.evaluate("document.getElementById('pyStatus').dataset.runs")
    before = runs()
    act(page, "py-pjtest")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
    assert page.locator("#pyTests li.pass").count() == 0, page.inner_text("#pyTests")
    assert page.locator("#pyTests li.fail").count() >= 1, page.inner_text("#pyTests")
    for path, code in model.items():
        act(page, f"py-pjfile-{path}")
        page.fill("#pyCode", code)
    before = runs()
    act(page, "py-pjtest")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
    assert page.locator("#pyTests li.fail").count() == 0, page.inner_text("#pyTests")
    assert page.locator("#pyTests li.pass").count() == test_count, page.inner_text("#pyTests")
    before = runs()
    act(page, "py-pjrun")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
    assert main_text in page.inner_text("#pyConsole"), page.inner_text("#pyConsole")
    doc = saved(page, lambda s: all("NotImplementedError" not in v["revisions"][-1]["content"] for k, v in s["projects"][name]["files"].items() if k in model))
    assert all("NotImplementedError" not in doc["projects"][name]["files"][k]["revisions"][-1]["content"] for k in model)
    return doc


def test_seo_crawl_audit_project_runs_in_runner(page):
    """Project 5: incomplete template fails, model passes its 5 own tests and main writes the 18-issue fixture audit."""
    _complete_template_project(page, "seo-audit", "seo-crawl-audit", "project5.mjs", "SEO_CRAWL_AUDIT_TEMPLATE", 5, "Audited 9 crawl rows: 18 issues")
    assert page.csp == [] and page.errors == []


def test_api_data_pipeline_project_runs_in_runner(page):
    """Project 6: incomplete template fails, model passes its 5 own tests and main runs simulated pagination/retry/SQLite in the Runner."""
    _complete_template_project(page, "api-pipeline", "api-data-pipeline", "project6.mjs", "API_DATA_PIPELINE_TEMPLATE", 5, "Accepted 5 orders, rejected 7 records; 5 rows in pipeline.db")
    assert page.csp == [] and page.errors == []


def test_harbor_pine_project_runs_in_runner(page):
    """Practice project on the ATLAS shop: incomplete template fails, model passes its 6 own tests and main prints the report."""
    _complete_template_project(page, "harbor-orders", "harbor-pine-orders", "harbor-pine.mjs", "HARBOR_ORDERS_TEMPLATE", 6, "30 orders lose money: -162.00")
    assert page.get_by_role("region", name="Program output").count() == 1
    for box in page.locator("#pyGrid input").all():
        size = box.bounding_box()
        assert size["width"] >= 24 and size["height"] >= 24, size
    assert page.csp == [] and page.errors == []


def test_project_says_what_to_do(page):
    """A template project opens on its task; choosing a file on a phone shows the code; states follow the work."""
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    act(page, "py-projects")
    page.fill("#pyNewName", "orders")
    page.select_option("#pyNewTemplate", "harbor-pine-orders")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Find out which orders of the shop make money" in page.inner_text("#pyTodo")
    assert "to write" in page.inner_text("#pyTodo")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.locator("#pyTodo").is_visible() and not page.locator(".pyeditor").is_visible()
    page.locator("#pyInstructions summary").click()
    assert "Harbor & Pine is a fictional shop" in page.inner_text("#pyInstructions")
    for row in page.locator(".pyfiles .linkish").all():
        assert row.bounding_box()["height"] >= 44
    for width in (320, 390):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.evaluate("document.documentElement.scrollWidth") <= width
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    assert page.inner_text("#pyCheck") == "Check my tests"
    act(page, "py-pjtodo-shop/figures.py")
    page.wait_for_selector("#pyCode[data-path='shop/figures.py']")
    assert page.locator(".pyeditor").is_visible() and not page.locator("#pyTodo").is_visible()
    page.fill("#pyCode", "def order_result(lines, catalogue):\n    return {}\n")
    act(page, "py-pane-brief")
    act(page, "py-pjfile-main.py")
    page.wait_for_selector("#pyCode[data-path='main.py']")
    act(page, "py-pane-brief")
    assert "written" in page.inner_text("#pyTodo [data-todo=done]")
    # An empty project has no task to show.
    act(page, "py-projects")
    page.fill("#pyNewName", "mine")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyCode[data-project=mine]", state="attached")
    assert page.locator("#pyTodo").count() == 0
    assert page.csp == [] and page.errors == []


def test_cp009_message_limits_and_structure(page):
    """CP-009: unexpected types, invalid ids/timeouts/tests and oversized files/counts are rejected."""
    open_exercise(page)
    rejected = page.evaluate("""() => new Promise(res => {
      const f = document.querySelector('iframe[title="Python runner"]');
      const reasons = [];
      const base = { v: 1, type: 'run', id: 'ok', code: 'print(1)', timeoutMs: 1000, files: [] };
      const msgs = [
        { v: 1, type: 'unexpected' },
        { ...base, id: 'bad id!' },
        { ...base, id: 't1', timeoutMs: 99 },
        { ...base, id: 't2', files: Array.from({ length: 6 }, (_, i) => ({ name: `f${i}.txt`, bytes: new ArrayBuffer(0) })) },
        { ...base, id: 't3', files: [{ name: 'big.txt', bytes: new ArrayBuffer(2000001) }] },
        { ...base, id: 't4', tests: { code: 'x'.repeat(60001), seed: 1 } },
        { ...base, id: 't5', project: { entry: 'main.py', files: [{ path: '../x.py', text: 'x' }] } },
      ];
      const h = e => {
        if (e.source === f.contentWindow && e.data?.type === 'rejected') {
          reasons.push(e.data.reason);
          if (reasons.length === msgs.length) { removeEventListener('message', h); res(reasons.sort()); }
        }
      };
      addEventListener('message', h);
      const o = new URL(f.src).origin;
      for (const m of msgs) f.contentWindow.postMessage(m, o);
    })""")
    assert rejected == ["bad file", "bad id", "bad project file", "bad tests", "bad timeout", "too many files", "unknown type"], rejected
    assert "still ok" in run(page, "print('still ok')")


def test_cp009_imported_html_is_inert_and_output_is_escaped(page, tmp_path):
    """CP-009: imported .html is inert text (never rendered/executed); Python output/errors cannot inject DOM."""
    import zipfile
    z = tmp_path / "inert.zip"
    html = '<script>window.__htmlExecuted=1</script><img src="x" onerror="window.__htmlExecuted=2">'
    with zipfile.ZipFile(z, "w") as zf:
        zf.writestr("inert/main.py", "print(open('data/page.html', encoding='utf-8').read())\n")
        zf.writestr("inert/data/page.html", html)
        zf.writestr("inert/README.md", "# inert\n")
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    act(page, "py-projects")
    page.set_input_files("#pyProjectImport", str(z))
    page.wait_for_selector("text=Imported as")
    assert page.locator("h1#pyTitle").inner_text() == "inert"
    assert page.evaluate("window.__htmlExecuted") is None
    page.locator('[data-action="py-pjfile-data/page.html"]').click()
    assert "<script>window.__htmlExecuted=1</script>" in page.input_value("#pyCode")
    assert page.evaluate("window.__htmlExecuted") is None
    page.locator('[data-action="py-pjfile-main.py"]').click()
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, "py-pjrun")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    console = page.inner_text("#pyConsole")
    assert "<script>window.__htmlExecuted=1</script>" in console
    assert page.evaluate("window.__htmlExecuted") is None
    assert page.locator('#pyConsole script, #pyConsole img, img[src="x"]').count() == 0
    # Output and tracebacks containing HTML remain literal text.
    open_exercise(page)
    code = "print('<img src=x onerror=\"window.__pyXss=1\"><script>window.__pyXss=2</script>')\nraise ValueError('<b>bad</b>')\n"
    page.fill("#pyCode", code)
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, "py-run-py0.ctr")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 40000)
    assert "<img src=x" in page.inner_text("#pyConsole")
    assert page.locator("#pyConsole img, #pyConsole script, #pyExplain b, #pyExplain img, #pyExplain script").count() == 0
    assert page.evaluate("window.__pyXss") is None
    assert page.errors == []


def test_module7_exercise_runs_in_runner(page):
    """Module 7: starter fails, solution passes tests and NumPy works in the real Runner (when the wheel is present)."""
    if not any((ACADEMY / "python-runner" / "pyodide").glob("numpy-*.whl")):
        pytest.skip("numpy wheel not fetched in this copy; the scientific workflow runs Module 7 with wheels")
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    assert "Towards AI Engineering" in page.inner_text("main")
    act(page, "py-open-py7.logistic-predict")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    ex = page.evaluate("import('/python/content/module7.mjs').then(m => { const e = m.MODULE7.exercises.find(x => x.id === 'py7.logistic-predict'); return { starter: e.starter, solution: e.solution }; })")
    run(page, ex["starter"], tests=True, ex="py7.logistic-predict")
    assert page.locator("#pyTests li.pass").count() == 0, page.inner_text("#pyTests")
    assert page.locator("#pyTests li.fail").count() >= 1, page.inner_text("#pyTests")
    run(page, ex["solution"], tests=True, ex="py7.logistic-predict")
    assert page.locator("#pyTests li.fail").count() == 0, page.inner_text("#pyTests")
    assert page.locator("#pyTests li.pass").count() >= 5, page.inner_text("#pyTests")
    assert page.errors == [] and page.csp == []


def test_churn_model_project_runs_in_runner(page):
    """Project 7: incomplete template fails, NumPy model passes its 4 own tests and main reports the synthetic fixture honestly."""
    if not any((ACADEMY / "python-runner" / "pyodide").glob("numpy-*.whl")):
        pytest.skip("numpy wheel not fetched in this copy; the scientific workflow runs Project 7 with wheels")
    _complete_template_project(page, "churn-project", "churn-model", "project7.mjs", "CHURN_MODEL_TEMPLATE", 4, "Rows 1000 | churn 27.7%")
    assert page.csp == [] and page.errors == []


def test_import_project_text_mentions_html(page):
    """The ZIP import help lists every allowed text type, including inert .html files."""
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    act(page, "py-projects")
    assert "A .zip of text files (.py, .csv, .json, .txt, .html, .md)" in page.inner_text("main")
    assert page.errors == []


STALE_RUNNER_PREFIX = (
    "The Python runner refused this project (bad project file). If this is the first run after an update, "
    "an older cached Runner may still be active; if not, the Runner itself refused a file."
)
STALE_RUNNER_STATUS = {
    "saved": STALE_RUNNER_PREFIX + " The code from this run was saved on this device. Reload the page once to try the updated Runner. If it still fails after reloading, keep this message (bad project file) and check the project file types and paths.",
    "pending": STALE_RUNNER_PREFIX + " Saving the code from this run… Do not reload yet. Wait for the editor to confirm the save; if saving fails, Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
    "readonly": STALE_RUNNER_PREFIX + " This tab is read-only, so the code from this run is not saved on this device. If you need to reload the page, Export (.zip) first: it protects only the current unsaved file in the editor, not earlier unsaved edits in other files. If it still fails after a reload, keep this message (bad project file) and check the project file types and paths.",
    "failed": STALE_RUNNER_PREFIX + " The code from this run is not saved on this device. If you need to reload the page, Export (.zip) first: it protects only the current unsaved file in the editor, not earlier unsaved edits in other files. If it still fails after a reload, keep this message (bad project file) and check the project file types and paths.",
}
STALE_RUNNER_TESTS = {
    "saved": "The tests did not run: the Runner refused the project. The code from this run was saved on this device: reload the page once to try the updated Runner.",
    "pending": "The tests did not run: the Runner refused the project. Saving the code from this run… Do not reload yet; wait for the editor to confirm the save.",
    "readonly": "The tests did not run: the Runner refused the project. This tab is read-only, so the code from this run is not saved on this device; Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
    "failed": "The tests did not run: the Runner refused the project. The code from this run is not saved on this device; Export (.zip) protects only the current unsaved file in the editor, not earlier unsaved edits in other files.",
}
STALE_RUNNER_EDITED_STATUS = (
    "You edited the project after this run was refused (bad project file). The code executed by that run is separate from "
    "your newer edits; the previous reload advice no longer applies. Run the project again for an up-to-date result."
)
STALE_RUNNER_EDITED_TESTS = (
    "You edited the project after these tests were refused. The previous reload advice no longer applies; "
    "run the tests again for an up-to-date result."
)


def _fake_runner_js(reject_all=False):
    reject = "true" if reject_all else "hasHtml"
    return """
let ready = false;
const send = (m) => parent.postMessage({ v: 1, ...m }, "*");
addEventListener("message", (e) => {
  const m = e.data;
  if (!m || m.v !== 1) return;
  if (m.type === "hello") {
    if (!ready) { ready = true; send({ type: "starting" }); send({ type: "ready", pyodide: "314.0.8", loadMs: 1, isolated: false, interrupt: false }); }
    return;
  }
  if (m.type === "run") {
    const hasHtml = m.project && Array.isArray(m.project.files) && m.project.files.some((f) => /\\.html$/i.test(f.path || ""));
    if (""" + reject + """) send({ type: "rejected", reason: "bad project file", id: m.id });
    else send({ type: "done", id: m.id, ms: 1 });
  }
});
"""


def _install_fake_runner(page, origins, reject_all=False):
    body = _fake_runner_js(reject_all)
    page.context.route(origins[1] + "/runner.mjs", lambda route: route.fulfill(status=200, content_type="text/javascript", body=body))


def _open_probe_project(page, name, with_html=True):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-projects"]')
    act(page, "py-projects")
    page.fill("#pyNewName", name)
    page.select_option("#pyNewTemplate", "empty")
    act(page, "py-pjnew")
    page.wait_for_selector('[data-action="py-pjfile-main.py"]')
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 15000)
    if with_html:
        page.fill("#pyNewFile", "data/page.html")
        act(page, "py-pjadd")
        page.wait_for_selector('[data-action="py-pjfile-data/page.html"]')
    page.locator('[data-action="py-pjfile-main.py"]').click()
    page.wait_for_selector('[data-action="py-pjfile-main.py"]')
    wait_until(page, "document.getElementById('pyCode').dataset.path === 'main.py'", 5000)


def _doc_has_main_marker(doc, project, marker):
    if not doc:
        return False
    revisions = doc.get("projects", {}).get(project, {}).get("files", {}).get("main.py", {}).get("revisions", [])
    return any(marker in r.get("content", "") for r in revisions)


def _stored_has_main_marker(page, project, marker):
    return _doc_has_main_marker(saved(page), project, marker)


def _run_project_tests_and_wait(page):
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, "py-pjtest")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 10000)


def _export_zip_main(page, tmp_path, name):
    import zipfile
    with page.expect_download() as dl:
        act(page, "py-pjzip")
    path = tmp_path / f"{name}.zip"
    dl.value.save_as(path)
    with zipfile.ZipFile(path) as z:
        return "\n".join(z.read(n).decode("utf-8") for n in z.namelist() if n.endswith("/main.py"))


def test_stale_runner_saved_project_reports_persisted_state(page, origins):
    """QA-006 saved case: only after IndexedDB confirms the edit may the message say it is saved and advise reload."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa006-saved")
    page.fill("#pyCode", "# qa006 saved marker\n")
    doc = saved(page, lambda s: _doc_has_main_marker(s, "qa006-saved", "# qa006 saved marker"), timeout=10)
    assert _doc_has_main_marker(doc, "qa006-saved", "# qa006 saved marker")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    _run_project_tests_and_wait(page)
    wait_until(page, "document.getElementById('pyStatus').dataset.saveState === 'saved'", 5000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["saved"]
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState") == "saved"
    assert page.inner_text("#pySaved") == "Saved on this device"
    assert page.inner_text("#pyTests") == STALE_RUNNER_TESTS["saved"]
    assert "No test file found" not in page.inner_text("#pyTests")
    assert _stored_has_main_marker(page, "qa006-saved", "# qa006 saved marker")
    assert not page.errors


def test_stale_runner_read_only_tab_never_claims_saved_and_export_keeps_edits(page, origins, tmp_path):
    """QA-006 read-only case: a read-only tab has unsaved edits; advise export before reload and keep editor text in the ZIP."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa006-readonly")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    other = page.context.new_page()
    other.set_default_timeout(20000)
    other.errors = []
    other.on("pageerror", lambda e: other.errors.append(str(e)))
    try:
        other.goto(origins[0] + "/")
        other.wait_for_selector("#nav button")
        wait_until(other, "document.getElementById('warning').textContent.includes('Another tab')", 10000)
        act(other, "lab")
        other.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        other.wait_for_selector('[data-action="py-projects"]')
        act(other, "py-projects")
        act(other, "py-pjopen-qa006-readonly")
        other.wait_for_selector('[data-action="py-pjfile-main.py"]')
        wait_until(other, "document.getElementById('pyStatus').textContent.includes('ready')", 15000)
        other.locator('[data-action="py-pjfile-main.py"]').click()
        other.wait_for_selector('[data-action="py-pjfile-main.py"]')
        wait_until(other, "document.getElementById('pyCode').dataset.path === 'main.py'", 5000)
        other.fill("#pyCode", "# qa006 readonly marker\n")
        _run_project_tests_and_wait(other)
        assert other.inner_text("#pyStatus") == STALE_RUNNER_STATUS["readonly"]
        assert other.evaluate("document.getElementById('pyStatus').dataset.saveState") == "readonly"
        assert other.inner_text("#pySaved") == "Not saved: Another tab is active: this tab can read your Python code but not save it."
        assert other.inner_text("#pyTests") == STALE_RUNNER_TESTS["readonly"]
        assert "Export (.zip)" in other.inner_text("#pyStatus")
        assert "protects only the current unsaved file in the editor, not earlier unsaved edits in other files" in other.inner_text("#pyStatus")
        assert "protects only the current unsaved file in the editor, not earlier unsaved edits in other files" in other.inner_text("#pyTests")
        assert "Saved on this device" not in other.inner_text("#pyStatus")
        assert not _stored_has_main_marker(other, "qa006-readonly", "# qa006 readonly marker")
        assert "# qa006 readonly marker" in _export_zip_main(other, tmp_path, "qa006-readonly")
        assert not other.errors and not page.errors
    finally:
        other.close()


def test_stale_runner_indexeddb_failure_never_claims_saved_and_export_keeps_edits(page, origins, tmp_path):
    """QA-006 storage failure: an injected IndexedDB write error must produce the not-saved message and export guidance."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa006-idbfail")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    page.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (key === 'state') throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
        return orig.call(this, value, key);
      };
    }""")
    page.fill("#pyCode", "# qa006 indexeddb failure marker\n")
    _run_project_tests_and_wait(page)
    wait_until(page, "document.getElementById('pyStatus').dataset.saveState === 'failed'", 10000)
    wait_until(page, "document.getElementById('pySaved').textContent.includes('Not saved')", 10000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["failed"]
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState") == "failed"
    assert page.inner_text("#pySaved") == "Not saved: This browser has no room left to save your Python work. Export it, then free some space."
    assert page.inner_text("#pyTests") == STALE_RUNNER_TESTS["failed"]
    assert "Export (.zip)" in page.inner_text("#pyStatus")
    assert "protects only the current unsaved file in the editor, not earlier unsaved edits in other files" in page.inner_text("#pyStatus")
    assert "Saved on this device" not in page.inner_text("#pyStatus")
    assert not _stored_has_main_marker(page, "qa006-idbfail", "# qa006 indexeddb failure marker")
    assert "# qa006 indexeddb failure marker" in _export_zip_main(page, tmp_path, "qa006-idbfail")
    assert not page.errors


def test_stale_runner_pending_write_waits_before_reload_advice(page, origins):
    """QA-006 pending async write: while confirmation is pending, say Saving…, do not claim saved or advise reload; then confirm."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa006-pending")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    page.evaluate("""() => {
      const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
      window.__origOnComplete = desc;
      Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(fn) {
          desc.set.call(this, function(ev) {
            const self = this;
            setTimeout(() => fn.call(self, ev), 900);
          });
        },
      });
    }""")
    page.fill("#pyCode", "# qa006 pending write marker\n")
    _run_project_tests_and_wait(page)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["pending"]
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState") == "pending"
    assert page.inner_text("#pySaved") == "Saving…"
    assert page.inner_text("#pyTests") == STALE_RUNNER_TESTS["pending"]
    assert "Do not reload yet" in page.inner_text("#pyStatus")
    assert "protects only the current unsaved file in the editor, not earlier unsaved edits in other files" in page.inner_text("#pyStatus")
    assert "latest changes are persisted" not in page.inner_text("#pyStatus")
    wait_until(page, "document.getElementById('pyStatus').dataset.saveState === 'saved'", 5000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["saved"]
    assert page.inner_text("#pySaved") == "Saved on this device"
    assert page.inner_text("#pyTests") == STALE_RUNNER_TESTS["saved"]
    assert _stored_has_main_marker(page, "qa006-pending", "# qa006 pending write marker")
    assert not page.errors


def test_runner_rejection_without_html_stays_generic(page, origins):
    """QA-006: a 'bad project file' rejection on a project without .html gets no cached-Runner/reload/saved-state diagnostic."""
    _install_fake_runner(page, origins, reject_all=True)
    _open_probe_project(page, "qa006-plain", with_html=False)
    page.fill("#pyCode", "# qa006 plain rejection marker\n")
    doc = saved(page, lambda s: _doc_has_main_marker(s, "qa006-plain", "# qa006 plain rejection marker"), timeout=10)
    assert _doc_has_main_marker(doc, "qa006-plain", "# qa006 plain rejection marker")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    _run_project_tests_and_wait(page)
    assert page.inner_text("#pyStatus") == "The runner refused this run (bad project file)."
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState ?? null") is None
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    assert page.inner_text("#pySaved") == "Saved on this device"
    assert page.inner_text("#pyTests") == "The tests did not run: the runner refused this run."
    assert not page.errors


def test_stale_runner_edit_after_confirmation_invalidates_reload_advice(page, origins):
    """QA-006 review 03: a newer edit supersedes the previous run's saved/reload advice; later saves stay separate."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa03-edit-confirmed")
    page.fill("#pyCode", "# qa03 first executed marker\n")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    _run_project_tests_and_wait(page)
    wait_until(page, "document.getElementById('pyStatus').dataset.saveState === 'saved'", 5000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["saved"]
    assert page.inner_text("#pyTests") == STALE_RUNNER_TESTS["saved"]
    assert "The code from this run was saved" in page.inner_text("#pyStatus")
    page.fill("#pyCode", "# qa03 later edit marker\n")
    assert page.inner_text("#pyStatus") == STALE_RUNNER_EDITED_STATUS
    assert page.inner_text("#pyTests") == STALE_RUNNER_EDITED_TESTS
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState ?? null") is None
    assert page.evaluate("document.getElementById('pyStatus').dataset.rejectionToken ?? null") is None
    assert "Reload the page" not in page.inner_text("#pyStatus")
    assert "latest changes are persisted" not in page.inner_text("#pyStatus")
    # The newer edit saves on its own, but the old reload advice is not reapplied.
    doc = saved(page, lambda s: _doc_has_main_marker(s, "qa03-edit-confirmed", "# qa03 later edit marker"), timeout=10)
    assert _doc_has_main_marker(doc, "qa03-edit-confirmed", "# qa03 later edit marker")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_EDITED_STATUS
    assert page.inner_text("#pyTests") == STALE_RUNNER_EDITED_TESTS
    assert not page.errors


def test_stale_runner_old_confirmation_does_not_confirm_new_edit(page, origins):
    """QA-006 review 03: after an edit, the old pending write's confirmation must not mark the new content saved."""
    _install_fake_runner(page, origins)
    _open_probe_project(page, "qa03-edit-pending")
    page.fill("#pyCode", "# qa03 pending first marker\n")
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
    page.evaluate("""(delay) => {
      const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
      window.__origOnComplete = desc;
      window.__delayedOncompleteCount = 0;
      Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
        configurable: true,
        get() { return desc.get.call(this); },
        set(fn) {
          desc.set.call(this, function(ev) {
            const self = this;
            setTimeout(() => {
              fn.call(self, ev);
              window.__delayedOncompleteCount = (window.__delayedOncompleteCount || 0) + 1;
            }, delay);
          });
        },
      });
    }""", 1200)
    _run_project_tests_and_wait(page)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_STATUS["pending"]
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState") == "pending"
    page.fill("#pyCode", "# qa03 pending new edit marker\n")
    assert page.inner_text("#pyStatus") == STALE_RUNNER_EDITED_STATUS
    assert page.inner_text("#pyTests") == STALE_RUNNER_EDITED_TESTS
    assert page.evaluate("document.getElementById('pyStatus').dataset.saveState ?? null") is None
    # The old transaction confirms while the newer autosave is still pending.
    wait_until(page, "(window.__delayedOncompleteCount || 0) >= 1", 10000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_EDITED_STATUS
    assert page.inner_text("#pyTests") == STALE_RUNNER_EDITED_TESTS
    assert "Reload the page" not in page.inner_text("#pyStatus")
    assert page.inner_text("#pySaved") == "Saving…"
    # The newer write confirms separately; the refusal message stays neutral.
    wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'", 15000)
    assert page.inner_text("#pyStatus") == STALE_RUNNER_EDITED_STATUS
    assert page.inner_text("#pyTests") == STALE_RUNNER_EDITED_TESTS
    assert _stored_has_main_marker(page, "qa03-edit-pending", "# qa03 pending new edit marker")
    assert not page.errors


def test_advice_matches_the_real_python_messages(page):
    open_exercise(page)
    start = page.input_value("#pyCode")
    for change, advice in [
        (("ctr = ...", "ctr = click / impressions * 100"), "Did you mean clicks?"),
        (("ctr = ...", "ctr = clicks ÷ impressions"), "Use / to divide"),
        (("ctr = ...", "ctr = clicks / impressions x 100"), "write * and not x"),
        (("ctr = ...", "ctr = (clicks / impressions * 100"), "Add the missing )"),
        (("ctr = ...", "  ctr = clicks"), "spaces it does not need"),
        (('"CTR:"', "“CTR:”"), "curly"),
        (('"CTR:"', '"CTR:'), "add the missing quote"),
    ]:
        run(page, start.replace(*change))
        assert advice in page.inner_text(".pyexplain"), change
    # A good run removes the advice.
    run(page, start.replace("...", "clicks / impressions * 100"))
    assert page.locator(".pyexplain:visible").count() == 0
    assert page.errors == []


def test_result_and_advice_come_first_on_a_phone(page):
    open_exercise(page)
    run(page, page.input_value("#pyCode").replace("ctr = ...", "ctr = click"))
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        page.get_by_role("tab", name="Console").click()
        result, advice, console = (page.locator(s).bounding_box() for s in ("#pyResult", ".pyexplain", "#pyConsole"))
        assert result["width"] >= width * 0.8
        assert result["y"] < advice["y"] < console["y"]
        assert page.evaluate("document.documentElement.scrollWidth") <= width
