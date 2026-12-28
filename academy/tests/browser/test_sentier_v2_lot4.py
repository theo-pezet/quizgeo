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


LAST_EXPORT_KEY = "skilltrail.academy.device.lastExport"
LAST_EXPORT_SCHEMA = "skilltrail.academy.device-export-dates"
THEME_KEY = "skilltrail.academy.prefs.theme"


def _meta(downloads, confirmed=None, quality=None):
    payload = {"schema": LAST_EXPORT_SCHEMA, "version": 1, "downloads": downloads}
    if confirmed is not None:
        payload["confirmed"] = confirmed
    if quality is not None:
        payload["quality"] = quality
    return json.dumps(payload)


def _parse_iso(value):
    import datetime
    return datetime.datetime.fromisoformat(value.replace("Z", "+00:00"))


def _open_search(page):
    page.locator("#globalSearchBtn").click()
    page.wait_for_selector("#globalSearch:not([hidden])")
    wait_until(page, "document.activeElement && document.activeElement.id === 'globalSearchInput'")
    wait_until(page, "document.getElementById('globalSearchStatus')?.textContent && !document.getElementById('globalSearchStatus').textContent.includes('Preparing')")


def _search_titles(page, query):
    page.fill("#globalSearchInput", query)
    wait_until(
        page,
        "(() => { const s = document.getElementById('globalSearchStatus')?.textContent || ''; return s.includes('result') || s.includes('No results'); })()",
    )
    return page.locator("#globalSearchResults .search-result strong").all_inner_texts()


def _search_status(page):
    return page.inner_text("#globalSearchStatus")


def _activate_first_result(page, query):
    page.fill("#globalSearchInput", query)
    wait_until(page, "document.querySelectorAll('#globalSearchResults .search-result').length > 0")
    page.keyboard.press("ArrowDown")
    wait_until(page, "document.getElementById('globalSearchInput')?.getAttribute('aria-activedescendant') === 'search-result-0'")
    page.keyboard.press("Enter")


def _save_metadata(page):
    return page.evaluate(
        """(key) => {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        }""",
        LAST_EXPORT_KEY,
    )


def _make_returning(page):
    page.locator('[data-action="session-1"]').click()
    page.locator('[data-action="start"]:visible').first.click()
    page.wait_for_selector("#answers")
    act(page, "home")
    page.wait_for_selector('#today[data-today-state="returning"]')
    wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'")


def _export_and_capture(page, action):
    with page.expect_download() as download_info:
        page.locator(f'[data-action="{action}"]:visible').first.click()
    download = download_info.value
    path = download.path()
    return pathlib.Path(path).read_text(encoding="utf-8") if path else ""


def _open_backup(page):
    act(page, "backup")
    page.wait_for_selector("#exportPanel")


def _reload_with_metadata(context, origins, metadata, query="?atlas=1"):
    page = context.new_page()
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.set_default_timeout(25000)
    page.goto(origins["academy"] + "/" + query)
    page.evaluate(
        """([key, value]) => { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); }""",
        [LAST_EXPORT_KEY, metadata],
    )
    page.reload()
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(100)
    return page


def _iso_days_ago(days):
    import datetime
    return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)).isoformat(timespec="milliseconds").replace("+00:00", "Z")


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


# ---------------------------------------------------------------------------
# Lot 4 — Lot A: global local search
# ---------------------------------------------------------------------------


