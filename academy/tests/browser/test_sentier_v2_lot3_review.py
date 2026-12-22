"""SENTIER V2 INTEGRATION 03 REVIEW 01 — permanent tests for SNT-WS-001..005.

Each test reproduces one of the five anomalies identified by the independent
review and asserts the corrected real behaviour. Controlled delays use the real
Python UI/store with a test-only Runner stub served on the existing Runner
origin or an init-script fetch hold; no production Runner, engine, store,
referential, CSP or backup code is changed.
"""
import datetime
import importlib.util
import json
import os
import pathlib
import re
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
HAS_PYODIDE = (ACADEMY / "python-runner" / "pyodide" / "pyodide.asm.wasm").exists()


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def review_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def review_browser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        browser = kind.launch(**kwargs)
    except Exception as exc:
        pytest.skip(f"{request.param} not available: {str(exc).splitlines()[0][:120]}")
    browser.review_kind = request.param
    yield browser
    browser.close()


def wait_until(page, expr, timeout=30000, interval=0.05):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            last = page.evaluate(expr)
            if last:
                return last
        except Exception as exc:
            last = exc
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expr}; last={last!r}")


IDB_READ = """async (key) => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open('skilltrail-python'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  if (!db.objectStoreNames.contains('kv')) { db.close(); return null; }
  const v = await new Promise((ok, ko) => { const tx = db.transaction('kv').objectStore('kv').get(key); tx.onsuccess = () => ok(tx.result); tx.onerror = () => ko(tx.error); });
  db.close(); return v ?? null;
}"""


def python_saved(page):
    v = page.evaluate(IDB_READ, "state")
    return json.loads(v["text"]) if v else None


def saved_when(page, pred, timeout=10000):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            doc = python_saved(page)
            if doc is not None and pred(doc):
                return doc
        except Exception as exc:
            last = exc
        time.sleep(0.1)
    raise AssertionError(f"saved state never matched; last={last!r}")


# Test-only stub of the Runner protocol served at the real runner.mjs URL.
# It never executes code; tests decide when it becomes ready, what it reports
# and when it finishes. All messages sent to the parent are logged in
# window.__fakeEvents (Academy page) first.
FAKE_RUNNER_JS = r"""
(() => {
  let running = null;
  const send = (m) => parent.postMessage({ v: 1, ...m }, "*");
  const log = (type, data = {}) => parent.postMessage({ v: 1, type: "__test_" + type, ...data }, "*");
  addEventListener("message", (e) => {
    const m = e.data;
    if (!m || typeof m !== "object") return;
    if (m.__fake) {
      if (m.__fake === "ready") send({ type: "ready", pyodide: "314.0.8", loadMs: 1, isolated: false, interrupt: true });
      if (m.__fake === "finish" && running) {
        const cur = running;
        running = null;
        if (Array.isArray(m.tests)) send({ type: "tests", id: cur.id, results: m.tests });
        if (m.stdout) send({ type: "stdout", id: cur.id, text: m.stdout });
        if (m.type === "error") send({ type: "error", id: cur.id, message: m.message ?? "boom" });
        else send({ type: "done", id: cur.id, ms: 1, wallMs: 1 });
        log("finished", { id: cur.id });
      }
      return;
    }
    if (m.v !== 1) return;
    if (m.type === "hello") {
      send({ type: "starting" });
      log("hello");
      return;
    }
    if (m.type === "run") {
      running = m;
      log("run", {
        id: m.id,
        code: m.code,
        tests: !!m.tests,
        project: m.project ? { entry: m.project.entry, runTests: !!m.project.runTests, files: (m.project.files || []).map((f) => f.path) } : null,
        files: (m.files || []).map((f) => f.name),
      });
      return;
    }
    if (m.type === "stop") {
      log("stop");
      if (running) {
        const cur = running;
        running = null;
        send({ type: "stopped", id: cur.id, message: "Stopped." });
      }
    }
  });
})();
"""

INIT_EVENTS = """
window.__fakeEvents = [];
window.addEventListener("message", (e) => {
  const d = e.data;
  if (d && typeof d.type === "string" && d.type.indexOf("__test_") === 0) window.__fakeEvents.push(d);
});
"""

HOLD_ORDERS_FETCH = """
(() => {
  const orig = window.fetch.bind(window);
  window.__holdOrdersFetch = false;
  window.__dataFetchStarted = false;
  window.__pendingOrdersFetches = [];
  window.fetch = (input, init) => {
    const url = typeof input === "string" ? input : (input && input.url) || String(input);
    if (window.__holdOrdersFetch && /orders-2026-q3\\.csv/.test(url)) {
      window.__dataFetchStarted = true;
      return new Promise((resolve, reject) => {
        window.__pendingOrdersFetches.push(() => orig(input, init).then(resolve, reject));
      });
    }
    return orig(input, init);
  };
  window.__releaseOrdersFetch = () => {
    window.__holdOrdersFetch = false;
    const fns = window.__pendingOrdersFetches || [];
    window.__pendingOrdersFetches = [];
    fns.forEach((f) => f());
  };
})();
"""


def _page(browser, origins, query="", width=1440, height=900, fake_runner=False, hold_orders=False):
    ctx = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True)
    ctx.add_init_script(INIT_EVENTS)
    if hold_orders:
        ctx.add_init_script(HOLD_ORDERS_FETCH)
    if fake_runner:
        ctx.route(
            origins["pythonRunner"] + "/runner.mjs",
            lambda route: route.fulfill(status=200, content_type="text/javascript", body=FAKE_RUNNER_JS),
        )
    page = ctx.new_page()
    page.set_default_timeout(25000)
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(origins["academy"] + "/" + query)
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(100)
    return ctx, page


