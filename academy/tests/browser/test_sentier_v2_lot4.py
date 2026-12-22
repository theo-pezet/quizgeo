"""SENTIER V2 INTEGRATION 04 — SNT-WS-006 and Lot 4 permanent tests.

Preamble SNT-WS-006: Python output/status isolation across workspace changes.
Lot 4: global search, last export dates, global save indicator, Backup UI,
Settings.
"""
import importlib.util
import json
import os
import pathlib
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def lot4_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def lot4_browser(request, pw):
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
    browser.lot4_kind = request.param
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
      if (m.__fake === "emit" && running) {
        if (m.stdout) send({ type: "stdout", id: running.id, text: m.stdout });
        if (m.stderr) send({ type: "stderr", id: running.id, text: m.stderr });
        if (m.status) send({ type: "packages", id: running.id, names: [m.status], ms: 1 });
        log("emit", { id: running.id });
      }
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


def _page(browser, origins, query="", fake_runner=False, width=1440, height=900):
    ctx = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True)
    ctx.add_init_script(INIT_EVENTS)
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


def _open_fake_exercise(page, ex="py0.ctr"):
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


def _fake_runs(page):
    return [e for e in page.evaluate("window.__fakeEvents || []") if e.get("type") == "__test_run"]


def _wait_fake_run(page, count=1, timeout=10000):
    wait_until(page, f"window.__fakeEvents.filter(e => e.type === '__test_run').length >= {count}", timeout)
    return _fake_runs(page)


def _fake_finish(page, tests=None, stdout="", type="done", message=None):
    payload = {"__fake": "finish", "type": type}
    if tests is not None:
        payload["tests"] = tests
    if stdout:
        payload["stdout"] = stdout
    if message:
        payload["message"] = message
    _fake_post(page, payload)


def _open_project(page, name="proj"):
    _open_python_overview(page)
    act(page, "py-projects")
    page.wait_for_selector("#pyNewName")
    page.fill("#pyNewName", name)
    act(page, "py-pjnew")
    page.wait_for_selector("#pyWorkspace")
    page.wait_for_selector("#pyCode")
    wait_until(page, "window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)


# ---------------------------------------------------------------------------
# SNT-WS-006 — Python output/status isolation across workspace changes
# ---------------------------------------------------------------------------


def test_snt_ws_006_python_output_and_status_never_contaminate_other_workspaces(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        # Capture requestAnimationFrame callbacks so a queued output batch is
        # still in flight when the activity changes (controlled timing).
        page.evaluate(
            """() => {
              window.__rafQueue = [];
              window.__realRaf = window.requestAnimationFrame;
              window.requestAnimationFrame = (cb) => { window.__rafQueue.push(cb); return window.__rafQueue.length; };
            }"""
        )
        page.fill("#pyCode", "print('old exercise')\n")
        act(page, "py-run-py0.ctr")
        _wait_fake_run(page, 1)
        assert page.inner_text("#pyConsole") == ""

        # Queue output in the old exercise (rAF captured, not flushed yet).
        _fake_post(page, {"__fake": "emit", "stdout": "queued old stdout\n", "stderr": "queued old stderr\n"})
        wait_until(page, "(window.__rafQueue || []).length >= 1", 5000)
        assert page.inner_text("#pyConsole") == ""

        # Switch to another exercise while the old run is still active.
        act(page, "py-home")
        act(page, "py-open-py0.pacing")
        wait_until(page, "document.getElementById('pyCode')?.dataset.exercise === 'py0.pacing'")
        new_status_before = page.inner_text("#pyStatus")
        # Flush the old queued rAF callbacks on the new page.
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == "", "queued output from the previous exercise must not reach the new console"
        assert page.inner_text("#pyStatus") == new_status_before

        # Live output and a Runner status from the old program after the switch.
        _fake_post(page, {"__fake": "emit", "stdout": "late old stdout\n", "stderr": "late old stderr\n", "status": "pandas"})
        wait_until(page, "window.__fakeEvents.filter(e => e.type === '__test_emit').length >= 2", 5000)
        page.wait_for_timeout(50)
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == "", "late stdout/stderr from the previous exercise must not reach the new console"
        assert "Loaded pandas" not in page.inner_text("#pyStatus")
        assert page.inner_text("#pyStatus") == new_status_before

        # Finish the old run: still nothing on the new activity.
        _fake_finish(page, stdout="finished old stdout\n")
        wait_until(page, "window.__fakeEvents.some(e => e.type === '__test_finished')")
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 10000)
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == ""
        assert page.get_attribute("#pyResult", "data-result") == "none"
        assert page.locator("#pyResult").is_hidden()
        assert "old exercise" not in page.inner_text("#main")

        # Project + file switch: same isolation for project output/status.
        act(page, "py-home")
        act(page, "py-projects")
        page.wait_for_selector("#pyNewName")
        page.fill("#pyNewName", "ws006")
        act(page, "py-pjnew")
        page.wait_for_selector("#pyWorkspace")
        page.wait_for_selector("#pyCode")
        wait_until(page, "window.__fakeEvents?.some(e => e.type === '__test_hello')", 15000)
        _fake_ready(page)
        page.fill("#pyNewFile", "other.py")
        act(page, "py-pjadd")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'other.py'")
        act(page, "py-pjfile-main.py")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'main.py'")
        page.fill("#pyCode", "print('old project file')\n")
        act(page, "py-pjrun")
        runs = _wait_fake_run(page, 2)
        assert runs[-1]["project"]["entry"] == "main.py"
        _fake_post(page, {"__fake": "emit", "stdout": "queued project stdout\n", "stderr": "queued project stderr\n"})
        wait_until(page, "(window.__rafQueue || []).length >= 1", 5000)
        act(page, "py-pjfile-other.py")
        wait_until(page, "document.getElementById('pyCode')?.dataset.path === 'other.py'")
        project_status_before = page.inner_text("#pyStatus")
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == "", "queued project output must not reach another file"
        _fake_post(page, {"__fake": "emit", "stdout": "late project stdout\n", "status": "scipy"})
        wait_until(page, "window.__fakeEvents.filter(e => e.type === '__test_emit').length >= 4", 5000)
        page.wait_for_timeout(50)
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == ""
        assert page.inner_text("#pyStatus") == project_status_before
        assert "Loaded scipy" not in page.inner_text("#pyStatus")
        _fake_finish(page, stdout="project finished old\n")
        wait_until(page, "window.__fakeEvents.filter(e => e.type === '__test_finished').length >= 2")
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 10000)
        page.evaluate("() => { const q = window.__rafQueue.splice(0); q.forEach((cb) => cb(performance.now())); }")
        assert page.inner_text("#pyConsole") == ""
        assert page.locator("#pyResult").is_hidden()
        assert "Not run yet." in page.inner_text("#pyTests")
        assert page.errors == []
    finally:
        ctx.close()