def test_lot4_search_normalizes_ranks_keyboard_and_opens_precise_destinations(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "", fake_runner=True)
    try:
        # Empty query state is useful, local-only and explains what is never searched.
        _open_search(page)
        empty = page.inner_text("#globalSearchResults")
        assert "Search published lessons" in empty
        assert "never indexed or searched" in empty
        assert page.locator("#globalSearchResults .search-result").count() == 0
        assert "Type to search" in _search_status(page)
        # Example button fills the real input and runs the real query.
        page.locator('#globalSearchResults [data-action="search-example"][data-query="CAC"]').click()
        assert page.input_value("#globalSearchInput") == "CAC"
        wait_until(page, "document.querySelectorAll('#globalSearchResults .search-result').length > 0")
        assert any("CAC" in t for t in page.locator("#globalSearchResults .search-result strong").all_inner_texts())

        # Escape closes and restores focus to the trigger.
        page.keyboard.press("Escape")
        wait_until(page, "document.getElementById('globalSearch').hidden")
        assert page.evaluate("document.activeElement?.id") == "globalSearchBtn"

        # Ctrl+K opens from normal page content too.
        page.keyboard.press("Control+k")
        page.wait_for_selector("#globalSearch:not([hidden])")
        wait_until(page, "document.activeElement?.id === 'globalSearchInput'")

        # Case, accents, spaces and hyphens normalise: break even / break-even / breakeven match.
        for query in ("break even", "break-even", "breakeven"):
            titles = _search_titles(page, query)
            assert titles, query
            assert "break" in titles[0].lower()
            assert any("Break-even point" in t for t in titles), (query, titles[:8])
        accent_titles = _search_titles(page, "ÉVIDENCE")
        assert accent_titles and "Evidence" in accent_titles
        assert "Évidence" not in " ".join(accent_titles)
        status = _search_status(page)
        assert "result" in status and "ÉVIDENCE" in status

        # A clear no-result state, no invented matches and no hidden solution text.
        no = _search_titles(page, "zzzz-not-published-404")
        assert no == []
        assert "No results" in _search_status(page)
        assert "No matching content" in page.inner_text("#globalSearchResults")
        assert "solution" not in page.inner_text("#globalSearchResults").lower()

        # Formula destination: query, keyboard selection, Library opens that exact formula.
        page.fill("#globalSearchInput", "Paid-media CAC")
        wait_until(page, "document.querySelector('#globalSearchResults .search-result strong')?.textContent === 'Paid-media CAC'")
        page.keyboard.press("ArrowDown")
        wait_until(page, "document.getElementById('globalSearchInput').getAttribute('aria-activedescendant') === 'search-result-0'")
        page.keyboard.press("Enter")
        wait_until(page, "document.getElementById('globalSearch').hidden")
        page.wait_for_selector("#formulaList details[open]")
        assert page.input_value("#search") == "Paid-media CAC"
        assert "Paid-media CAC" in page.inner_text("#formulaList details[open] summary")

        # Glossary destination: the word row is highlighted and focused.
        page.keyboard.press("Control+k")
        page.wait_for_selector("#globalSearch:not([hidden])")
        _search_titles(page, "Evidence")
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        page.wait_for_selector('#libpanel tr[data-academy-word="Evidence"].search-hit')
        assert page.evaluate("document.activeElement?.dataset?.academyWord") == "Evidence"

        # Main page destination.
        page.click("#globalSearchBtn")
        page.wait_for_selector("#globalSearch:not([hidden])")
        _search_titles(page, "Settings")
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        page.wait_for_selector("#settings")

        # Finance lesson destination.
        page.click("#globalSearchBtn")
        page.wait_for_selector("#globalSearch:not([hidden])")
        _search_titles(page, "Fractions and ratios")
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        wait_until(page, "document.querySelector('#main h1')?.textContent.includes('Fractions and ratios')")

        # Python exercise destination (uses the real Python workspace route).
        page.click("#globalSearchBtn")
        page.wait_for_selector("#globalSearch:not([hidden])")
        titles = _search_titles(page, "Click-through rate")
        assert "Click-through rate" in titles
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        page.wait_for_selector("#pyWorkspace")
        wait_until(page, "document.getElementById('pyTitle')?.textContent.includes('Click-through rate')")
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_search_atlas_gate_and_js_runner_availability(lot4_browser, lot4_origins):
    js_title = "Variables, constants and types"
    html_title = "Structure of an HTML document"

    # Normal mode: ATLAS content is not indexed at all.
    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        _open_search(page)
        assert _search_titles(page, html_title) == []
        assert _search_titles(page, js_title) == []
        assert "No results" in _search_status(page)
        assert page.errors == []
    finally:
        ctx.close()

    # ATLAS local opt-in, JavaScript not requested: HTML/CSS indexed, JS not.
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1")
    try:
        _open_search(page)
        titles = _search_titles(page, html_title)
        assert titles and titles[0] == html_title
        assert page.locator("#globalSearchResults .search-result .tag").first.inner_text() == "ATLAS activity"
        assert _search_titles(page, js_title) == []
        # The ATLAS destination really opens the workspace.
        page.fill("#globalSearchInput", html_title)
        wait_until(page, "document.querySelector('#globalSearchResults .search-result strong')?.textContent === 'Structure of an HTML document'")
        page.locator("#globalSearchResults .search-result").first.click()
        page.wait_for_selector("#atlasHtml")
        assert page.errors == []
    finally:
        ctx.close()

    # ATLAS + JS requested with a valid Runner origin: JS is indexed and opens.
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1&atlas-js=1")
    try:
        _open_search(page)
        titles = _search_titles(page, js_title)
        assert titles and titles[0] == js_title
        assert "Experimental JavaScript" in page.locator("#globalSearchResults .search-result .tag").first.inner_text()
        page.fill("#globalSearchInput", js_title)
        wait_until(page, "document.querySelector('#globalSearchResults .search-result strong')?.textContent === 'Variables, constants and types'")
        page.locator("#globalSearchResults .search-result").first.click()
        page.wait_for_selector("#atlasJsCode")
        assert "JavaScript" in page.inner_text("#main")
        assert page.errors == []
    finally:
        ctx.close()

    # ATLAS + JS requested but Runner configuration invalid: JS content is not indexed.
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        page = ctx.new_page()
        page.set_default_timeout(25000)
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.route(
            "**/atlas/js-runner-origin.json",
            lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps({"runnerOrigin": lot4_origins["academy"]})),
        )
        page.goto(lot4_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        _open_search(page)
        assert _search_titles(page, js_title) == []
        assert _search_titles(page, html_title)[0] == html_title
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_search_never_indexes_private_work_or_hidden_solutions(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "", fake_runner=True)
    try:
        sentinel = "PRIVATE_SENTINEL_L4_98765"
        _open_python_overview(page)
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        page.fill("#pyCode", f"# {sentinel}\nprint('{sentinel}')\n")
        page.locator('[data-action="home"]:visible').first.click()
        page.wait_for_selector("#today")

        # Save a private Finance recommendation with the same sentinel.
        page.locator('[data-action="session-2"]').click()
        page.locator('[data-action="start"]:visible').first.click()
        page.wait_for_selector("#decision")
        page.fill("#decision", sentinel)
        act(page, "note")
        wait_until(page, "document.getElementById('saved')?.textContent.includes('Saved')")

        _open_search(page)
        assert _search_titles(page, sentinel) == []
        assert "No results" in _search_status(page)
        # Published solution/source fields are not rendered in results.
        _search_titles(page, "python")
        results_text = page.inner_text("#globalSearchResults")
        assert "solution" not in results_text.lower()
        assert "starter" not in results_text.lower()
        assert "assert " not in results_text
        assert "PRIVATE_SENTINEL" not in results_text
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# Lot 4 — Lot B: last backup export dates and reminder
# ---------------------------------------------------------------------------


def test_lot4_export_metadata_records_after_initiation_and_stays_out_of_backups(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "", fake_runner=True)
    try:
        _open_backup(page)
        assert _save_metadata(page) is None
        panel = page.inner_text("#lastBackupPanel")
        assert "Last backup download initiated" in panel
        assert "not proof that a file was written to disk" in panel
        assert "not recorded on this device" in panel
        assert "No complete global backup download is recorded on this device yet." in page.inner_text("#lastBackupSummary")

        # Global version 1 compatibility export in normal mode (ATLAS unavailable).
        text = _export_and_capture(page, "global-export")
        data = json.loads(text)
        assert data["version"] == 1
        assert "skilltrail.academy.device" not in text and "lastExport" not in text
        wait_until(page, "document.getElementById('backupStatus')?.textContent.includes('download started')")
        meta1 = _save_metadata(page)
        assert meta1["schema"] == LAST_EXPORT_SCHEMA and meta1["version"] == 1
        assert set(meta1["downloads"]) == {"globalV1"}
        assert abs((_parse_iso(meta1["downloads"]["globalV1"]) - _parse_iso(_iso_days_ago(0))).total_seconds()) < 120

        # Metadata persists across reload and Backup page shows the real date.
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        row = page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "initiated 0 days ago" in row and "UTC" in row
        assert "Last complete global backup download initiated" in page.inner_text("#lastBackupSummary")
        assert "global version 1 compatibility" in page.inner_text("#lastBackupSummary")

        # Finance native advanced export updates only its own scope.
        text_fin = _export_and_capture(page, "global-export-finance")
        assert "skilltrail.academy.device" not in text_fin and "lastExport" not in text_fin
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.financeNative")
        meta2 = _save_metadata(page)
        assert set(meta2["downloads"]) == {"globalV1", "financeNative"}
        assert meta2["downloads"]["globalV1"] == meta1["downloads"]["globalV1"]

        # Python native export from the Python workspace records its own scope.
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-open-py0.ctr"]')
        page.locator('[data-action="py-backup"]').click()
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.pythonNative")
        meta3 = _save_metadata(page)
        assert set(meta3["downloads"]) == {"globalV1", "financeNative", "pythonNative"}
        assert meta3["downloads"]["financeNative"] == meta2["downloads"]["financeNative"]

        _open_backup(page)
        # Failure before the browser download is initiated must not record a date.
        before_fail = _save_metadata(page)
        page.evaluate("() => { window.__origCOU = URL.createObjectURL; URL.createObjectURL = () => { throw new Error('blocked before initiation'); }; }")
        page.locator('[data-action="global-export-finance"]:visible').click()
        wait_until(page, "document.getElementById('backupStatus')?.textContent.includes('Finance export failed')")
        assert "No Finance backup was produced" in page.inner_text("#backupStatus")
        assert page.get_attribute("#backupStatus", "role") == "alert"
        assert _save_metadata(page) == before_fail
        page.evaluate("() => { URL.createObjectURL = window.__origCOU; }")

        # A successful download whose metadata cannot be written must say so, never claim saved.
        page.evaluate(
            """(key) => {
              window.__origSetItem = Storage.prototype.setItem;
              Storage.prototype.setItem = function(k, v) {
                if (k === key) throw new DOMException('quota', 'QuotaExceededError');
                return window.__origSetItem.call(this, k, v);
              };
            }""",
            LAST_EXPORT_KEY,
        )
        try:
            text2 = _export_and_capture(page, "global-export")
            assert json.loads(text2)["version"] == 1
            wait_until(page, "document.getElementById('backupStatus')?.textContent.includes('could not be saved on this device')")
            assert "download started" in page.inner_text("#backupStatus")
            assert _save_metadata(page) == before_fail
            assert "could not be saved" in page.inner_text("#exportMetaWriteError")
        finally:
            page.evaluate("() => { Storage.prototype.setItem = window.__origSetItem; }")
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_export_metadata_scope_reminder_invalid_future_unreadable(lot4_browser, lot4_origins):
    # 1) ATLAS active: an old global v1 download is explicitly NOT a complete backup here,
    #    and a fresh global v2 download replaces it as the complete record.
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1")
    try:
        _open_backup(page)
        old_v1 = _iso_days_ago(8)
        page.evaluate(
            "([k, v]) => localStorage.setItem(k, v)",
            [LAST_EXPORT_KEY, _meta({"globalV1": old_v1}, confirmed={"globalV1": old_v1}, quality={"globalV1": {"complete": True, "caveats": []}})],
        )
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        summary = page.inner_text("#lastBackupSummary")
        assert "version 1 compatibility" in summary and "No complete backup including ATLAS" in summary
        assert "Last complete global backup download initiated" not in summary
        reminder = page.inner_text("#backupAgeReminder")
        assert "8 days ago" in reminder and "excludes ATLAS" in reminder
        assert page.locator('#lastBackupScopes [data-export-scope="globalV2"]').count() == 1

        text_v2 = _export_and_capture(page, "global-export")
        v2 = json.loads(text_v2)
        assert v2["version"] == 2 and "atlas" in v2["sections"]
        assert "skilltrail.academy.device" not in text_v2 and "lastExport" not in text_v2
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV2")
        meta = _save_metadata(page)
        assert meta["downloads"]["globalV1"] == old_v1
        assert "globalV2" in meta["downloads"]
        wait_until(page, "document.getElementById('lastBackupSummary')?.textContent.includes('Last complete global backup download initiated')")
        assert "global version 2" in page.inner_text("#lastBackupSummary")
        assert page.locator("#backupAgeReminder").count() == 0

        # Explicit v1 in ATLAS mode records v1 but never becomes "complete" or hides v2.
        text_v1 = _export_and_capture(page, "global-export-v1")
        assert json.loads(text_v1)["version"] == 1
        wait_until(page, f"JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV1 !== {json.dumps(old_v1)}")
        meta2 = _save_metadata(page)
        assert "globalV2" in meta2["downloads"] and meta2["downloads"]["globalV2"] == meta["downloads"]["globalV2"]
        assert "global version 2" in page.inner_text("#lastBackupSummary")

        # ATLAS native export records its own separate scope.
        _export_and_capture(page, "global-export-atlas")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.atlasNative")
        meta3 = _save_metadata(page)
        assert set(meta3["downloads"]) == {"globalV1", "globalV2", "atlasNative"}
        assert "ATLAS native backup" in page.inner_text('#lastBackupScopes [data-export-scope="atlasNative"]')
        assert page.errors == []
    finally:
        ctx.close()

    # 2) Partial/native downloads never reset a stale global reminder; Today shows it on return.
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    try:
        page = ctx.new_page()
        page.set_default_timeout(25000)
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.goto(lot4_origins["academy"] + "/")
        old = _iso_days_ago(9)
        fresh_native = _iso_days_ago(0)
        page.evaluate(
            "([k, v]) => localStorage.setItem(k, v)",
            [
                LAST_EXPORT_KEY,
                _meta(
                    {"globalV1": old, "pythonNative": fresh_native},
                    confirmed={"globalV1": old, "pythonNative": fresh_native},
                    quality={"globalV1": {"complete": True, "caveats": []}, "pythonNative": {"complete": True, "caveats": []}},
                ),
            ],
        )
        page.reload()
        page.wait_for_selector("#nav button")
        _make_returning(page)
        assert "9 days ago" in page.inner_text("#todayBackupReminder")
        assert "Open Backup" in page.inner_text("#todayBackupReminder")
        _open_backup(page)
        assert "9 days ago" in page.inner_text("#backupAgeReminder")
        # fresh native partial keeps the stale global reminder
        _export_and_capture(page, "global-export-python")
        wait_until(page, "document.getElementById('backupStatus')?.textContent.includes('Python-only backup complete')")
        meta = _save_metadata(page)
        assert meta["downloads"]["globalV1"] == old
        assert "9 days ago" in page.inner_text("#backupAgeReminder")
        assert page.errors == []
    finally:
        ctx.close()

    # 3) Invalid/future/malformed/unreadable metadata never produces a date or reminder.
    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        future = _iso_days_ago(-2)
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, _meta({"globalV1": "not-a-date", "pythonNative": future})])
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        assert page.get_attribute("#lastBackupPanel", "data-export-meta-state") == "ok"
        invalid_rows = page.inner_text("#lastBackupScopes")
        assert "stored date is invalid" in invalid_rows and "stored date is in the future" in invalid_rows
        assert "not used" in invalid_rows
        assert "invalid or in the future" in page.inner_text("#lastBackupMetaProblem")
        assert page.locator("#backupAgeReminder").count() == 0
        assert "No complete global backup download is recorded on this device yet." in page.inner_text("#lastBackupSummary")

        # Malformed schema / malformed JSON: problem shown and no date invented.
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, '{"schema":"wrong"}'])
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        assert page.get_attribute("#lastBackupPanel", "data-export-meta-state") == "problem"
        assert "unexpected format" in page.inner_text("#lastBackupPanel")
        assert page.locator("#lastBackupScopes").count() == 0 and page.locator("#backupAgeReminder").count() == 0

        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, "{bad json"])
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        assert "unreadable" in page.inner_text("#lastBackupPanel")
        assert page.locator("#lastBackupScopes").count() == 0

        # Unreadable storage: problem reported, no crash, no date.
        page.evaluate(
            """(key) => {
              window.__origGetItem = Storage.prototype.getItem;
              Storage.prototype.getItem = function(k) {
                if (k === key) throw new DOMException('denied', 'SecurityError');
                return window.__origGetItem.call(this, k);
              };
            }""",
            LAST_EXPORT_KEY,
        )
        try:
            _open_backup(page)
            assert "Browser storage is unavailable" in page.inner_text("#lastBackupPanel")
            assert page.locator("#backupAgeReminder").count() == 0
        finally:
            page.evaluate("() => { Storage.prototype.getItem = window.__origGetItem; }")
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# Lot 4 — Lot C: global save indicator
# ---------------------------------------------------------------------------