def _open_python_overview(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-open-py0.ctr"]')


def _open_real_exercise(page, ex="py0.ctr"):
    _open_python_overview(page)
    act(page, f"py-open-{ex}")
    wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 90000)


def _open_fake_exercise(page, ex="py0.ctr"):
    """Open an exercise with the Runner stub loaded but not yet ready."""
    _open_python_overview(page)
    act(page, f"py-open-{ex}")
    page.wait_for_selector("#pyWorkspace")
    page.wait_for_selector("#pyCode")
    wait_until(page, "!!document.querySelector('iframe[title=\"Python runner\"]') && window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)


def _fake_post(page, payload):
    page.evaluate(
        "(payload) => { const f = document.querySelector('iframe[title=\"Python runner\"]'); if (!f) throw new Error('runner frame missing'); f.contentWindow.postMessage(payload, '*'); }",
        payload,
    )


def _fake_ready(page):
    _fake_post(page, {"__fake": "ready"})
    wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 15000)


def _fake_finish(page, tests=None, stdout="", type="done", message=None):
    payload = {"__fake": "finish", "type": type}
    if tests is not None:
        payload["tests"] = tests
    if stdout:
        payload["stdout"] = stdout
    if message:
        payload["message"] = message
    _fake_post(page, payload)


def _fake_events(page, kind=None):
    events = page.evaluate("window.__fakeEvents || []")
    return [e for e in events if e.get("type") == "__test_" + kind] if kind else events


def _wait_fake_run(page, count=1, timeout=10000):
    wait_until(page, f"window.__fakeEvents.filter(e => e.type === '__test_run').length >= {count}", timeout)
    return _fake_events(page, "run")


def _run_click(page, action, wait_runs=True, timeout=60000):
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, action)
    if wait_runs:
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", timeout)


CTR_TESTS = [
    {"name": "test_ctr_value", "doc": "ctr holds the click-through rate in % (2.72).", "ok": True, "message": ""},
    {"name": "test_printed", "doc": "The program prints the CTR.", "ok": True, "message": ""},
]
PROJECT_TESTS = [{"name": "test_ok", "doc": "Own test passes.", "ok": True, "file": "tests/test_main.py", "message": ""}]


def _open_project(page, name="ws"):
    _open_python_overview(page)
    act(page, "py-projects")
    page.wait_for_selector("#pyNewName")
    page.fill("#pyNewName", name)
    act(page, "py-pjnew")
    page.wait_for_selector("#pyWorkspace")
    page.wait_for_selector("#pyCode")


def _open_spreadsheet(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    act(page, "lab-0")
    page.wait_for_selector('[data-action="l-chapter-business"]')
    act(page, "l-chapter-business")
    act(page, "l-lesson-fin.sheet")
    act(page, "l-tab-practice")
    page.wait_for_selector("#item input[name='D2']")


# ---------------------------------------------------------------------------
# SNT-WS-001 — Python current-attempt assistance uses policy python@2
# ---------------------------------------------------------------------------


@pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
def test_review_snt_ws_001_current_attempt_solution_and_preserved_independent_proof(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _open_real_exercise(page, "py0.ctr")
        solution = page.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].solution)")
        result = page.locator("#pyResult")

        # 1. First success without help: independent, saved as such.
        page.fill("#pyCode", solution)
        _run_click(page, "py-test-py0.ctr")
        assert result.get_attribute("data-result") == "pass"
        assert "Passed on your own" in result.inner_text()
        doc1 = saved_when(page, lambda s: len(s["attempts"]) == 1 and s["attempts"][0]["ok"])
        first_attempt = doc1["attempts"][0]
        revisions_before = doc1["exercises"]["py0.ctr"]["revisions"][:]
        assert doc1["help"] == []

        # 2. Consult the solution, then pass again: the current attempt is
        #    after the solution; the earlier independent proof stays intact.
        act(page, "py-solution-py0.ctr")
        agent = page.inner_text(".pysolution")
        assert "days // 7" in agent or "ctr = clicks / impressions * 100" in agent or "return" in agent
        page.fill("#pyCode", solution)
        _run_click(page, "py-test-py0.ctr")
        assert result.get_attribute("data-result") == "pass"
        seen = result.inner_text()
        assert "Passed after seeing the solution" in seen
        assert "solution was consulted" in seen and "not as independent evidence" in seen
        assert "Passed on your own" not in seen and "Passed with help" not in seen

        doc2 = saved_when(page, lambda s: len(s["attempts"]) == 2 and len(s["help"]) == 1)
        assert doc2["attempts"][0] == first_attempt, "the earlier attempt record is never rewritten"
        assert [a["evaluationRef"] for a in doc2["attempts"]] == ["py0.ctr@1", "py0.ctr@1"]
        assert all(a["ok"] for a in doc2["attempts"])
        assert doc2["exercises"]["py0.ctr"]["revisions"][: len(revisions_before)] == revisions_before, "earlier revisions are kept verbatim"
        assert [(h["exerciseId"], h["type"]) for h in doc2["help"]] == [("py0.ctr", "solution")]

        evidence = page.evaluate(
            """async (data) => {
              const evMod = await import('/python/evidence.mjs');
              const content = await import('/python/content/index.mjs');
              const ev = evMod.pythonEvidence(data, content.exerciseById);
              const pick = (k) => vec(ev[k]);
              function vec(e) { return { status: e.status, first: e.firstSuccess ? { level: e.firstSuccess.level, attemptId: e.firstSuccess.attemptId } : null, generalisations: e.generalisations, independent: e.independent }; }
              return { arith: pick('python.arithmetic-operators.write'), programs: pick('python.python-programs.write') };
            }""",
            doc2,
        )
        for key in ("arith", "programs"):
            item = evidence[key]
            assert item["status"] == "independent", item
            assert item["first"]["level"] == "independent" and item["first"]["attemptId"] == first_attempt["id"], item
            assert item["generalisations"] >= 1, item
        assert page.errors == []
    finally:
        ctx.close()


@pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
def test_review_snt_ws_001_hint_expiry_after_reset_solution_never_expires_and_no_rewrite(review_browser, review_origins, tmp_path):
    ctx, page = _page(review_browser, review_origins, "?atlas=1")
    try:
        _open_python_overview(page)
        info = page.evaluate(
            """async () => {
              const m = await import('/python/content/index.mjs');
              const ids = ['py0.ctr', 'py0.pacing', 'py0.losing'];
              return Object.fromEntries(ids.map((id) => [id, { starter: m.exerciseById[id].starter, solution: m.exerciseById[id].solution }]));
            }"""
        )
        now = datetime.datetime.now(datetime.timezone.utc)

        def iso(days):
            return (now - datetime.timedelta(days=days)).strftime("%Y-%m-%dT%H:%M:%S.000Z")

        def ex_entry(prefix, reset_kind_at=None):
            revs = [{"id": prefix + "start", "at": iso(40), "kind": "start", "code": info["py0.ctr"]["starter"]}]
            revs[0]["code"] = info[{"exp": "py0.ctr", "rec": "py0.pacing", "sol": "py0.losing"}[prefix]]["starter"]
            if reset_kind_at is not None:
                revs.append({"id": prefix + "reset", "at": reset_kind_at, "kind": "reset", "code": revs[0]["code"]})
            return {"revisions": revs, "head": revs[-1]["id"]}

        backup = {
            "format": "skilltrail.python.backup",
            "version": 2,
            "data": {
                "schema": "skilltrail.python",
                "version": 2,
                # Expired hint: reset after the hint, >= 7 days before the new attempt.
                "exercises": {
                    "py0.ctr": ex_entry("exp", iso(9)),
                    # Recent hint: reset after the hint, only 3 days old -> still counts.
                    "py0.pacing": ex_entry("rec", iso(2)),
                    # Old solution: reset 29 days ago -> never expires under python@2.
                    "py0.losing": ex_entry("sol", iso(29)),
                },
                "attempts": [],
                "help": [
                    {"id": "helpexpiredhint", "exerciseId": "py0.ctr", "type": "hint-1", "at": iso(10)},
                    {"id": "helprecenthint", "exerciseId": "py0.pacing", "type": "hint-1", "at": iso(3)},
                    {"id": "helpsolutionold", "exerciseId": "py0.losing", "type": "solution", "at": iso(30)},
                ],
                "projects": {},
            },
        }
        path = tmp_path / "review01-history.json"
        path.write_text(json.dumps(backup), encoding="utf-8")
        page.set_input_files("#pyImport", str(path))
        wait_until(page, "document.getElementById('pyImportResult').textContent.startsWith('Imported:')")
        before = saved_when(
            page,
            lambda s: len(s["help"]) == 3 and all(k in s["exercises"] for k in ("py0.ctr", "py0.pacing", "py0.losing")) and len(s["attempts"]) == 0,
        )
        before_help = [dict(h) for h in before["help"]]
        before_revs = {k: [dict(r) for r in before["exercises"][k]["revisions"]] for k in ("py0.ctr", "py0.pacing", "py0.losing")}

        # Expired hint after a reset: current attempt is independent.
        act(page, "py-open-py0.ctr")
        wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 90000)
        page.fill("#pyCode", info["py0.ctr"]["solution"])
        _run_click(page, "py-test-py0.ctr")
        assert "Passed on your own" in page.inner_text("#pyResult")
        saved_when(page, lambda s: len(s["attempts"]) == 1 and s["attempts"][0]["ok"])

        # Recent hint after reset (< 7 days): still with help.
        act(page, "py-home")
        act(page, "py-open-py0.pacing")
        wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 90000)
        page.fill("#pyCode", info["py0.pacing"]["solution"])
        _run_click(page, "py-test-py0.pacing")
        seen_hint = page.inner_text("#pyResult")
        assert "Passed with help" in seen_hint and "not independent success" in seen_hint
        assert "Passed on your own" not in seen_hint
        saved_when(page, lambda s: len(s["attempts"]) == 2 and s["attempts"][1]["ok"])

        # Old solution after a reset: solution never expires under policy python@2.
        act(page, "py-home")
        act(page, "py-open-py0.losing")
        wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 90000)
        page.fill("#pyCode", info["py0.losing"]["solution"])
        _run_click(page, "py-test-py0.losing")
        seen_sol = page.inner_text("#pyResult")
        assert "Passed after seeing the solution" in seen_sol and "solution was consulted" in seen_sol
        assert "Passed on your own" not in seen_sol and "Passed with help" not in seen_sol

        doc = saved_when(page, lambda s: len(s["attempts"]) == 3 and all(a["ok"] for a in s["attempts"]))
        assert all(doc["help"][i] == before_help[i] for i in range(len(before_help))), "help events are never rewritten"
        for k in ("py0.ctr", "py0.pacing", "py0.losing"):
            assert doc["exercises"][k]["revisions"][: len(before_revs[k])] == before_revs[k], f"earlier revisions of {k} are kept"
        assert [a["evaluationRef"] for a in doc["attempts"]] == ["py0.ctr@1", "py0.pacing@1", "py0.losing@1"]
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-WS-002 — stale results after reset and identity across async boundaries
# ---------------------------------------------------------------------------


