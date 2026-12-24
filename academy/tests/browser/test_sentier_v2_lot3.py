"""SENTIER V2 INTEGRATION 03 — real workspace operations, honesty, responsive/a11y.

Exercises real Python Runner operations (Run free / Check tests / Stop), the real
Finance spreadsheet/grader (reference click, typed number, constant formula,
legitimate constant with references), and ATLAS HTML/CSS + JS workspace layouts
and states. No engine, referential, Runner, storage or gate is modified.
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
HAS_PYODIDE = (ACADEMY / "python-runner" / "pyodide" / "pyodide.asm.wasm").exists()


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def lot3_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def lot3_browser(request, pw):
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
    browser.lot3_kind = request.param
    yield browser
    browser.close()


def _page(browser, origins, query="", width=1440, height=900):
    ctx = browser.new_context(viewport={"width": width, "height": height}, accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(25000)
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(origins["academy"] + "/" + query)
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(120)
    return ctx, page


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


def _run(page, ex, tests=False):
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, f"py-{'test' if tests else 'run'}-{ex}")
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)


def _open_python_exercise(page, ex="py0.ctr"):
    page.locator('[data-action="lab"]:visible').first.click()
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector(f'[data-action="py-open-{ex}"]')
    act(page, f"py-open-{ex}")
    wait_until(page, "document.getElementById('pyStatus')?.textContent.includes('ready')", 90000)


CONTRAST = """() => {
  const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
  const bg = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !c.endsWith(', 0)') && c !== 'transparent') return c; e = e.parentElement } return 'rgb(255,255,255)' };
  const bad = [];
  for (const e of document.querySelectorAll('main *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || !e.getClientRects().length) continue;
    const a = lum(s.color), b = lum(bg(e)); const r = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (r < (big ? 3 : 4.5)) bad.push(e.tagName + ' ' + r.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return bad;
}"""


@pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
def test_lot3_python_run_check_stop_states_and_responsive(lot3_browser, lot3_origins):
    ctx, page = _page(lot3_browser, lot3_origins, "?atlas=1", 1440, 900)
    try:
        _open_python_exercise(page, "py0.ctr")
        assert page.locator(".pyws .ws-head").count() == 1
        assert page.locator("#pyRun").is_visible() and page.locator("#pyCheck").is_visible()
        assert page.locator("#pyStop").is_hidden()
        assert page.inner_text("#pyCheck") == "Check my answer"
        solution = page.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].solution)")

        # Free Run: real execution, never recorded as an attempt or evidence.
        page.fill("#pyCode", "print('lot3 run ok')\n")
        _run(page, "py0.ctr", tests=False)
        assert "lot3 run ok" in page.inner_text("#pyConsole")
        result = page.locator("#pyResult")
        assert result.is_visible() and result.get_attribute("data-result") == "neutral"
        assert "Run finished — not evaluated" in result.inner_text() and "never evidence" in result.inner_text()
        assert len(python_saved(page)["attempts"]) == 0

        # Check with wrong code: real failed attempt saved with honest band.
        page.fill("#pyCode", "print('wrong')\n")
        _run(page, "py0.ctr", tests=True)
        assert result.get_attribute("data-result") == "failed"
        assert "Not yet" in result.inner_text() and "0 / 2" in result.inner_text()
        assert page.locator("#pyTests li.fail").count() >= 1
        assert len(python_saved(page)["attempts"]) == 1

        # Hint + correct solution: with-help success, not independent.
        act(page, "py-hint-py0.ctr")
        page.fill("#pyCode", solution)
        _run(page, "py0.ctr", tests=True)
        assert result.get_attribute("data-result") == "pass"
        rs = result.inner_text()
        assert "Passed with help" in rs and "not independent" in rs.lower()
        assert "Passed on your own" not in rs
        assert len(python_saved(page)["attempts"]) == 2
        wait_until(page, "document.getElementById('pySaved')?.dataset.state === 'saved'", 10000)

        # Editing after a check makes the old result stale immediately; no false validation.
        page.fill("#pyCode", solution + "\n# edited after check\n")
        wait_until(page, "document.getElementById('pyResult')?.dataset.result === 'stale'", 5000)
        stale = result.inner_text()
        assert "Draft changed since the last check" in stale and "previous result no longer applies" in stale
        assert "passed" not in page.inner_text("#pyTests").lower()

        # Stop during a running operation: Stop replaces Run in the same header slot.
        page.fill("#pyCode", "while True:\n    pass\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-run-py0.ctr")
        wait_until(page, "!document.getElementById('pyStop').hidden", 5000)
        assert page.locator("#pyStop").is_visible() and page.locator("#pyRun").is_hidden()
        assert page.locator(".ws-head #pyStop").count() == 1
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 20000)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 20000)
        assert result.get_attribute("data-result") == "neutral"
        assert "Stopped by you" in result.inner_text() and "Nothing was recorded" in result.inner_text()
        assert len(python_saved(page)["attempts"]) == 2
        # Recover without reloading the page (the client restarts the worker after a stop).
        wait_until(page, "document.getElementById('pyStatus').textContent.includes('restarted')", 40000)
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 40000)
        page.fill("#pyCode", "print('alive after stop')\n")
        _run(page, "py0.ctr", tests=False)
        assert "alive after stop" in page.inner_text("#pyConsole")

        # Responsive / pane tabs / low-height / zoom / contrast on the real workspace.
        for width, height in ((1440, 900), (1100, 800), (900, 700), (768, 640), (390, 844), (375, 667), (320, 568), (1440, 520), (720, 450), (384, 400)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(120)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height)
            assert page.locator("#pyRun").is_visible() or page.locator("#pyStop").is_visible()
        page.set_viewport_size({"width": 390, "height": 844})
        page.wait_for_timeout(120)
        assert page.locator(".ws-panes").is_visible()
        for key, sel in (("brief", ".pybrief"), ("main", ".pyeditor"), ("out", ".pyresults")):
            act(page, f"py-pane-{key}")
            assert page.locator(sel).is_visible()
            assert page.get_attribute("#pyWorkspace", "data-pane") == key
        # Contrasts of workspace states in both themes.
        act(page, "py-pane-main")
        assert page.evaluate(CONTRAST) == []
        act(page, "theme")
        page.wait_for_timeout(150)
        assert page.evaluate(CONTRAST) == []
        act(page, "theme")
        # Stop is immediately accessible in the header during a mobile operation.
        page.set_viewport_size({"width": 390, "height": 844})
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 40000)
        act(page, "py-pane-main")
        page.fill("#pyCode", "while True:\n    pass\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-run-py0.ctr")
        wait_until(page, "!document.getElementById('pyStop').hidden && document.getElementById('pyStop').getClientRects().length > 0", 5000)
        box = page.locator(".ws-head #pyStop").bounding_box()
        assert box and 0 < box["width"] <= 390 and box["x"] >= 0 and box["x"] + box["width"] <= 390.5
        act(page, "py-stop")
        wait_until(page, "document.getElementById('pyStatus').textContent.startsWith('Stopped')", 20000)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 20000)
        assert page.locator("#pyResult").get_attribute("data-result") == "neutral"
        assert page.errors == []
    finally:
        ctx.close()


@pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
def test_lot3_python_honesty_bands_reload_partial_solution_timeout_storage_readonly(lot3_browser, lot3_origins):
    ctx, page = _page(lot3_browser, lot3_origins, "?atlas=1", 1440, 900)
    try:
        _open_python_exercise(page, "py0.ctr")
        solution = page.evaluate("import('/python/content/module0.mjs').then(m => m.MODULE0.exercises[0].solution)")

        # Autosaved draft survives a real reload (draft preservation, no false result).
        page.fill("#pyCode", "# lot3 autosave draft\n")
        wait_until(page, "document.getElementById('pySaved')?.dataset.state === 'saved'", 10000)
        wait_until(page, "(async () => { const v = await (" + IDB_READ + ")('state'); return v && JSON.parse(v.text).exercises['py0.ctr'].revisions.some(r => r.code.includes('lot3 autosave draft')); })()", 10000)
        # Reopen the page completely so the previous document releases the write lock (WebKit/Firefox).
        page.goto("about:blank")
        page.goto(lot3_origins["academy"] + "/?atlas=1")
        page.wait_for_selector("#nav button")
        wait_until(page, "document.getElementById('warning').textContent.trim() === ''", 10000)
        _open_python_exercise(page, "py0.ctr")
        assert "# lot3 autosave draft" in page.input_value("#pyCode")
        assert len(python_saved(page)["attempts"]) == 0
        result = page.locator("#pyResult")

        # Partial check: one real test passes, one fails -> honest partial band, attempt saved.
        page.fill("#pyCode", "ctr = 2.72\n")
        _run(page, "py0.ctr", tests=True)
        assert result.get_attribute("data-result") == "partial"
        partial = result.inner_text()
        assert "Partially correct — 1 / 2 checks passed" in partial
        assert "no evidence added for the failed checks" in partial
        assert page.locator("#pyTests li.pass").count() == 1 and page.locator("#pyTests li.fail").count() == 1
        assert len(python_saved(page)["attempts"]) == 1

        # Solution consulted then exact solution: never "on your own".
        act(page, "py-solution-py0.ctr")
        page.fill("#pyCode", solution)
        _run(page, "py0.ctr", tests=True)
        assert result.get_attribute("data-result") == "pass"
        seen = result.inner_text()
        assert "Passed after seeing the solution" in seen
        assert "solution was consulted" in seen and "not as independent evidence" in seen
        assert "Passed on your own" not in seen and "Passed with help" not in seen
        assert len(python_saved(page)["attempts"]) == 2

        # Real Runner timeout: honest timeout band, never a failed attempt or evidence.
        page.fill("#pyCode", "while True:\n    pass\n")
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-run-py0.ctr")
        wait_until(page, "document.getElementById('pyStatus').dataset.state === 'timeout'", 40000)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 20000)
        assert "Timeout" in page.inner_text("#pyStatus")
        assert result.get_attribute("data-result") == "neutral"
        assert "Timeout — not evaluated" in result.inner_text() and "nothing was recorded" in result.inner_text()
        assert len(python_saved(page)["attempts"]) == 2
        wait_until(page, "!document.getElementById('pyRun').hidden && !document.getElementById('pyRun').disabled", 40000)
        page.fill("#pyCode", "print('alive after timeout')\n")
        _run(page, "py0.ctr", tests=False)
        assert "alive after timeout" in page.inner_text("#pyConsole")

        # Storage failure during check: results shown, but never confirmed evidence.
        page.evaluate("""() => {
          const orig = IDBObjectStore.prototype.put;
          window.__lot3OrigPut = orig;
          IDBObjectStore.prototype.put = function(value, key) {
            if (key === 'state') throw new DOMException('Synthetic IndexedDB quota failure', 'QuotaExceededError');
            return orig.call(this, value, key);
          };
        }""")
        page.fill("#pyCode", solution)
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, "py-test-py0.ctr")
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
        wait_until(page, "document.getElementById('pySaved')?.dataset.state === 'notsaved'", 10000)
        assert "Not saved" in page.inner_text("#pySaved")
        assert result.get_attribute("data-result") == "partial"
        unsaved = result.inner_text()
        assert "Checks ran, but the attempt was not saved" in unsaved
        assert "not confirmed evidence" in unsaved
        assert "Passed" not in unsaved
        assert len(python_saved(page)["attempts"]) == 2
        assert page.locator("#pyTests li.pass").count() == 2
        page.evaluate("() => { IDBObjectStore.prototype.put = window.__lot3OrigPut; }")

        # Read-only second tab (the first tab keeps the write lock): check runs, attempt never claimed saved.
        other = ctx.new_page()
        other.set_default_timeout(25000)
        other.errors = []
        other.on("pageerror", lambda e: other.errors.append(str(e)))
        other.goto(lot3_origins["academy"] + "/?atlas=1")
        other.wait_for_selector("#nav button")
        _open_python_exercise(other, "py0.ctr")
        other.fill("#pyCode", solution)
        assert other.get_attribute("#pySaved", "data-state") == "readonly"
        assert "Not saved" in other.inner_text("#pySaved")
        before = other.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(other, "py-test-py0.ctr")
        wait_until(other, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
        assert other.get_attribute("#pyResult", "data-result") == "partial"
        readonly = other.inner_text("#pyResult")
        assert "Checks ran, but the attempt was not saved" in readonly
        assert "not confirmed evidence" in readonly and "Passed" not in readonly
        assert "another tab is active" in readonly.lower() and "can read your python code but not save it" in readonly.lower()
        assert len(python_saved(other)["attempts"]) == 2
        assert page.errors == [] and other.errors == []
        other.close()
    finally:
        ctx.close()


def test_lot3_finance_spreadsheet_reference_click_engine_rules_and_overflow(lot3_browser, lot3_origins):
    ctx, page = _page(lot3_browser, lot3_origins, "?atlas=1", 1440, 900)
    try:
        act(page, "lab")
        page.wait_for_selector("#learn")
        act(page, "lab-0")
        page.wait_for_selector('[data-action="l-chapter-business"]')
        act(page, "l-chapter-business")
        act(page, "l-lesson-fin.sheet")
        act(page, "l-tab-practice")
        page.wait_for_selector("#item input[name='D2']")
        item = page.locator("#item")
        # Expected values and answers are not revealed before the check.
        assert "Expected:" not in item.inner_text()
        assert "Formulas only" in item.inner_text()
        assert page.locator(".sheetrule").count() == 1
        assert page.locator("button.sheetref").count() >= 3
        # Reference insertion by click at the cursor (empty cell starts =B2; after = inserts B2).
        page.fill("#item input[name='D2']", "")
        page.focus("#item input[name='D2']")
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value("#item input[name='D2']") == "=B2"
        page.fill("#item input[name='D2']", "=")
        page.focus("#item input[name='D2']")
        page.locator('[data-action="l-ref-B2"]').click()
        assert page.input_value("#item input[name='D2']") == "=B2"
        # Engine rules unchanged: typed number, constant-only formula, then legitimate constant with references.
        answers = {"D2": "60", "D3": "=(B3-C3)/B3*100", "D4": "=(B4-C4)/B4*100"}
        for k, v in answers.items():
            page.fill(f'#item input[name="{k}"]', v)
        page.click("#item button.primary")
        review = page.inner_text("#review")
        assert "typed in" in review and "2/3 correct" in review
        act(page, "l-retry-fin.sheet|margins")
        page.wait_for_selector("#item input[name='D2']")
        answers["D2"] = "=(40-16)/40*100"
        for k, v in answers.items():
            page.fill(f'#item input[name="{k}"]', v)
        page.click("#item button.primary")
        review = page.inner_text("#review")
        assert "only contains numbers" in review and "2/3 correct" in review
        act(page, "l-retry-fin.sheet|margins")
        page.wait_for_selector("#item input[name='D2']")
        answers["D2"] = "=(B2-C2)*100/B2"
        for k, v in answers.items():
            page.fill(f'#item input[name="{k}"]', v)
        page.click("#item button.primary")
        assert "3/3 correct" in page.inner_text("#review")
        # Fill down / absolute refs / keyboard / CSV remain available and internal scroll stays contained.
        act(page, "l-retry-fin.sheet|margins")
        page.wait_for_selector("#item input[name='D2']")
        for width, height in ((1440, 900), (390, 844), (320, 568), (1440, 520), (720, 450), (384, 400)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(120)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height)
            if page.locator(".sheetwrap").count():
                assert page.evaluate("(() => { const s=document.querySelector('.sheetwrap'); return s.scrollWidth > s.clientWidth ? getComputedStyle(s).overflowX === 'auto' : true; })()")
        assert page.evaluate(CONTRAST) == []
        assert page.errors == []
    finally:
        ctx.close()


def test_lot3_atlas_html_css_and_js_layout_states_and_responsive(lot3_browser, lot3_origins):
    ctx, page = _page(lot3_browser, lot3_origins, "?atlas=1&atlas-js=1", 1440, 900)
    try:
        page.locator('[data-action="lab"]:visible').first.click()
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        wait_until(page, "!!document.querySelector('[data-action=\"atlas-open-atlas.html-document\"]')")
        act(page, "atlas-open-atlas.html-document")
        page.wait_for_selector("#atlasHtml")
        assert page.locator(".ws.atlas-ws .ws-head").count() == 1
        assert page.locator(".atlas-ws .exp-banner").count() == 1
        assert page.locator(".ws-head [data-action=\"atlas-check\"]").count() == 1
        assert page.locator(".ws-head [data-action=\"atlas-preview\"]").count() == 1
        # Real sandboxed preview at 375 / 900 with internal scroll, never global overflow.
        act(page, "atlas-preview-width-mobile")
        wait_until(page, "document.getElementById('atlasPreview').classList.contains('atlas-preview-mobile') && document.getElementById('atlasPreview').clientWidth === 375")
        act(page, "atlas-preview-width-desktop")
        wait_until(page, "document.getElementById('atlasPreview').classList.contains('atlas-preview-desktop') && document.getElementById('atlasPreview').clientWidth === 900")
        assert page.locator("#atlasPreview").get_attribute("sandbox") == ""
        # Real failed then passed checks, stale edited draft, not false validation.
        html_starter = page.input_value("#atlasHtml")
        act(page, "atlas-check")
        wait_until(page, "document.getElementById('atlasOutcomeTag')?.textContent === 'Not yet complete'")
        assert page.locator("#atlasFeedbackPanel").get_attribute("data-outcome") != "independent"
        solution = page.evaluate("""async () => {
          const m = await import('/atlas/content.mjs');
          const w = m.atlasWorkItem('atlas.html-document');
          return { html: w.solutionHtml, css: w.solutionCss };
        }""")
        page.fill("#atlasHtml", solution["html"])
        page.fill("#atlasCss", solution["css"])
        act(page, "atlas-check")
        wait_until(page, "document.getElementById('atlasOutcomeTag')?.textContent === 'Solved on your own'")
        assert page.locator("#atlasFeedbackPanel").get_attribute("data-outcome") == "independent"
        page.fill("#atlasHtml", html_starter + "\n<!-- edited after check -->")
        wait_until(page, "document.getElementById('atlasStaleResult') !== null")
        assert page.locator("#atlasFeedbackPanel").get_attribute("data-outcome") == "stale"
        assert "Edited since the last check" in page.inner_text("#atlasStaleResult")
        # JS experimental workspace: distinct banner/header and controls; only confirmed saved @3 attempts can feed local passport evidence.
        act(page, "atlas-home")
        wait_until(page, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
        act(page, "atlas-js-open")
        page.wait_for_selector("#atlasJsCode")
        wait_until(page, "!document.getElementById('atlasJsRun')?.disabled")
        assert page.locator(".js-workspace .ws-head").count() == 1
        assert page.locator(".js-workspace .exp-banner").count() == 1
        assert page.locator("#atlasJsRun").inner_text() == "Run"
        assert page.locator("#atlasJsRunTests").inner_text() == "Run tests"
        assert page.locator("#atlasJsCurriculumRunTests").inner_text() == "Run tests"
        assert page.locator("#atlasJsStop").count() == 1
        # Responsive / low height / zoom, no global overflow, controls reachable.
        for width, height in ((1440, 900), (900, 700), (768, 640), (390, 844), (320, 568), (1440, 520), (720, 450), (384, 400)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(120)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width, height)
            assert page.locator("#atlasJsRun").is_visible() or page.locator("#atlasJsStop").is_visible()
        page.set_viewport_size({"width": 1440, "height": 900})
        assert page.evaluate(CONTRAST) == []
        act(page, "theme")
        page.wait_for_timeout(150)
        assert page.evaluate(CONTRAST) == []
        act(page, "theme")
        assert page.errors == []
    finally:
        ctx.close()