def test_lot4_save_indicator_saved_panel_actions_loading_readonly_and_storage_error(lot4_browser, lot4_origins):
    # 1) Saved state + clickable truthful panel on a normal device.
    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")
        assert page.inner_text("#saveIndicator .save-full") == "Saved on this device"
        assert "Save status: Saved on this device" in page.get_attribute("#saveIndicator", "aria-label")
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        panel = page.inner_text("#saveIndicatorPanel")
        assert "Save status" in panel and "Saved on this device" in panel
        assert "Last backup download initiated:" in panel
        assert "no complete global backup download recorded on this device yet" in panel
        assert page.get_attribute('#saveIndicatorPanel [data-save-engine="finance"]', "data-state") == "saved"
        assert page.get_attribute('#saveIndicatorPanel [data-save-engine="python"]', "data-state") == "saved"
        assert page.get_attribute('#saveIndicatorPanel [data-save-engine="atlas"]', "data-state") == "not-enabled"
        assert page.locator('#saveIndicatorPanel [data-action="backup"]').count() == 1
        assert page.locator('#saveIndicatorPanel [data-action="global-export-finance"]').count() == 1
        assert page.locator('#saveIndicatorPanel [data-action="global-export-python"]').count() == 1
        assert page.locator('#saveIndicatorPanel [data-action="global-export-atlas"]').count() == 0
        assert page.locator('#saveIndicatorPanel [data-action="resume-writing"]').count() == 0
        # Escape closes and returns focus to the chip.
        page.keyboard.press("Escape")
        wait_until(page, "document.getElementById('saveIndicatorPanel').hidden")
        assert page.evaluate("document.activeElement?.id") == "saveIndicator"
        # Outside click closes.
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        page.locator("#crumb").click()
        wait_until(page, "document.getElementById('saveIndicatorPanel').hidden")
        assert page.errors == []
    finally:
        ctx.close()

    # 2) Loading: never claim "Saved" while a store has not opened yet.
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        ctx.add_init_script(
            """(() => {
              const orig = IDBFactory.prototype.open;
              IDBFactory.prototype.open = function(name, ...rest) {
                if (name === 'skilltrail-python') return {};
                return orig.call(this, name, ...rest);
              };
            })();"""
        )
        page = ctx.new_page()
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.goto(lot4_origins["academy"] + "/")
        page.wait_for_selector("#nav button")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'loading'")
        assert page.inner_text("#saveIndicator .save-full") == "Loading…"
        assert "Saved on this device" not in page.inner_text("#saveIndicator")
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        assert page.get_attribute('#saveIndicatorPanel [data-save-engine="python"]', "data-state") == "loading"
        assert "Saved on this device" not in page.inner_text('#saveIndicatorPanel [data-save-engine="python"]')
        assert page.errors == []
    finally:
        ctx.close()

    # 3) Read-only second tab: explains another tab is active and preserves resume.
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        p1 = ctx.new_page()
        p1.goto(lot4_origins["academy"] + "/")
        p1.wait_for_selector("#saveIndicator[data-save-state='saved']")
        p2 = ctx.new_page()
        p2.errors = []
        p2.on("pageerror", lambda e: p2.errors.append(str(e)))
        p2.goto(lot4_origins["academy"] + "/")
        wait_until(p2, "document.getElementById('saveIndicator')?.dataset.saveState === 'readonly'")
        assert p2.inner_text("#saveIndicator .save-full") == "Read-only"
        p2.locator("#saveIndicator").click()
        p2.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        assert p2.get_attribute('#saveIndicatorPanel [data-save-engine="finance"]', "data-state") == "readonly"
        assert "Read-only" in p2.inner_text('#saveIndicatorPanel [data-save-engine="finance"]')
        # Closing the holding tab offers Resume saving here; the open panel keeps that action.
        p1.close()
        wait_until(p2, "!!document.querySelector('#warning [data-action=\"resume-writing\"]')", 15000)
        wait_until(p2, "!!document.querySelector('#saveIndicatorPanel [data-action=\"resume-writing\"]')", 10000)
        assert "Resume saving here" in p2.inner_text("#saveIndicatorPanel")
        assert p2.errors == []
    finally:
        ctx.close()

    # 4) Finance storage error: explicit error, never "Saved".
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        ctx.add_init_script(
            """try { if (!sessionStorage.getItem('lot4-seeded')) { localStorage.setItem('skilltrail.academy.finance.v3', '{not-json'); sessionStorage.setItem('lot4-seeded', '1'); } } catch {}"""
        )
        page = ctx.new_page()
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.goto(lot4_origins["academy"] + "/")
        page.wait_for_selector("#nav button")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'storage-error'")
        assert page.inner_text("#saveIndicator .save-full") == "Storage error"
        assert "Saved on this device" not in page.inner_text("#saveIndicator")
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        row = page.locator('#saveIndicatorPanel [data-save-engine="finance"]')
        assert row.get_attribute("data-state") == "storage-error"
        assert "Storage error" in row.inner_text()
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_save_indicator_saving_and_not_saved_for_python_writes(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1", fake_runner=True)
    try:
        _open_fake_exercise(page, "py0.ctr")
        _fake_ready(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")

        # Delayed IndexedDB confirmation: chip and panel say Saving…, never Saved.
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
        page.fill("#pyCode", "# indicator delayed\n")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saving'")
        assert page.inner_text("#saveIndicator .save-full") == "Saving…"
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        wait_until(page, "document.querySelector('#saveIndicatorPanel [data-save-engine=\"python\"]')?.dataset.state === 'saving'")
        assert "Saved on this device" not in page.inner_text('#saveIndicatorPanel [data-save-engine="python"]')
        page.keyboard.press("Escape")
        wait_until(page, "(window.__heldCompletes || []).length >= 1", 10000)
        assert page.get_attribute("#saveIndicator", "data-save-state") == "saving"
        page.evaluate("window.__releaseHeldCompletes()")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        page.evaluate(
            """() => { if (window.__origOnCompleteDelayed) Object.defineProperty(IDBTransaction.prototype, 'oncomplete', window.__origOnCompleteDelayed); }"""
        )

        # Real write failure: Not saved, real detail, never Saved.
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
        page.fill("#pyCode", "# indicator failure\n")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 10000)
        assert page.inner_text("#saveIndicator .save-full") == "Not saved"
        assert "Saved on this device" not in page.inner_text("#saveIndicator")
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        row = page.locator('#saveIndicatorPanel [data-save-engine="python"]')
        assert row.get_attribute("data-state") == "notsaved"
        assert "Not saved" in row.inner_text()
        page.keyboard.press("Escape")
        page.evaluate("() => { window.__failStatePut = false; IDBObjectStore.prototype.put = window.__origPutFailed; }")
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# Lot 4 — Lot D: Backup UI states, preview, pre-import backup, resume
# ---------------------------------------------------------------------------


def test_lot4_backup_ui_invalid_preview_pre_export_complete_incomplete_resume(lot4_browser, lot4_origins, tmp_path):
    # Produce a real global v1 backup with some Finance progress for import tests.
    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        _make_returning(page)
        _open_backup(page)
        text = _export_and_capture(page, "global-export")
        backup_file = tmp_path / "lot4-global-v1.json"
        backup_file.write_text(text, encoding="utf-8")
        assert json.loads(text)["version"] == 1
        assert page.errors == []
    finally:
        ctx.close()

    invalid_file = tmp_path / "lot4-invalid.json"
    invalid_file.write_text('{"not":"a backup"', encoding="utf-8")

    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        _open_backup(page)
        # Invalid file state: explicit refusal, nothing imported.
        page.locator("#globalImportFile").set_input_files(str(invalid_file))
        page.wait_for_selector("#globalPreviewError")
        assert page.get_attribute("#globalPreviewError", "data-preview-state") == "invalid"
        err = page.inner_text("#globalPreviewError")
        assert "Invalid file" in err and "Nothing imported" in err
        assert page.locator("#globalPreviewBox").count() == 0

        # Valid file: dry-run preview distinguishes additions, duplicates and conflicts.
        page.locator("#globalImportFile").set_input_files(str(backup_file))
        page.wait_for_selector("#globalPreviewBox")
        assert page.get_attribute("#globalPreviewBox", "data-preview-state") == "confirm"
        preview = page.inner_text("#globalPreviewBox")
        assert "global backup v1" in preview
        assert "To add:" in preview and "Already here (skipped):" in preview and "Conflicts (your current version is kept):" in preview
        assert "Nothing has been written yet." in preview
        assert "Back up my current work first" in page.inner_text("#globalPreviewBox")
        assert page.evaluate("document.getElementById('globalImportFile').files.length") == 1
        assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None

        # Optional pre-import backup keeps the preview and the chosen file across the UI refresh.
        pre_download = _export_and_capture(page, "backup-export-before-import")
        assert json.loads(pre_download)["version"] == 1
        wait_until(page, "document.getElementById('backupStatus')?.textContent.includes('download started')")
        assert page.locator("#globalPreviewBox").count() == 1
        assert "global backup v1" in page.inner_text("#globalPreviewBox")
        assert page.evaluate("document.getElementById('globalImportFile').files.length") == 1
        assert page.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV1")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") is None

        # Make the Finance section fail after the preview: explicit Incomplete state + recovery journal.
        page.evaluate(
            """() => {
              window.__origSetItem = Storage.prototype.setItem;
              Storage.prototype.setItem = function(k, v) {
                if (k === 'skilltrail.academy.finance.v3') throw new DOMException('quota', 'QuotaExceededError');
                return window.__origSetItem.call(this, k, v);
              };
            }"""
        )
        page.locator('[data-action="global-import-confirm"]').click()
        page.wait_for_selector('#globalOutcome[data-outcome-state="incomplete"]')
        incomplete = page.inner_text("#globalOutcome")
        assert "Global import incomplete" in incomplete and "Incomplete" in incomplete
        assert page.locator('#globalOutcome .tag', has_text="Incomplete").count() == 1
        page.evaluate("() => { Storage.prototype.setItem = window.__origSetItem; }")
        wait_until(page, "!!document.getElementById('globalJournalNotice')")
        assert page.locator('#globalJournalNotice [data-action="global-journal-abandon"]').count() == 1
        assert "same backup file" in page.inner_text("#globalJournalNotice")

        # Reload and select the same file again: resuming preview, then Complete.
        page.reload()
        page.wait_for_selector("#nav button")
        _open_backup(page)
        wait_until(page, "!!document.getElementById('globalJournalNotice')")
        page.locator("#globalImportFile").set_input_files(str(backup_file))
        page.wait_for_selector("#globalPreviewBox")
        assert "Resuming the interrupted import" in page.inner_text("#globalPreviewBox")
        page.locator('[data-action="global-import-confirm"]').click()
        page.wait_for_selector('#globalOutcome[data-outcome-state="complete"]')
        complete = page.inner_text("#globalOutcome")
        assert "Global import complete." in complete and "Complete" in complete
        assert page.locator('#globalOutcome .tag', has_text="Complete").count() == 1
        assert page.locator("#globalJournalNotice").count() == 0
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# Lot 4 — Lot E: Settings (device preferences, theme system, backup exclusion)
# ---------------------------------------------------------------------------