def test_review_snt_ws_002_reset_never_keeps_old_result_or_tests(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        page.fill("#pyCode", "ctr = 2.72\n")
        _run_click(page, "py-test-py0.ctr", wait_runs=False)
        _wait_fake_run(page, 1)
        _fake_finish(page, tests=CTR_TESTS)
        wait_until(page, "document.getElementById('pyStatus').dataset.runs !== '0'")
        assert page.get_attribute("#pyResult", "data-result") == "pass"
        assert "Passed on your own" in page.inner_text("#pyResult")
        assert page.locator("#pyTests li.pass").count() == 2
        saved_when(page, lambda s: len(s["attempts"]) == 1)

        act(page, "py-reset-py0.ctr")
        wait_until(page, "!!document.querySelector('[data-action=\"py-resetyes-py0.ctr\"]')")
        act(page, "py-resetyes-py0.ctr")
        wait_until(page, "document.getElementById('pyCode').value.includes('ctr = ...')")
        assert page.locator("#pyResult").is_hidden()
        result = page.evaluate("({ hidden: document.getElementById('pyResult').hidden, result: document.getElementById('pyResult').dataset.result, text: document.getElementById('pyResult').innerText })")
        assert result["hidden"] is True and result["result"] == "none" and "Passed" not in result["text"], result
        tests_text = page.inner_text("#pyTests")
        assert "ctr holds the click-through rate" not in tests_text and "2 / 2 passed" not in tests_text, tests_text
        assert "Starting code restored" in tests_text
        # The reset is stored as a revision and earlier history is kept.
        doc = saved_when(page, lambda s: "py0.ctr" in s["exercises"] and s["exercises"]["py0.ctr"]["revisions"][-1]["kind"] == "reset")
        kinds = [r["kind"] for r in doc["exercises"]["py0.ctr"]["revisions"]]
        assert "test" in kinds and kinds.count("test") >= 1
        starter = page.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].starter)")
        assert doc["exercises"]["py0.ctr"]["revisions"][-1]["code"].strip() == starter.strip()
        assert any("ctr = 2.72" in r["code"] for r in doc["exercises"]["py0.ctr"]["revisions"]), "the pre-reset code stays in the history"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_edit_during_runner_startup_is_discarded(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        # The Runner is still starting; the editor is usable (Ctrl/Command+Enter
        # starts a run during startup).
        page.fill("#pyCode", "print('old startup code')\n")
        page.keyboard.press("Control+Enter")
        wait_until(page, "!document.getElementById('pyStop').hidden", 5000)
        page.fill("#pyCode", "print('new startup code')\n")
        _fake_post(page, {"__fake": "ready"})
        wait_until(
            page,
            "document.getElementById('pyResult')?.dataset.result === 'stale' || window.__fakeEvents.some(e => e.type === '__test_run')",
            15000,
        )
        runs = _fake_events(page, "run")
        assert runs == [], f"the old code must never reach the Runner: {runs}"
        assert page.get_attribute("#pyResult", "data-result") == "stale"
        text = page.inner_text("#pyResult")
        assert "Result discarded" in text and "Run finished" not in text and "Passed" not in text
        assert page.inner_text("#pyConsole") == ""

        # Recovery: the next run uses the current code normally.
        page.fill("#pyCode", "print('fresh after startup')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        page.locator('[data-action="py-run-py0.ctr"]').click()
        runs = _wait_fake_run(page, 1)
        assert len(runs) == 1 and runs[0]["code"] == "print('fresh after startup')\n", runs
        assert runs[0]["tests"] is False and runs[0]["files"] == []
        _fake_finish(page, stdout="fresh startup output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert "fresh startup output" in page.inner_text("#pyConsole")
        assert "Run finished" in page.inner_text("#pyResult")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_edit_during_file_loading_is_discarded(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True, hold_orders=True)
    try:
        _open_fake_exercise(page, "py4.describe")
        _fake_ready(page)
        page.evaluate("window.__holdOrdersFetch = true")
        page.fill("#pyCode", "print('old file code')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-test-py4.describe")
        wait_until(page, "window.__dataFetchStarted === true", 10000)
        page.fill("#pyCode", "print('new file code')\n")
        page.evaluate("window.__releaseOrdersFetch()")
        wait_until(
            page,
            "document.getElementById('pyResult')?.dataset.result === 'stale' || window.__fakeEvents.some(e => e.type === '__test_run')",
            15000,
        )
        assert _fake_events(page, "run") == [], "the old code must never reach the Runner after file preparation"
        assert page.get_attribute("#pyResult", "data-result") == "stale"
        assert "Result discarded" in page.inner_text("#pyResult")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")

        # Recovery: the data file is now cached and a new run works.
        page.fill("#pyCode", "print('fresh file run')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-run-py4.describe")
        runs = _wait_fake_run(page, 1)
        assert len(runs) == 1 and runs[0]["code"] == "print('fresh file run')\n"
        assert "orders.csv" in runs[0]["files"], runs[0]
        _fake_finish(page, stdout="fresh file output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert "fresh file output" in page.inner_text("#pyConsole")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_edit_or_activity_change_during_execution(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        page.fill("#pyCode", "print('edit old')\n")
        act(page, "py-test-py0.ctr")
        runs = _wait_fake_run(page, 1)
        page.fill("#pyCode", "print('edit new')\n")
        _fake_finish(page, tests=CTR_TESTS)
        wait_until(page, "document.getElementById('pyResult')?.dataset.result === 'stale'")
        assert "Result discarded" in page.inner_text("#pyResult")
        assert "Passed on your own" not in page.inner_text("#pyResult")
        assert "ctr holds the click-through rate" not in page.inner_text("#pyTests")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled")

        # New check with the current code works and records only that attempt.
        page.fill("#pyCode", "print('edit fresh')\n")
        act(page, "py-test-py0.ctr")
        runs = _wait_fake_run(page, 2)
        assert runs[-1]["code"] == "print('edit fresh')\n"
        _fake_finish(page, tests=CTR_TESTS)
        wait_until(page, "document.getElementById('pyResult')?.dataset.result === 'pass'")
        doc = saved_when(page, lambda s: len(s["attempts"]) == 1)
        assert doc["attempts"][0]["ok"] is True

        # Activity change while a check is running: the old result must never
        # appear on (or be credited to) the newly opened activity.
        act(page, "py-home")
        act(page, "py-open-py0.ctr")
        wait_until(page, "document.getElementById('pyCode')?.dataset.exercise === 'py0.ctr'")
        page.fill("#pyCode", "print('activity old')\n")
        before_attempts = len(saved_when(page, lambda s: True)["attempts"])
        act(page, "py-test-py0.ctr")
        runs = _wait_fake_run(page, 3)
        act(page, "py-home")
        act(page, "py-open-py0.pacing")
        wait_until(page, "document.getElementById('pyCode')?.dataset.exercise === 'py0.pacing'")
        new_runs_before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        _fake_finish(page, tests=[{"name": "test_example", "doc": "x", "ok": True, "message": ""}])
        wait_until(page, "window.__fakeEvents.filter(e => e.type === '__test_finished').length >= 3")
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 10000)
        assert page.get_attribute("#pyResult", "data-result") == "none"
        assert page.locator("#pyResult").is_hidden()
        assert "ctr holds" not in page.inner_text("#pyTests")
        assert "Passed on your own" not in page.inner_text("#pyTests")
        assert page.evaluate("document.getElementById('pyStatus').dataset.runs") == new_runs_before, "the old activity's end must not count as a run on the new page"
        assert len(saved_when(page, lambda s: True)["attempts"]) == before_attempts, "the old activity's run is not credited after leaving it"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_project_file_switch_and_restored_revision(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_project(page, "ws002")
        wait_until(page, "window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)
        _fake_ready(page)
        # Add a second file so switching files is a real change of editor target.
        page.fill("#pyNewFile", "other.py")
        act(page, "py-pjadd")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'other.py'")
        act(page, "py-pjfile-main.py")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'main.py'")

        # Save a first code revision through a real run.
        page.fill("#pyCode", "print('main v1')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjrun")
        _wait_fake_run(page, 1)
        _fake_finish(page, stdout="v1 output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        doc = saved_when(page, lambda s: any("main v1" in r["content"] for r in s["projects"]["ws002"]["files"]["main.py"]["revisions"]))
        v1 = next(r for r in doc["projects"]["ws002"]["files"]["main.py"]["revisions"] if "main v1" in r["content"])["id"]

        # Start a check of main.py v2, switch to other.py, then finish: the old
        # result must not be displayed on the newly selected file.
        page.fill("#pyCode", "print('main v2')\n")
        act(page, "py-pjtest")
        _wait_fake_run(page, 2)
        act(page, "py-pjfile-other.py")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'other.py'")
        _fake_finish(page, tests=PROJECT_TESTS)
        wait_until(page, "window.__fakeEvents.some(e => e.type === '__test_finished')")
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 10000)
        assert page.locator("#pyResult").is_hidden()
        assert page.get_attribute("#pyResult", "data-result") == "none"
        assert "Not run yet." in page.inner_text("#pyTests")
        assert "Own test passes" not in page.inner_text("#pyTests")

        # Restore an old revision of main.py while a check of the newer text is
        # running: the displayed page must not present the old run's result on
        # the restored code.
        act(page, "py-pjfile-main.py")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'main.py'")
        page.fill("#pyCode", "print('main v3')\n")
        act(page, "py-pjtest")
        runs = _wait_fake_run(page, 3)
        assert "main v3" in runs[-1]["code"]
        page.locator("summary", has_text="History of main.py").click()
        page.locator(f'[data-action="py-pjrev-{v1}"]').click()
        wait_until(page, "document.getElementById('pyCode')?.value.includes('main v1')")
        _fake_finish(page, tests=PROJECT_TESTS)
        wait_until(page, "window.__fakeEvents.filter(e => e.type === '__test_finished').length >= 2")
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 10000)
        # Same activity but restored old revision: the stale band explains that
        # the in-flight result belongs to the previous version and is discarded.
        assert page.get_attribute("#pyResult", "data-result") == "stale"
        assert "Result discarded" in page.inner_text("#pyResult")
        assert "Own tests finished" not in page.inner_text("#pyResult")
        assert "Own test passes" not in page.inner_text("#pyTests")
        assert "No result is shown for the current text" in page.inner_text("#pyTests")

        # Recovery: a new check on the restored file works normally.
        act(page, "py-pjtest")
        runs = _wait_fake_run(page, 4)
        assert "main v1" in runs[-1]["code"]
        _fake_finish(page, tests=PROJECT_TESTS)
        wait_until(page, "document.getElementById('pyResult')?.dataset.result === 'neutral'")
        assert "Own tests finished — 1 / 1 passed" in page.inner_text("#pyResult")
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_edit_during_storage_confirmation_is_stale(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        page.fill("#pyCode", "print('confirm old')\n")
        wait_until(page, "document.getElementById('pySaved')?.textContent === 'Saved on this device'")
        saved_when(page, lambda s: s.get("exercises", {}).get("py0.ctr", {}).get("revisions", [{}])[-1].get("code", "").startswith("print('confirm old')"))

        baseline = len(saved_when(page, lambda s: True)["attempts"])
        page.evaluate(
            """(baseline) => {
              window.__baselineAttempts = baseline;
              window.__heldAttemptTxs = [];
              window.__holdAttemptsOn = true;
              const origPut = IDBObjectStore.prototype.put;
              window.__origPutHold = origPut;
              IDBObjectStore.prototype.put = function(value, key) {
                if (key === 'state' && value && typeof value.text === 'string') {
                  try {
                    const doc = JSON.parse(value.text);
                    if (doc.attempts && doc.attempts.length > window.__baselineAttempts) this.transaction.__holdAttempt = true;
                  } catch {}
                }
                return origPut.apply(this, arguments);
              };
              const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
              window.__origOnCompleteHold = desc;
              Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
                configurable: true,
                get() { return desc.get.call(this); },
                set(fn) {
                  desc.set.call(this, function(ev) {
                    const self = this;
                    if (self.__holdAttempt && window.__holdAttemptsOn) {
                      self.__holdAttempt = false;
                      window.__heldAttemptTxs.push(() => fn.call(self, ev));
                    } else fn.call(self, ev);
                  });
                },
              });
              window.__releaseAttemptHold = () => {
                const cbs = window.__heldAttemptTxs || [];
                window.__heldAttemptTxs = [];
                window.__holdAttemptsOn = false;
                cbs.forEach((cb) => cb());
              };
            }""",
            baseline,
        )

        act(page, "py-test-py0.ctr")
        _wait_fake_run(page, 1)
        _fake_finish(page, tests=CTR_TESTS)
        wait_until(page, "(window.__heldAttemptTxs || []).length >= 1", 15000)
        # The check is complete and its attempt storage confirmation is pending.
        assert page.locator("#pyResult").is_hidden() or page.get_attribute("#pyResult", "data-result") == "none"
        page.fill("#pyCode", "print('confirm new')\n")
        page.evaluate("window.__releaseAttemptHold()")
        wait_until(
            page,
            "document.getElementById('pyResult')?.dataset.result === 'stale' || document.getElementById('pyResult')?.dataset.result === 'pass'",
            15000,
        )
        assert page.get_attribute("#pyResult", "data-result") == "stale"
        assert "Result discarded" in page.inner_text("#pyResult")
        assert "Passed on your own" not in page.inner_text("#pyResult")
        assert "ctr holds the click-through rate" not in page.inner_text("#pyTests")
        assert "Nothing was recorded for the current text" in page.inner_text("#pyResult") or "not" in page.inner_text("#pyResult").lower()
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled")
        # The in-flight attempt belongs to the code that actually ran; the UI
        # still never presents it as validating the edited current text.
        after = saved_when(page, lambda s: len(s["attempts"]) == baseline + 1)
        assert after["attempts"][-1]["ok"] is True
        assert page.input_value("#pyCode") == "print('confirm new')\n"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_002_project_edit_during_startup_is_discarded(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_project(page, "ws002start")
        wait_until(page, "window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)
        page.fill("#pyCode", "print('project old startup')\n")
        page.keyboard.press("Control+Enter")
        wait_until(page, "!document.getElementById('pyStop').hidden", 5000)
        page.fill("#pyCode", "print('project new startup')\n")
        _fake_post(page, {"__fake": "ready"})
        wait_until(
            page,
            "document.getElementById('pyResult')?.dataset.result === 'stale' || window.__fakeEvents.some(e => e.type === '__test_run')",
            15000,
        )
        assert _fake_events(page, "run") == [], "the old project code must not start after an edit during Runner startup"
        assert page.get_attribute("#pyResult", "data-result") == "stale"
        assert "Result discarded" in page.inner_text("#pyResult")

        # Recovery: the next project run uses the current code.
        page.fill("#pyCode", "print('project fresh startup')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjrun")
        runs = _wait_fake_run(page, 1)
        assert runs[-1]["code"] == "print('project fresh startup')\n"
        _fake_finish(page, stdout="project fresh startup output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert "project fresh startup output" in page.inner_text("#pyConsole")
        assert "Run finished" in page.inner_text("#pyResult")
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-WS-003 — Stop during file preparation (and project phases)
# ---------------------------------------------------------------------------


def test_review_snt_ws_003_stop_during_file_preparation_never_runs_or_records(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True, hold_orders=True)
    try:
        _open_fake_exercise(page, "py4.describe")
        _fake_ready(page)
        page.evaluate("window.__holdOrdersFetch = true")
        page.fill("#pyCode", "print('stopped in preparation')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-test-py4.describe")
        wait_until(page, "window.__dataFetchStarted === true", 10000)
        assert page.locator("#pyStop").is_visible()

        # Stop while loadDataFiles() is still pending and no client.run exists.
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 5000)
        assert page.get_attribute("#pyResult", "data-result") == "neutral"
        assert "Stopped by you — not evaluated" in page.inner_text("#pyResult")
        assert page.evaluate("document.getElementById('pyStatus').dataset.runs") != before
        assert page.locator("#pyStop").is_hidden() and page.locator("#pyRun").is_visible()
        assert _fake_events(page, "run") == []

        # Start a fresh run while the old fetch is still held: both promises
        # resolve together later; only the fresh run may execute.
        page.fill("#pyCode", "print('fresh during held fetch')\n")
        before2 = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-run-py4.describe")
        wait_until(page, "!document.getElementById('pyStop').hidden", 5000)
        page.evaluate("window.__releaseOrdersFetch()")
        runs = _wait_fake_run(page, 1, timeout=15000)
        assert len(runs) == 1, f"only one run request is allowed: {runs}"
        assert runs[0]["code"] == "print('fresh during held fetch')\n", runs
        assert runs[0]["tests"] is False
        _fake_finish(page, stdout="fresh held output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before2}'", 15000)
        assert "fresh held output" in page.inner_text("#pyConsole")
        assert "Run finished" in page.inner_text("#pyResult")
        assert "stopped in preparation" not in page.inner_text("#pyConsole")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0, "a cancelled check never records an attempt"
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_003_stop_during_exercise_check_execution_never_records_and_recovers(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        page.fill("#pyCode", "print('stopped during check')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-test-py0.ctr")
        _wait_fake_run(page, 1)
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').dataset.runs !== '" + before + "'", 15000)
        assert page.inner_text("#pyStatus").startswith("Stopped")
        stopped_result = page.inner_text("#pyResult")
        assert page.get_attribute("#pyResult", "data-result") == "neutral"
        assert "Not evaluated — checks did not run" in stopped_result and "nothing was recorded" in stopped_result.lower(), stopped_result
        assert "Passed on your own" not in stopped_result
        assert "The tests did not run: the program was stopped" in page.inner_text("#pyTests")
        assert len(saved_when(page, lambda s: True)["attempts"]) == 0, "a check stopped by the learner never records an attempt"
        assert len(_fake_events(page, "stop")) >= 1

        # Recovery: the next check works and records only its own attempt.
        page.fill("#pyCode", "ctr = 2.72\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-test-py0.ctr")
        runs = _wait_fake_run(page, 2)
        assert runs[-1]["code"] == "ctr = 2.72\n" and runs[-1]["tests"] is True
        _fake_finish(page, tests=CTR_TESTS)
        wait_until(page, "document.getElementById('pyStatus').dataset.runs !== '" + before + "'", 15000)
        assert page.get_attribute("#pyResult", "data-result") == "pass"
        assert "Passed on your own" in page.inner_text("#pyResult")
        doc = saved_when(page, lambda s: len(s["attempts"]) == 1)
        assert doc["attempts"][0]["ok"] is True
        assert page.errors == []
    finally:
        ctx.close()


def test_review_snt_ws_003_stop_during_project_initialization_and_execution(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_project(page, "ws003")
        wait_until(page, "window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)
        # Initialization: Runner not ready yet, Ctrl+Enter starts a project run;
        # Stop cancels it and once the Runner is ready nothing is executed.
        page.fill("#pyCode", "print('project stopped in init')\n")
        page.keyboard.press("Control+Enter")
        wait_until(page, "!document.getElementById('pyStop').hidden", 5000)
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 5000)
        assert "Stopped by you — not evaluated" in page.inner_text("#pyResult")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        _fake_post(page, {"__fake": "ready"})
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 15000)
        assert _fake_events(page, "run") == [], "a project run stopped during initialization must never start"

        # Recovery after initialization stop.
        page.fill("#pyCode", "print('project fresh')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjrun")
        runs = _wait_fake_run(page, 1)
        assert runs[-1]["code"] == "print('project fresh')\n" and runs[-1]["project"]["entry"] == "main.py"
        _fake_finish(page, stdout="project fresh output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert "project fresh output" in page.inner_text("#pyConsole")
        assert "Run finished" in page.inner_text("#pyResult")

        # Execution: stop while the project tests are running; the Runner stop
        # answers and the next run works normally without a late result.
        page.fill("#pyCode", "print('project running')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjtest")
        _wait_fake_run(page, 2)
        assert any(e.get("type") == "__test_run" for e in _fake_events(page, "run"))
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 10000)
        assert "Stopped by you — not evaluated" in page.inner_text("#pyResult")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert len(_fake_events(page, "stop")) >= 1
        assert _fake_events(page, "run") and len(_fake_events(page, "run")) == 2

        page.fill("#pyCode", "print('project after stop')\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-pjrun")
        runs = _wait_fake_run(page, 3)
        assert runs[-1]["code"] == "print('project after stop')\n"
        assert "project running" not in runs[-1]["code"]
        _fake_finish(page, stdout="project after stop output\n")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'")
        assert "project after stop output" in page.inner_text("#pyConsole")
        assert "Run finished" in page.inner_text("#pyResult")
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-WS-004 — Finance reference insertion uses the real caret/selection
# ---------------------------------------------------------------------------


def test_review_snt_ws_004_finance_reference_inserts_at_real_caret_and_selection(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins)
    try:
        _open_spreadsheet(page)
        cell = lambda k: f'#item input[name="{k}"]'
        caret = lambda k: page.evaluate(
            "(k) => { const el = document.querySelector('#item input[name=\"' + k + '\"]'); return { value: el.value, start: el.selectionStart, end: el.selectionEnd }; }",
            k,
        )

        # Keyboard caret move between = and + (no text change), then mouse click on B2.
        page.fill(cell("D2"), "=+")
        page.focus(cell("D2"))
        page.keyboard.press("ArrowLeft")
        assert caret("D2") == {"value": "=+", "start": 1, "end": 1}
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value(cell("D2")) == "=B2+"
        assert caret("D2")["start"] == 3 and caret("D2")["end"] == 3

        # Real mouse click inside the input moves the caret; the next reference
        # is inserted at the clicked position, not at the previous one.
        page.fill(cell("D2"), "=+")
        box = page.locator(cell("D2")).bounding_box()
        clicked = None
        for x in (6, 8, 10, 12, 14, 16):
            page.locator(cell("D2")).click(position={"x": x, "y": box["height"] / 2})
            pos = caret("D2")
            if pos["start"] == 1 and pos["end"] == 1:
                clicked = pos
                break
        assert clicked is not None, "could not place the caret between = and + with the mouse"
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value(cell("D2")) == "=B2+"

        # Selection to replace: select "XY" (keeping the =) with Shift+End, then
        # clicking a reference replaces exactly the selected range.
        page.fill(cell("D2"), "=XY")
        page.focus(cell("D2"))
        page.keyboard.press("Home")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("Shift+End")
        assert caret("D2")["start"] == 1 and caret("D2")["end"] == 3
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value(cell("D2")) == "=B2"
        assert caret("D2")["start"] == 3

        # Repeated insertion advances with the caret.
        page.fill(cell("D2"), "=")
        page.focus(cell("D2"))
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value(cell("D2")) == "=B2"
        page.locator('[data-action="l-ref-C2"]').click()
        assert page.input_value(cell("D2")) == "=B2C2"
        assert caret("D2")["start"] == 5

        # Changing cell keeps each cell's own caret/selection context.
        page.fill(cell("D3"), "=")
        page.focus(cell("D3"))
        page.locator('[data-action="l-ref-B3"]').click()
        assert page.input_value(cell("D3")) == "=B3"
        assert page.input_value(cell("D2")) == "=B2C2"
        assert caret("D3")["start"] == 3

        # Keyboard activation of the reference button: focus moves to the
        # button first, then Enter inserts at the last real caret in D2.
        page.fill(cell("D2"), "=+")
        page.focus(cell("D2"))
        page.keyboard.press("ArrowLeft")
        page.locator('[data-action="l-ref-B2"]').focus()
        page.keyboard.press("Enter")
        assert page.input_value(cell("D2")) == "=B2+"
        assert page.input_value(cell("D3")) == "=B3"
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-WS-005 — Python save indicator text is immediately coherent
# ---------------------------------------------------------------------------


def test_review_snt_ws_005_python_save_indicator_immediate_delayed_and_failed(review_browser, review_origins):
    ctx, page = _page(review_browser, review_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)

        # Normal edit: visible "Saving…" immediately, never "Saved" before confirmation.
        page.fill("#pyCode", "# save immediate one\n")
        assert page.get_attribute("#pySaved", "data-state") == "saving"
        assert page.inner_text("#pySaved") == "Saving…"
        wait_until(page, "document.getElementById('pySaved').dataset.state === 'saved' && document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
        saved_when(page, lambda s: "save immediate one" in saved_head_code(s, "py0.ctr"))

        # Deliberately delayed IndexedDB confirmation: text stays "Saving…" until released.
        page.evaluate(
            """() => {
              const desc = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete');
              window.__origOnCompleteDelayed = desc;
              window.__heldCompletes = [];
              window.__holdCompletes = true;
              Object.defineProperty(IDBTransaction.prototype, 'oncomplete', {
                configurable: true,
                get() { return desc.get.call(this); },
                set(fn) {
                  desc.set.call(this, function(ev) {
                    const self = this;
                    if (window.__holdCompletes) window.__heldCompletes.push(() => fn.call(self, ev));
                    else fn.call(self, ev);
                  });
                },
              });
              window.__releaseHeldCompletes = () => {
                window.__holdCompletes = false;
                const cbs = window.__heldCompletes || [];
                window.__heldCompletes = [];
                cbs.forEach((cb) => cb());
              };
            }"""
        )
        page.fill("#pyCode", "# save delayed two\n")
        assert page.get_attribute("#pySaved", "data-state") == "saving"
        assert page.inner_text("#pySaved") == "Saving…"
        wait_until(page, "(window.__heldCompletes || []).length >= 1", 10000)
        assert page.inner_text("#pySaved") == "Saving…" and page.get_attribute("#pySaved", "data-state") == "saving"
        assert "Saved on this device" not in page.inner_text("#pySaved")
        page.evaluate("window.__releaseHeldCompletes()")
        wait_until(page, "document.getElementById('pySaved').dataset.state === 'saved' && document.getElementById('pySaved').textContent === 'Saved on this device'", 10000)
        saved_when(page, lambda s: "save delayed two" in saved_head_code(s, "py0.ctr"))
        page.evaluate(
            """() => {
              if (window.__origOnCompleteDelayed) Object.defineProperty(IDBTransaction.prototype, 'oncomplete', window.__origOnCompleteDelayed);
            }"""
        )

        # Failed write: immediate Saving…, then Not saved with the real error; never Saved.
        page.evaluate(
            """() => {
              const orig = IDBObjectStore.prototype.put;
              window.__origPutFailed = orig;
              window.__failStatePut = true;
              IDBObjectStore.prototype.put = function(value, key) {
                if (window.__failStatePut && key === 'state') throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
                return orig.apply(this, arguments);
              };
            }"""
        )
        page.fill("#pyCode", "# save failure three\n")
        assert page.get_attribute("#pySaved", "data-state") == "saving"
        assert page.inner_text("#pySaved") == "Saving…"
        wait_until(page, "document.getElementById('pySaved').dataset.state === 'notsaved'", 10000)
        failed = page.inner_text("#pySaved")
        assert failed.startswith("Not saved"), failed
        assert "Saved on this device" not in failed
        assert "no room left" in failed
        assert page.input_value("#pyCode") == "# save failure three\n", "the draft stays in the editor"

        # Once the failure is known, the next modification immediately shows
        # Not saved again (never Saved nor a misleading Saving state).
        page.fill("#pyCode", "# save failure four\n")
        assert page.get_attribute("#pySaved", "data-state") in ("notsaved", "saving")
        assert page.inner_text("#pySaved").startswith("Not saved"), page.inner_text("#pySaved")
        assert "Saved on this device" not in page.inner_text("#pySaved")
        page.evaluate("() => { window.__failStatePut = false; IDBObjectStore.prototype.put = window.__origPutFailed; }")
        assert page.errors == []
    finally:
        ctx.close()


def saved_head_code(doc, ex):
    revisions = doc.get("exercises", {}).get(ex, {}).get("revisions", [])
    if not revisions:
        return ""
    head = doc["exercises"][ex]["head"]
    rev = next((r for r in revisions if r["id"] == head), None)
    return rev["code"] if rev else ""