def test_lot4_settings_theme_system_live_motion_code_size_wrap_and_backup_exclusion(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "?atlas=1&atlas-js=1", fake_runner=True)
    try:
        page.emulate_media(color_scheme="light")
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") is None
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") is None
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.get_attribute("#settings-theme-system", "aria-pressed") == "true"
        # Existing shortcuts table is accurate and includes the new global search.
        keys_text = page.locator("section[aria-labelledby='settings-keys']").inner_text()
        for expected in ("global search", "Run code", "Indent / unindent", "Leave the editor", "spreadsheet", "Fill down", "CodeMirror", "Close search"):
            assert expected in keys_text, expected
        assert page.locator("#settings select").count() == 0

        # Explicit Light / Dark use only the historical theme key and survive reload.
        page.locator("#settings-theme-light").click()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") is None
        assert page.evaluate("document.documentElement.dataset.theme") == "light"
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.get_attribute("#settings-theme-light", "aria-pressed") == "true"

        page.locator("#settings-theme-dark").click()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") is None
        assert page.evaluate("document.documentElement.dataset.theme === 'dark' && document.body.classList.contains('dark')")
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.get_attribute("#settings-theme-dark", "aria-pressed") == "true"

        # Explicit System writes only its additive device key, leaves the legacy key untouched,
        # and follows OS colour-scheme changes live without reloading or overwriting legacy.
        page.locator("#settings-theme-light").click()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        page.locator("#settings-theme-system").click()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme') !== 'system'")
        page.emulate_media(color_scheme="dark")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        page.emulate_media(color_scheme="light")
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        # The bootstrap follows System on reload too and does not replace the legacy choice.
        page.emulate_media(color_scheme="dark")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        # Moon button still explicitly switches to the opposite historical light/dark choice.
        page.locator("#theme").click()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") is None
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        wait_until(page, "document.documentElement.dataset.theme === 'light'")

        # Reduced animations: device key, data attribute and computed transition off.
        motion_probe = """() => {
          const b = document.createElement('button');
          b.className = 'btn';
          document.body.appendChild(b);
          const v = getComputedStyle(b).transitionDuration;
          b.remove();
          return v;
        }"""
        normal_transition = page.evaluate(motion_probe)
        assert normal_transition != "0s" and normal_transition != "0s, 0s", normal_transition
        page.locator("#settings-reduce-motion").check()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.reduceMotion')") == "reduced"
        assert page.evaluate("document.documentElement.dataset.motion") == "reduced"
        reduced_transition = page.evaluate(motion_probe)
        assert reduced_transition in ("0s", "0s, 0s"), reduced_transition

        # Code size slider 12..20, stored separately, invalid values fall back to 14px.
        slider = page.locator("#settings-code-size")
        assert slider.get_attribute("min") == "12" and slider.get_attribute("max") == "20"
        assert slider.input_value() == "14" and page.inner_text("#settings-code-size-value") == "14px"
        for value in ("12", "20"):
            page.evaluate(
                """(v) => { const el = document.getElementById('settings-code-size'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }""",
                value,
            )
            assert page.evaluate("localStorage.getItem('skilltrail.academy.device.codeSize')") == value
            assert page.evaluate("document.documentElement.style.getPropertyValue('--code-size')") == value + "px"
            assert page.inner_text("#settings-code-size-value") == value + "px"
        page.reload()
        page.wait_for_selector("#nav button")
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.locator("#settings-code-size").input_value() == "20"
        assert page.inner_text("#settings-code-size-value") == "20px"
        page.evaluate("localStorage.setItem('skilltrail.academy.device.codeSize', '99')")
        page.reload()
        page.wait_for_selector("#nav button")
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.locator("#settings-code-size").input_value() == "14"
        assert page.inner_text("#settings-code-size-value") == "14px"
        assert page.evaluate("document.documentElement.style.getPropertyValue('--code-size')") == "14px"
        page.evaluate("localStorage.setItem('skilltrail.academy.device.codeSize', '20')")
        page.reload()
        page.wait_for_selector("#nav button")
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")

        # Line wrap preference affects real code editors (Python, ATLAS HTML/CSS, JS), never code content.
        page.locator("#settings-code-wrap").check()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.codeWrap')") == "on"
        assert page.evaluate("document.documentElement.dataset.codeWrap") == "on"
        assert page.evaluate("getComputedStyle(document.querySelector('#settings-theme-light')).whiteSpace") != "pre-wrap"

        # Existing CodeMirror preference still uses its historical key only.
        page.locator("#pyEditorPref").check()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") == "codemirror"
        page.locator("#pyEditorPref").uncheck()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.pyeditor')") is None

        # Python editor.
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-open-py0.ctr"]')
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        assert page.evaluate("getComputedStyle(document.getElementById('pyCode')).whiteSpace") == "pre-wrap"
        assert page.evaluate("parseFloat(getComputedStyle(document.getElementById('pyCode')).fontSize)") == 20

        # ATLAS HTML/CSS editor and experimental JS editor.
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        wait_until(page, "!!document.querySelector('[data-action=\"atlas-open-atlas.html-document\"]')")
        act(page, "atlas-open-atlas.html-document")
        page.wait_for_selector("#atlasHtml")
        assert page.evaluate("getComputedStyle(document.getElementById('atlasHtml')).whiteSpace") == "pre-wrap"
        assert page.evaluate("getComputedStyle(document.getElementById('atlasCss')).whiteSpace") == "pre-wrap"
        assert page.evaluate("parseFloat(getComputedStyle(document.getElementById('atlasHtml')).fontSize)") == 20
        page.locator('[data-action="atlas-home"]').click()
        wait_until(page, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
        act(page, "atlas-js-open")
        page.wait_for_selector("#atlasJsCode")
        assert page.evaluate("getComputedStyle(document.getElementById('atlasJsCode')).whiteSpace") == "pre-wrap"
        assert page.evaluate("parseFloat(getComputedStyle(document.getElementById('atlasJsCode')).fontSize)") == 20

        # Turn wrap off: computed style returns to non-wrapped.
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        page.locator("#settings-code-wrap").uncheck()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.codeWrap')") is None
        assert page.evaluate("document.documentElement.dataset.codeWrap") is None
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-open-py0.ctr"]')
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        assert page.evaluate("getComputedStyle(document.getElementById('pyCode')).whiteSpace") != "pre-wrap"

        # New device-local keys and export metadata are not added to backup formats.
        _open_backup(page)
        text = _export_and_capture(page, "global-export")
        data = json.loads(text)
        for forbidden in ("skilltrail.academy.device", "lastExport", "codeSize", "reduceMotion", "codeWrap", "themeMode"):
            assert forbidden not in text, forbidden
        assert data["version"] == 2
        prefs = data["sections"]["preferences"]["data"]
        assert "theme" in prefs and all(k in ("theme", "pythonEditor") for k in prefs)
        # Device preferences remain intact on this device after export.
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.codeSize')") == "20"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.reduceMotion')") == "reduced"
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_responsive_accessibility_topbar_search_save_panel_and_contrast(lot4_browser, lot4_origins):
    ctx, page = _page(lot4_browser, lot4_origins, "")
    try:
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")
        for width, height in ((320, 568), (360, 640), (375, 667), (390, 844), (768, 900), (900, 700), (1440, 900)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(50)
            geo = page.evaluate(
                """() => {
                  const top = document.querySelector('.top');
                  const r = top.getBoundingClientRect();
                  const btns = [...document.querySelectorAll('.top button')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
                  const boxes = btns.map((b) => { const x = b.getBoundingClientRect(); return { id: b.id || b.dataset.action, left: x.left, right: x.right, top: x.top, bottom: x.bottom, w: x.width, h: x.height }; });
                  return {
                    topScroll: top.scrollWidth, topClient: top.clientWidth, topH: r.height,
                    docScroll: document.documentElement.scrollWidth, innerW: window.innerWidth,
                    boxes,
                  };
                }"""
            )
            assert geo["topScroll"] <= geo["topClient"] + 1, (width, geo)
            assert geo["topH"] <= 64.5, (width, geo["topH"])
            assert geo["docScroll"] <= geo["innerW"] + 1, (width, geo["docScroll"], geo["innerW"])
            for b in geo["boxes"]:
                assert b["left"] >= -1 and b["right"] <= width + 1, (width, b)
                assert b["top"] >= -1 and b["bottom"] <= geo["topH"] + 1, (width, b)
                assert b["w"] >= 32 and b["h"] >= 32, (width, b)
            search_visible = page.locator(".top #globalSearchBtn").is_visible()
            assert search_visible
            assert page.locator("#saveIndicator").is_visible()

        # Low height: search overlay and save panel fit inside the viewport and remain operable.
        page.set_viewport_size({"width": 320, "height": 480})
        _open_search(page)
        box = page.locator("#globalSearch .search-dialog").bounding_box()
        assert box and box["x"] >= 0 and box["x"] + box["width"] <= 321 and box["y"] >= 0, box
        assert page.locator("#globalSearchInput").is_visible()
        _search_titles(page, "CAC")
        assert page.locator("#globalSearchResults .search-result").count() > 0
        page.keyboard.press("Escape")
        wait_until(page, "document.getElementById('globalSearch').hidden")
        page.locator("#saveIndicator").click()
        page.wait_for_selector("#saveIndicatorPanel:not([hidden])")
        pbox = page.locator("#saveIndicatorPanel").bounding_box()
        assert pbox and pbox["x"] >= 0 and pbox["x"] + pbox["width"] <= 321 and pbox["y"] >= 0, pbox
        assert pbox["y"] + pbox["height"] <= 481, pbox
        assert page.locator("#saveIndicatorPanel").evaluate("(el) => el.scrollWidth <= el.clientWidth + 1")
        page.keyboard.press("Escape")
        wait_until(page, "document.getElementById('saveIndicatorPanel').hidden")

        # Accessibility wiring: labels, roles, live regions and dynamic status.
        assert page.get_attribute("#globalSearchBtn", "aria-label")
        assert "Save status" in page.get_attribute("#saveIndicator", "aria-label")
        assert page.get_attribute("#saveIndicator", "aria-haspopup") == "true"
        assert page.get_attribute("#saveIndicator", "aria-controls") == "saveIndicatorPanel"
        assert page.get_attribute("#saveIndicatorLive", "role") == "status"
        assert page.get_attribute("#saveIndicatorLive", "aria-live") == "polite"
        assert "Save status:" in page.inner_text("#saveIndicatorLive")
        assert page.get_attribute("#globalSearch", "hidden") is not None
        assert page.get_attribute("#globalSearch .search-dialog", "role") == "dialog"
        assert page.get_attribute("#globalSearch .search-dialog", "aria-modal") == "true"
        assert page.get_attribute("#globalSearchInput", "role") == "combobox"
        assert page.get_attribute("#globalSearchResults", "role") == "listbox"
        assert page.get_attribute("#globalSearchStatus", "role") == "status"
        assert page.get_attribute("#saveIndicatorPanel", "aria-label") == "Save status details"
        assert page.locator("#main [id]").count() > 0
        assert page.evaluate("document.querySelector('.skip')?.textContent.includes('Skip to content')")

        # Light/dark contrast on the new surfaces (WCAG AA normal text >= 4.5:1).
        page.set_viewport_size({"width": 1440, "height": 900})
        contrast_js = """() => {
          const parse = (s) => (s.match(/[0-9.]+/g) || []).slice(0, 3).map(Number);
          const lum = (rgb) => {
            const c = rgb.map((v) => v / 255).map((v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
            return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
          };
          const ratio = (el) => {
            const st = getComputedStyle(el);
            const a = lum(parse(st.color)); const b = lum(parse(st.backgroundColor));
            return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          };
          const dlg = document.querySelector('#globalSearch .search-dialog');
          const res = document.querySelector('#globalSearchResults .search-result') || dlg;
          const chip = document.getElementById('saveIndicator');
          return { dialog: ratio(dlg), result: ratio(res), chip: ratio(chip), theme: document.documentElement.dataset.theme };
        }"""
        for scheme, expected in (("light", "light"), ("dark", "dark")):
            page.emulate_media(color_scheme=scheme)
            page.locator("#theme").click() if page.evaluate("document.documentElement.dataset.theme") != expected else None
            wait_until(page, f"document.documentElement.dataset.theme === '{expected}'")
            _open_search(page)
            _search_titles(page, "CAC")
            ratios = page.evaluate(contrast_js)
            assert ratios["dialog"] >= 4.5 and ratios["result"] >= 4.5 and ratios["chip"] >= 4.5, (scheme, ratios)
            page.keyboard.press("Escape")
        assert page.errors == []
    finally:
        ctx.close()


def test_lot4_codemirror_preserved_ctrl_k_and_wrap_preference(lot4_browser, lot4_origins):
    ctx = lot4_browser.new_context(viewport={"width": 1440, "height": 900})
    try:
        ctx.add_init_script("try { localStorage.setItem('skilltrail.academy.prefs.pyeditor', 'codemirror'); } catch (e) {}")
        page = ctx.new_page()
        page.set_default_timeout(25000)
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.goto(lot4_origins["academy"] + "/")
        page.wait_for_selector("#nav button")
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-open-py0.ctr"]')
        act(page, "py-projects")
        page.fill("#pyNewName", "cm-lot4")
        act(page, "py-pjnew")
        page.wait_for_selector(".cm-editor .cm-line")
        wait_until(page, "window.__cmReady !== false && !!document.querySelector('.cm-editor .cm-content')")
        # CodeMirror keeps Ctrl+K: global search must not intercept it inside the editor.
        page.locator(".cm-editor .cm-content").click()
        page.keyboard.press("Control+k")
        page.wait_for_timeout(150)
        assert page.evaluate("document.getElementById('globalSearch').hidden") is True
        assert page.evaluate("!!document.activeElement.closest('.cm-editor')")

        # Settings wrap toggle wraps real CodeMirror lines without touching project code.
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        assert page.locator("#pyEditorPref").is_checked()
        page.locator("#settings-code-wrap").check()
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.codeWrap')") == "on"
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-projects"]')
        act(page, "py-projects")
        page.wait_for_selector('[data-action="py-pjopen-cm-lot4"]')
        act(page, "py-pjopen-cm-lot4")
        page.wait_for_selector(".cm-editor .cm-line")
        assert page.evaluate("getComputedStyle(document.querySelector('.cm-editor .cm-line')).whiteSpace") == "pre-wrap"
        page.locator('[data-action="settings"]:visible').first.click()
        page.wait_for_selector("#settings")
        page.locator("#settings-code-wrap").uncheck()
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector('[data-action="py-projects"]')
        act(page, "py-projects")
        page.wait_for_selector('[data-action="py-pjopen-cm-lot4"]')
        act(page, "py-pjopen-cm-lot4")
        page.wait_for_selector(".cm-editor .cm-line")
        assert page.evaluate("getComputedStyle(document.querySelector('.cm-editor .cm-line')).whiteSpace") != "pre-wrap"
        assert page.errors == []
    finally:
        ctx.close()
