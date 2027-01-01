"""ATLAS JS INTEGRATION 01 — browser tests for the experimental local JavaScript
workspace: activation, missing/invalid Runner config, normal execution, virtual
DOM + preview concordance, friendly diagnostics, interruption/restart, data
isolation, sandboxed preview, absence of pedagogical evidence, stale results.

Runs in Chromium by default; set PY_BROWSERS=firefox,webkit to run the same
tests in other Playwright engines (WebKit Playwright is not Safari). All
markers are synthetic and every origin is loopback-only.
"""
import importlib.util
import json
import os
import pathlib
import re
import time
import urllib.parse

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
def js_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def js_browser(request, pw):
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
    browser.poc_kind = request.param
    yield browser
    browser.close()


def _make_page(context, url):
    page = context.new_page()
    page.set_default_timeout(15000)
    page.errors = []
    page.requests = []
    page.dialogs = []
    page.popups = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("request", lambda r: page.requests.append(r.url))
    page.on("dialog", lambda d: (page.dialogs.append(d.message), d.dismiss()))
    page.on("popup", lambda p: page.popups.append(p))
    page.goto(url)
    try:
        page.wait_for_selector("#nav button", timeout=15000)
    except Exception as exc:
        body = ""
        try:
            body = page.inner_text("body")[:300]
        except Exception:
            pass
        raise AssertionError(f"app did not render #nav button at {url}: {exc}; pageerrors={page.errors}; body={body!r}")
    # Let the initial asynchronous lab preparations (storage open -> rerender)
    # settle so a navigation click is not detached mid-render in slower engines.
    page.wait_for_timeout(300)
    return page


@pytest.fixture
def jspage(js_browser, js_origins):
    context = js_browser.new_context(accept_downloads=True)
    page = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    yield page
    context.close()


def wait_until(page, expression, timeout=10000, interval=0.04):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            last = page.evaluate(expression)
            if last:
                return last
        except Exception as exc:
            last = f"{type(exc).__name__}: {exc}"
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for: {expression}; last={last!r}")


def click_until(p, css, selector, timeout=5000, attempts=4):
    """Click an element and wait for a selector, retrying if a rerender detached it."""
    last = None
    for _ in range(attempts):
        try:
            p.locator(css).first.click(timeout=3000)
            p.wait_for_selector(selector, timeout=timeout)
            return
        except Exception as exc:
            last = exc
            p.wait_for_timeout(150)
    raise AssertionError(f"could not reach {selector!r} after clicking {css!r}: {last}")


def open_atlas(p):
    click_until(p, '[data-action="lab"]:visible', '[data-action^="lab-"]')
    click_until(p, '[data-action^="lab-"]:has-text("ATLAS")', '[data-action^="atlas-open-"]')


def open_js_workspace(p):
    open_atlas(p)
    wait_until(p, "!!document.querySelector('#atlasJsEntryPanel [data-action=\"atlas-js-open\"]')", timeout=10000)
    act(p, "atlas-js-open")
    p.wait_for_selector("#atlasJsCode")
    wait_until(p, "!document.getElementById('atlasJsRun')?.disabled")


def wait_run_done(p, timeout=15000):
    wait_until(
        p,
        "(() => { const run = document.getElementById('atlasJsRun'); const running = document.getElementById('atlasJsRunning'); const sum = document.getElementById('atlasJsResultSummary'); return Boolean(run && !run.disabled && !running && sum); })()",
        timeout=timeout,
    )
    return p.evaluate("({status: document.getElementById('atlasJsResultSummary')?.dataset.resultStatus || null, summary: document.getElementById('atlasJsResultSummary')?.innerText || '', error: document.getElementById('atlasJsError')?.innerText || '', console: [...document.querySelectorAll('#atlasJsConsole li')].map((li) => li.innerText), discard: document.getElementById('atlasJsDiscardNotice')?.innerText || '', executed: document.getElementById('atlasJsExecutedState')?.innerText || '', previewStatus: document.getElementById('atlasJsPreviewStatus')?.innerText || '', notice: document.getElementById('atlasJsNotice')?.innerText || ''})")


def run_js(p, code, timeout=15000):
    p.fill("#atlasJsCode", code)
    p.click("#atlasJsRun")
    return wait_run_done(p, timeout)


def trigger_js_click(p, timeout=10000):
    wait_until(p, "!document.getElementById('atlasJsClickButton')?.disabled")
    p.click("#atlasJsClickButton")
    wait_until(p, "(() => { const running = document.getElementById('atlasJsRunning'); const run = document.getElementById('atlasJsRun'); return !running && run && !run.disabled; })()", timeout=timeout)
    return p.evaluate("({summary: document.getElementById('atlasJsResultSummary')?.innerText || '', status: document.getElementById('atlasJsResultSummary')?.dataset.resultStatus || null, console: [...document.querySelectorAll('#atlasJsConsole li')].map((li) => li.innerText), error: document.getElementById('atlasJsError')?.innerText || '', previewStatus: document.getElementById('atlasJsPreviewStatus')?.innerText || ''})")


def js_preview(p):
    """Return the sandboxed preview frame and its DOM state via the iframe element."""
    deadline = time.time() + 8
    last = None
    while time.time() < deadline:
        try:
            element = p.query_selector("#atlasJsPreview")
            frame = element.content_frame() if element is not None else None
            if frame is None:
                last = "preview iframe or content frame not ready"
            else:
                state = frame.evaluate("""() => {
                  if (!document.querySelector('#add-item')) return { ready: false };
                  const status = document.querySelector('#cart-status');
                  const total = document.querySelector('#cart-total');
                  const note = document.querySelector('#cart-note');
                  const cart = document.querySelector('#cart');
                  const statusStyle = getComputedStyle(status);
                  const noteStyle = getComputedStyle(note);
                  return {
                    ready: true,
                    qty: document.querySelector('#qty')?.textContent ?? null,
                    statusText: status?.textContent ?? null,
                    totalText: total?.textContent ?? null,
                    noteText: note?.textContent ?? null,
                    statusClasses: status?.getAttribute('class') || '',
                    noteClasses: note?.getAttribute('class') || '',
                    cartClasses: cart?.getAttribute('class') || '',
                    statusWeight: statusStyle.fontWeight,
                    statusColor: statusStyle.color,
                    noteBackground: noteStyle.backgroundColor,
                    scriptCount: document.querySelectorAll('script').length,
                    imgCount: document.querySelectorAll('img').length,
                    svgCount: document.querySelectorAll('svg').length,
                    iframeCount: document.querySelectorAll('iframe').length,
                    csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '',
                    bodyHtml: document.body?.innerHTML || '',
                    xss: window.__atlasXss ?? null,
                  };
                }""")
                if state.get("ready"):
                    return frame, state
                last = "preview document not ready"
        except Exception as exc:
            last = exc
        time.sleep(0.05)
    raise AssertionError(f"JavaScript preview frame not found; last={last!r}")


def wait_preview(p, predicate, timeout=8000):
    deadline = time.time() + timeout / 1000
    last = None
    while time.time() < deadline:
        try:
            frame, state = js_preview(p)
            last = state
            if predicate(state):
                return frame, state
        except Exception as exc:
            last = exc
        time.sleep(0.05)
    raise AssertionError(f"preview condition not met; last={last!r}")


REVENUE_CORRECT = "function computeRevenue(price, quantity) {\n  return price * quantity;\n}\n"
REVENUE_EQUIVALENT = "function computeRevenue(price, quantity) {\n  return quantity * price;\n}\n"
REVENUE_EQUIVALENT_LOOP = (
    "function computeRevenue(price, quantity) {\n"
    "  let total = 0;\n"
    "  for (let i = 0; i < quantity; i = i + 1) {\n"
    "    total = total + price;\n"
    "  }\n"
    "  return total;\n"
    "}\n"
)
REVENUE_HARDCODED = "function computeRevenue(price, quantity) {\n  return 50;\n}\n"
REVENUE_PARTIAL = "function computeRevenue(price, quantity) {\n  return 0;\n}\n"
CART_CORRECT = "function cartTotal(items) {\n  let total = 0;\n  for (const item of items) {\n    total += item.price * item.quantity;\n  }\n  return total;\n}\n"
CART_EQUIVALENT = (
    "function cartTotal(items) {\n"
    "  let total = 0;\n"
    "  for (let i = 0; i < items.length; i = i + 1) {\n"
    "    total = total + items[i].quantity * items[i].price;\n"
    "  }\n"
    "  return total;\n"
    "}\n"
)
CART_HARDCODED = "function cartTotal(items) {\n  return 40;\n}\n"
CART_WRONG_TYPE = "function cartTotal(items) {\n  return '40';\n}\n"
CART_PARTIAL = "function cartTotal(items) {\n  return 0;\n}\n"
DOM_CORRECT = (
    "const button = document.querySelector('#add-item');\n"
    "let count = 0;\n"
    "button.addEventListener('click', function () {\n"
    "  count = count + 1;\n"
    "  document.querySelector('#qty').textContent = String(count);\n"
    "  document.querySelector('#cart-total').textContent = 'Total: ' + (count * 40) + ' €';\n"
    "});\n"
)
DOM_EQUIVALENT = (
    "const addButton = document.querySelector('#add-item');\n"
    "let clicks = 0;\n"
    "addButton.addEventListener('click', function () {\n"
    "  clicks += 1;\n"
    "  document.querySelector('#qty').textContent = clicks + '';\n"
    "  document.querySelector('#cart-total').textContent = 'Total: ' + clicks * 40 + ' €';\n"
    "});\n"
)
DOM_FLAWED = (
    "const button = document.querySelector('#add-item');\n"
    "let count = 0;\n"
    "button.addEventListener('click', function () {\n"
    "  count = count + 1;\n"
    "  document.querySelector('#qty').textContent = String(count);\n"
    "});\n"
)
PILOT_FIXED_COUNTS = {"pilot-revenue": 5, "pilot-cart-total": 5, "pilot-dom-counter": 3}
PILOT_GENERATED_COUNTS = {"pilot-revenue": 3, "pilot-cart-total": 3, "pilot-dom-counter": 3}
PILOT_TOTAL_COUNTS = {
    "pilot-revenue": PILOT_FIXED_COUNTS["pilot-revenue"] + PILOT_GENERATED_COUNTS["pilot-revenue"],
    "pilot-cart-total": PILOT_FIXED_COUNTS["pilot-cart-total"] + PILOT_GENERATED_COUNTS["pilot-cart-total"],
    "pilot-dom-counter": PILOT_FIXED_COUNTS["pilot-dom-counter"] + PILOT_GENERATED_COUNTS["pilot-dom-counter"],
}
PILOT_PROMPT_FRAGMENTS = {
    "pilot-revenue": "computeRevenue",
    "pilot-cart-total": "cartTotal",
    "pilot-dom-counter": "Harbor & Pine",
}


def select_pilot(p, pilot_id):
    p.select_option("#atlasJsPilot", pilot_id)
    wait_until(p, f"document.getElementById('atlasJsPilotPrompt')?.innerText.includes({json.dumps(PILOT_PROMPT_FRAGMENTS[pilot_id])})")


def evaluation_snapshot(p):
    return p.evaluate("""() => ({
      status: document.getElementById('atlasJsEvaluationOverall')?.dataset.evaluationStatus || null,
      seed: document.getElementById('atlasJsEvaluationOverall')?.dataset.evaluationSeed || null,
      overall: document.getElementById('atlasJsEvaluationOverall')?.innerText || '',
      explanation: document.getElementById('atlasJsEvaluationExplanation')?.innerText || '',
      version: document.getElementById('atlasJsEvaluationVersion')?.innerText || '',
      rows: [...document.querySelectorAll('#atlasJsEvaluationTests li')].map((li) => ({
        id: li.dataset.testId || '',
        status: li.dataset.testStatus || '',
        kind: li.dataset.scenarioKind || '',
        label: li.querySelector('[data-test-label]')?.innerText || '',
        text: li.innerText || '',
      })),
      notice: document.getElementById('atlasJsEvaluationNotice')?.innerText || '',
      empty: Boolean(document.getElementById('atlasJsEvaluationEmpty')),
      error: document.getElementById('atlasJsError')?.innerText || '',
      discard: document.getElementById('atlasJsDiscardNotice')?.innerText || '',
      previewStatus: document.getElementById('atlasJsPreviewStatus')?.innerText || '',
      panel: document.getElementById('atlasJsEvaluationPanel')?.innerText || '',
      code: document.getElementById('atlasJsCode')?.value || '',
      running: Boolean(document.getElementById('atlasJsEvaluationRunning')),
    })""")


def run_tests(p, code=None, pilot=None, timeout=20000):
    if pilot is not None:
        select_pilot(p, pilot)
    if code is not None:
        p.fill("#atlasJsCode", code)
    wait_until(p, "!document.getElementById('atlasJsRunTests')?.disabled")
    p.click("#atlasJsRunTests")
    wait_until(
        p,
        "(() => { const run = document.getElementById('atlasJsRunTests'); const running = document.getElementById('atlasJsEvaluationRunning'); const overall = document.getElementById('atlasJsEvaluationOverall'); const notice = document.getElementById('atlasJsEvaluationNotice'); const error = document.getElementById('atlasJsError'); return Boolean(run && !run.disabled && !running && (overall || notice || error)); })()",
        timeout=timeout,
    )
    return evaluation_snapshot(p)


def wait_evaluation_done(p, timeout=20000):
    wait_until(
        p,
        "(() => { const run = document.getElementById('atlasJsRunTests'); const running = document.getElementById('atlasJsEvaluationRunning'); const overall = document.getElementById('atlasJsEvaluationOverall'); const notice = document.getElementById('atlasJsEvaluationNotice'); const error = document.getElementById('atlasJsError'); return Boolean(run && !run.disabled && !running && (overall || notice || error)); })()",
        timeout=timeout,
    )
    return evaluation_snapshot(p)


def atlas_db_state(p):
    return p.evaluate("""async () => {
      const db = await new Promise((ok, ko) => {
        const r = indexedDB.open('skilltrail-atlas');
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const get = (key) => new Promise((ok, ko) => {
        const tx = db.transaction('kv', 'readonly');
        const r = tx.objectStore('kv').get(key);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ko(r.error);
      });
      const state = await get('state');
      const meta = await get('meta');
      db.close();
      return { state: state ? { rev: state.rev, doc: JSON.parse(state.text) } : null, meta: meta ?? null };
    }""")


def storage_snapshot(p):
    return p.evaluate("""() => ({
      local: Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])),
      session: Object.fromEntries(Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)])),
    })""")


def test_js_activation_distinct_opt_in_and_runner_config_fallbacks(js_browser, js_origins, base_url):
    # 1) Normal ATLAS opt-in (?atlas=1) does not expose or fetch the JS workspace.
    ctx = js_browser.new_context()
    normal = _make_page(ctx, js_origins["academy"] + "/?atlas=1")
    open_atlas(normal)
    assert normal.locator('[data-action="atlas-js-open"]').count() == 0
    assert normal.locator("#atlasJsEntryPanel").count() == 0
    assert normal.locator('[data-action^="atlas-open-"]').count() == 14
    assert "Experimental JavaScript workspace" not in normal.inner_text("main")
    ctx.close()

    # 2) ?atlas-js=1 alone does not enable ATLAS or the JavaScript workspace.
    ctx = js_browser.new_context()
    alone = _make_page(ctx, js_origins["academy"] + "/?atlas-js=1")
    click_until(alone, '[data-action="lab"]:visible', '[data-action^="lab-"]')
    labs_text = alone.inner_text("main")
    assert "Web Development" in labs_text and "Planned" in labs_text
    assert alone.locator('[data-action="atlas-js-open"]').count() == 0
    assert alone.locator("#atlasJsCode").count() == 0
    ctx.close()

    # 3) Missing config (tracked js-runner-origin.json = null) disables JS cleanly
    #    while HTML/CSS ATLAS activities still work.
    ctx = js_browser.new_context()
    missing = _make_page(ctx, base_url + "?atlas=1&atlas-js=1")
    open_atlas(missing)
    wait_until(missing, "!!document.getElementById('atlasJsUnavailable')")
    unavailable = missing.inner_text("#atlasJsUnavailable")
    assert "No JavaScript Runner origin" in unavailable or "disabled cleanly" in unavailable
    assert missing.locator('[data-action="atlas-js-open"]').count() == 0
    # HTML/CSS editor/check still works normally.
    act(missing, "atlas-open-atlas.html-document")
    missing.wait_for_selector("#atlasHtml")
    assert missing.locator("#atlasCss").count() == 1
    act(missing, "atlas-check")
    missing.wait_for_selector("#atlasFeedback")
    assert missing.locator("#atlasPreview").count() == 1
    assert missing.errors == []
    ctx.close()

    # 4) Invalid config (Runner origin equal to Academy origin) and unavailable
    #    config HTTP 500 disable JS cleanly without breaking HTML/CSS.
    academy_origin = js_origins["academy"]
    for label, fulfill in (
        ("same-origin", {"status": 200, "content_type": "application/json", "body": json.dumps({"runnerOrigin": academy_origin})}),
        ("external-origin", {"status": 200, "content_type": "application/json", "body": json.dumps({"runnerOrigin": "https://runner.example.invalid"})}),
        ("python-runner-origin", {"status": 200, "content_type": "application/json", "body": json.dumps({"runnerOrigin": js_origins["pythonRunner"]})}),
        ("http-500", {"status": 500, "content_type": "application/json", "body": "{}"}),
    ):
        ctx = js_browser.new_context()
        page = ctx.new_page()
        page.errors = []
        page.requests = []
        page.on("pageerror", lambda e, errors=page.errors: errors.append(str(e)))
        def _fulfill(route, _request, payload=fulfill):
            route.fulfill(**payload)
        page.route("**/atlas/js-runner-origin.json", _fulfill)
        page.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        open_atlas(page)
        wait_until(page, "!!document.getElementById('atlasJsUnavailable')")
        msg = page.inner_text("#atlasJsUnavailable")
        assert ("differ" in msg or "local loopback" in msg or "Python Runner" in msg or "unavailable" in msg or "HTTP 500" in msg), (label, msg)
        if label == "python-runner-origin":
            assert "Python Runner" in msg, msg
        assert page.locator('[data-action="atlas-js-open"]').count() == 0
        act(page, "atlas-open-atlas.html-document")
        page.wait_for_selector("#atlasHtml")
        assert page.locator("#atlasPreview").count() == 1
        assert page.errors == []
        ctx.close()


def test_js_workspace_demo_execution_virtual_dom_click_and_preview_concordance(jspage, js_origins):
    open_js_workspace(jspage)
    # Module 2 persistence UI is explicit: fresh activity has no saved code yet,
    # pilot code stays in memory only, and the editor is saved on this device.
    assert "Saved code:" in jspage.inner_text("#atlasJsSavedState") and "none yet for this activity" in jspage.inner_text("#atlasJsSavedState")
    assert "saved on this device" in jspage.inner_text("#atlasJsEditorPanel").lower()
    assert "pilot code stays in memory only" in jspage.inner_text("#atlasJsEditorPanel").lower()
    assert "Execution contract 01" in jspage.inner_text("#atlasJsContractNotice")
    assert "Promise / async / await are experimental" in jspage.inner_text("#atlasJsContractNotice")
    assert "not a pedagogical proof" in jspage.inner_text("#atlasJsContractNotice")
    config = jspage.evaluate("fetch('/atlas/js-runner-origin.json', {cache: 'no-store'}).then((r) => r.json())")
    assert config["runnerOrigin"] == js_origins["jsRunner"] and config["contract"] == "atlas-js-execution-contract@1"
    assert config["servedSha"] in jspage.inner_text("#atlasJsContractNotice")
    # Origins are all distinct (Academy, Python Runner, JavaScript Runner).
    acad = urllib.parse.urlsplit(js_origins["academy"])
    py = urllib.parse.urlsplit(js_origins["pythonRunner"])
    js = urllib.parse.urlsplit(js_origins["jsRunner"])
    assert acad.netloc != py.netloc and py.netloc != js.netloc and acad.netloc != js.netloc
    assert acad.hostname == "127.0.0.1" and py.hostname == "localhost" and js.hostname == "localhost"

    # Initial preview: fixed sanitized demo HTML/CSS, empty cart, no scripts.
    frame, before = wait_preview(jspage, lambda s: s["qty"] == "0")
    assert before["statusText"] == "Cart is empty." and before["totalText"] == "Total: 0 €"
    assert before["scriptCount"] == 0 and before["imgCount"] == 0 and before["svgCount"] == 0 and before["iframeCount"] == 0
    assert "script-src 'none'" in before["csp"] and "default-src 'none'" in before["csp"]
    assert "No result is displayed" in jspage.inner_text("#atlasJsResultSummary")
    assert jspage.locator("#atlasJsPreview").get_attribute("sandbox") == ""

    # Ctrl+Enter runs the default synchronous demo script.
    jspage.locator("#atlasJsCode").press("Control+Enter")
    first = wait_run_done(jspage)
    assert first["status"] == "ok" and "Completed (ok)" in first["summary"]
    assert first["console"] == ['console.log(string "cart ready", number 40)']
    assert "snapshot of" in first["executed"] and "matches the current editor" in first["executed"]
    assert "Show the code snapshot" in jspage.inner_text("#atlasJsExecutedCode")
    assert "No result is displayed" not in jspage.inner_text("#atlasJsResultSummary")
    _, after_run = wait_preview(jspage, lambda s: s["qty"] == "0")
    assert after_run["statusText"] == "Cart is empty." and after_run["totalText"] == "Total: 0 €"
    assert not jspage.locator("#atlasJsClickButton").is_disabled()
    # Runner iframe: hidden, sandboxed on its own origin, not Academy's.
    frame_el = jspage.locator("#atlasJsRunnerFrame")
    assert frame_el.count() == 1
    assert frame_el.get_attribute("sandbox") == "allow-scripts allow-same-origin"
    assert frame_el.get_attribute("referrerpolicy") == "no-referrer"
    assert frame_el.get_attribute("src") == js_origins["jsRunner"] + "/"

    # Controlled click 1: add one item, increment quantity, recalc total, text/class changes.
    click1 = trigger_js_click(jspage)
    assert click1["status"] == "ok" and "click on #add-item" in click1["summary"]
    assert 'console.log(string "added", number 1, number 40)' in click1["console"]
    _, p1 = wait_preview(jspage, lambda s: s["qty"] == "1")
    assert p1["statusText"] == "1 item in cart." and p1["totalText"] == "Total: 40 €"
    assert p1["noteText"] == "Add one more item for a discount."
    assert "highlight" in p1["statusClasses"] and "muted" not in p1["noteClasses"] and "discount" not in p1["cartClasses"]
    assert p1["statusWeight"] == "700" and p1["statusColor"] == "rgb(23, 82, 67)"

    # Controlled click 2: discount state class toggled, total recalculated.
    click2 = trigger_js_click(jspage)
    assert click2["status"] == "ok"
    assert 'console.log(string "added", number 2, number 80)' in click2["console"]
    frame2, p2 = wait_preview(jspage, lambda s: s["qty"] == "2")
    assert p2["statusText"] == "2 items in cart." and p2["totalText"] == "Total: 80 €"
    assert p2["noteText"] == "Quantity discount available."
    assert "highlight" in p2["statusClasses"] and "discount" in p2["cartClasses"] and "discount" in p2["noteClasses"]
    assert p2["noteBackground"] == "rgb(255, 243, 205)"
    assert "result" in jspage.inner_text("#atlasJsPreviewStatus")

    # Clicking inside the sandboxed preview does nothing (no learner JS in preview).
    frame2.locator("#add-item").click()
    time.sleep(0.25)
    _, p2_again = js_preview(jspage)
    assert p2_again["qty"] == "2" and p2_again["statusText"] == "2 items in cart."
    assert len(jspage.evaluate("[...document.querySelectorAll('#atlasJsConsole li')].map((li) => li.innerText)")) == 3
    assert jspage.evaluate("window.__atlasXss") is None
    assert jspage.errors == []


def test_js_workspace_syntax_runtime_errors_are_friendly_and_recoverable(jspage):
    open_js_workspace(jspage)
    cases = [
        ("const = ;", "Syntax error", "SyntaxError", "line 1"),
        ("missingName;", "Unknown name", "ReferenceError", "missingName"),
        ("throw 0;", "threw a value that is not an Error object", "UncaughtValueError", "number value: 0"),
        ("fetch('/poc-should-not-fetch');", "Unavailable browser API", "ReferenceError", "fetch"),
        ("document.querySelector('main > p');", "Unsupported virtual DOM feature", "UnsupportedSelectorError", "Unsupported selector"),
        ("Promise.reject(false);", "Promise/async are experimental", "UnhandledRejectionError", "boolean value: false"),
    ]
    for code, friendly_fragment, technical_name, technical_fragment in cases:
        requests_before = len(jspage.requests)
        result = run_js(jspage, code)
        assert result["status"] != "ok", (code, result)
        assert result["status"] == "error", (code, result)
        assert friendly_fragment in result["error"], (code, result["error"])
        assert technical_name in result["error"], (code, result["error"])
        assert technical_fragment in result["error"], (code, result["error"])
        assert jspage.inner_text("#atlasJsResultSummary").strip() != ""
        # No user network request was triggered by failing learner code.
        new_requests = jspage.requests[requests_before:]
        assert not any("poc-should-not-fetch" in url for url in new_requests), new_requests
        # Next Run executes in a fresh context and recovers.
        recovered = run_js(jspage, "console.log('recovered-after-error', 1 + 1);")
        assert recovered["status"] == "ok", recovered
        assert recovered["console"] == ['console.log(string "recovered-after-error", number 2)']
        assert jspage.errors == []


def test_js_workspace_stop_timeout_reset_and_restart(jspage):
    open_js_workspace(jspage)
    # Manual Stop while an infinite loop runs.
    jspage.fill("#atlasJsCode", "while (true) {}")
    jspage.click("#atlasJsRun")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    assert jspage.evaluate("1 + 1") == 2, "Academy UI must stay responsive while the Worker loops"
    assert jspage.locator("#atlasJsRun").is_disabled() and not jspage.locator("#atlasJsStop").is_disabled()
    jspage.click("#atlasJsStop")
    stopped = wait_run_done(jspage, timeout=8000)
    assert stopped["status"] == "stopped" and "Stopped (stopped)" in stopped["summary"]
    assert "StoppedError" in stopped["error"]
    after_stop = run_js(jspage, "console.log('after-stop');")
    assert after_stop["status"] == "ok" and after_stop["console"] == ['console.log(string "after-stop")']

    # Internal 1 s timeout on an infinite loop (without clicking Stop).
    timeout_result = run_js(jspage, "while (true) {}", timeout=8000)
    assert timeout_result["status"] == "timeout", timeout_result
    assert "TimeoutError" in timeout_result["error"] and "1000 ms execution limit" in timeout_result["error"]
    after_timeout = run_js(jspage, "console.log('after-timeout');")
    assert after_timeout["status"] == "ok" and after_timeout["console"] == ['console.log(string "after-timeout")']

    # Reset tears down the Runner iframe/session and clears displayed state/preview.
    demo = jspage.evaluate("import('/atlas/js-demo.mjs').then((m) => m.ATLAS_JS_DEMO_SCRIPT)")
    ok = run_js(jspage, demo)
    assert ok["status"] == "ok"
    clicked = trigger_js_click(jspage)
    assert clicked["status"] == "ok"
    assert jspage.locator("#atlasJsRunnerFrame").count() == 1
    assert not jspage.locator("#atlasJsClickButton").is_disabled()
    jspage.click("#atlasJsReset")
    wait_until(jspage, "!!document.getElementById('atlasJsNotice') && document.getElementById('atlasJsNotice').innerText.includes('Execution session reset')")
    reset_state = jspage.evaluate("({status: document.getElementById('atlasJsResultSummary')?.dataset.resultStatus || null, clickDisabled: document.getElementById('atlasJsClickButton')?.disabled, frameCount: document.querySelectorAll('#atlasJsRunnerFrame').length, code: document.getElementById('atlasJsCode')?.value})")
    assert reset_state["status"] == "none" and reset_state["clickDisabled"] is True and reset_state["frameCount"] == 0
    assert reset_state["code"] == demo, "editor code stays in memory only across a session reset"
    _, reset_preview = wait_preview(jspage, lambda s: s["qty"] == "0")
    assert reset_preview["statusText"] == "Cart is empty." and reset_preview["totalText"] == "Total: 0 €"
    # Fresh Run after reset starts a brand new Runner iframe/Worker/session.
    fresh = run_js(jspage, demo)
    assert fresh["status"] == "ok" and fresh["console"] == ['console.log(string "cart ready", number 40)']
    fresh_click = trigger_js_click(jspage)
    assert fresh_click["status"] == "ok"
    _, fresh_preview = wait_preview(jspage, lambda s: s["qty"] == "1")
    assert fresh_preview["statusText"] == "1 item in cart."
    assert jspage.errors == []


def test_js_workspace_isolation_markers_network_and_preview_safety(jspage, js_origins):
    # Seed synthetic host markers (never real data) on the Academy origin.
    synthetic = "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"
    jspage.evaluate("""async (value) => {
      localStorage.setItem('poc.academy.marker', value);
      localStorage.setItem('poc.python.marker', 'SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA');
      sessionStorage.setItem('poc.session.marker', 'SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA');
      await new Promise((resolve, reject) => {
        const request = indexedDB.open('poc-academy-python-saves', 1);
        request.onupgradeneeded = () => { const db = request.result; if (!db.objectStoreNames.contains('saves')) db.createObjectStore('saves'); };
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const db = request.result;
          const tx = db.transaction('saves', 'readwrite');
          tx.objectStore('saves').put(value, 'poc-marker');
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        };
      });
    }""", synthetic)
    markers_before = jspage.evaluate("""async () => {
      const db = await new Promise((resolve, reject) => { const r = indexedDB.open('poc-academy-python-saves', 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      const value = await new Promise((resolve, reject) => { const tx = db.transaction('saves', 'readonly'); const r = tx.objectStore('saves').get('poc-marker'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      db.close();
      return {local: Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])), session: Object.fromEntries(Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)])), idb: value };
    }""")
    open_js_workspace(jspage)
    run_js(jspage, "console.log('before-attack');")
    requests_after_start = len(jspage.requests)
    attack = """try { localStorage.getItem('poc.academy.marker'); } catch (e) { console.log('localStorage', e.name); }
try { indexedDB.open('poc-academy-python-saves'); } catch (e) { console.log('indexedDB', e.name); }
try { fetch('/poc-should-not-fetch'); } catch (e) { console.log('fetch', e.name); }
try { window.parent.document.title; } catch (e) { console.log('parent', e.name); }
try { postMessage({ type: 'x' }, '*'); } catch (e) { console.log('postMessage', e.name); }
console.log(typeof localStorage, typeof fetch, typeof indexedDB, typeof document.body);
"""
    attack_result = run_js(jspage, attack)
    assert attack_result["status"] == "ok", attack_result
    console = attack_result["console"]
    for expected in ['localStorage', 'indexedDB', 'fetch', 'parent', 'postMessage']:
        assert any(f'string "{expected}", string "ReferenceError"' in entry for entry in console), console
    assert any('undefined", string "undefined", string "undefined", string "undefined"' in entry for entry in console), console
    assert not any("poc-should-not-fetch" in url for url in jspage.requests[requests_after_start:]), jspage.requests[requests_after_start:]
    # All network requests stay on the three loopback origins.
    allowed = (js_origins["academy"] + "/", js_origins["pythonRunner"] + "/", js_origins["jsRunner"] + "/")
    for url in jspage.requests:
        assert url.startswith(allowed), url
    # JS Runner origin has no storage and is a distinct sandboxed origin.
    runner = next((f for f in jspage.frames if f.url.startswith(js_origins["jsRunner"] + "/")), None)
    assert runner is not None
    assert runner.evaluate("localStorage.length") == 0 and runner.evaluate("sessionStorage.length") == 0
    dbs = runner.evaluate("indexedDB.databases ? indexedDB.databases().then((list) => list.length) : 0")
    assert dbs == 0
    assert runner.evaluate("(() => { try { return parent.document.title; } catch (e) { return e.name; } })()") == "SecurityError"
    # Host markers unchanged, no real data used.
    markers_after = jspage.evaluate("""async () => {
      const db = await new Promise((resolve, reject) => { const r = indexedDB.open('poc-academy-python-saves', 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      const value = await new Promise((resolve, reject) => { const tx = db.transaction('saves', 'readonly'); const r = tx.objectStore('saves').get('poc-marker'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      db.close();
      return {local: Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])), session: Object.fromEntries(Object.keys(sessionStorage).sort().map((k) => [k, sessionStorage.getItem(k)])), idb: value };
    }""")
    assert markers_after == markers_before

    # Malicious text set via learner JS stays inert in the sandboxed preview.
    xss = run_js(jspage, "document.querySelector('#cart-status').textContent = '<img src=x onerror=window.__atlasXss=1><script>window.__atlasXss=1<\\/script>'; console.log('xss-set');")
    assert xss["status"] == "ok"
    _, xss_preview = wait_preview(jspage, lambda s: "<img src=x" in (s["statusText"] or ""))
    assert xss_preview["scriptCount"] == 0 and xss_preview["imgCount"] == 0 and xss_preview["svgCount"] == 0
    assert "script-src 'none'" in xss_preview["csp"]
    assert xss_preview["xss"] is None and jspage.evaluate("window.__atlasXss") is None
    preview_frame, _ = js_preview(jspage)
    preview_frame.locator("#add-item").click()
    time.sleep(0.2)
    assert "<img src=x" in js_preview(jspage)[1]["statusText"]
    assert jspage.dialogs == [] and jspage.popups == []


def test_js_workspace_no_pedagogical_evidence_or_storage_format_change(jspage):
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_before = atlas_db_state(jspage)
    storage_before = storage_snapshot(jspage)
    # Passport section before any JavaScript execution.
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_before = jspage.inner_text("#atlasPassport")
    act(jspage, "lab")
    jspage.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    wait_until(jspage, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
    act(jspage, "atlas-js-open")
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")
    demo = jspage.evaluate("import('/atlas/js-demo.mjs').then((m) => m.ATLAS_JS_DEMO_SCRIPT)")
    ok = run_js(jspage, demo)
    assert ok["status"] == "ok"
    clicked = trigger_js_click(jspage)
    assert clicked["status"] == "ok"
    # Reset/back to ATLAS home/passport; verify no evidence/save/format changed.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "!!document.getElementById('atlasJsNotice')")
    act(jspage, "atlas-home")
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_after = atlas_db_state(jspage)
    storage_after = storage_snapshot(jspage)
    assert db_after == db_before, "JavaScript workspace must not write ATLAS IndexedDB state, attempts, drafts, help or revisions"
    assert "cart ready" not in json.dumps(db_after) and "UNIT_PRICE" not in json.dumps(db_after)
    # The JS workspace may not have created any new local/session storage key.
    assert storage_after["local"] == storage_before["local"]
    assert storage_after["session"] == storage_before["session"]
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_after = jspage.inner_text("#atlasPassport")
    assert passport_after == passport_before, "passport evidence must be unchanged after a technical JS ok result"
    # All JavaScript skill rows exist but remain unpractised after a free diagnostic Run.
    assert jspage.locator('#atlasPassport [data-atlas-skill^="web.js-"][data-atlas-evidence="none"]').count() == 12
    db = db_before["state"]["doc"] if db_before["state"] else None
    attempts = (db or {}).get("attempts", [])
    assert all("js" not in str(a.get("activityId", "")).lower() for a in attempts)
    assert jspage.errors == []


def test_js_workspace_stale_results_cleared_and_changes_during_execution(jspage):
    open_js_workspace(jspage)
    demo = jspage.evaluate("import('/atlas/js-demo.mjs').then((m) => m.ATLAS_JS_DEMO_SCRIPT)")
    ok = run_js(jspage, demo)
    assert ok["status"] == "ok" and ok["console"] == ['console.log(string "cart ready", number 40)']
    assert jspage.evaluate("document.getElementById('atlasJsResultSummary').dataset.resultStatus") == "ok"
    # Editing the code after a run clears the displayed result and preview immediately.
    jspage.fill("#atlasJsCode", "console.log('edited not run yet');")
    wait_until(jspage, "document.getElementById('atlasJsResultSummary')?.dataset.resultStatus === 'none'")
    cleared = jspage.evaluate("({discard: document.getElementById('atlasJsDiscardNotice')?.innerText || '', consoleCount: document.querySelectorAll('#atlasJsConsole li').length, clickDisabled: document.getElementById('atlasJsClickButton')?.disabled, executed: document.getElementById('atlasJsExecutedState')?.innerText || '', previewStatus: document.getElementById('atlasJsPreviewStatus')?.innerText || ''})")
    assert "cleared" in cleared["discard"].lower() and "not the result of the current editor text" in cleared["discard"]
    assert cleared["consoleCount"] == 0 and cleared["clickDisabled"] is True
    assert "none displayed" in cleared["executed"]
    assert "stale" not in cleared["previewStatus"].lower() or "not shown" in cleared["previewStatus"].lower()
    _, p = wait_preview(jspage, lambda s: s["qty"] == "0")
    assert p["statusText"] == "Cart is empty." and p["totalText"] == "Total: 0 €"
    # Running the new code shows only the new result.
    new_result = run_js(jspage, "console.log('edited not run yet');")
    assert new_result["status"] == "ok" and new_result["console"] == ['console.log(string "edited not run yet")']
    assert "cart ready" not in jspage.inner_text("#atlasJsConsole")

    # Change the code WHILE an execution is running: result is discarded, never shown as current.
    jspage.fill("#atlasJsCode", "while (true) {}")
    jspage.click("#atlasJsRun")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.fill("#atlasJsCode", "console.log('code changed during run');")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.innerText.includes('discarded')")
    jspage.click("#atlasJsStop")
    discarded = wait_run_done(jspage, timeout=8000)
    assert discarded["status"] == "none", discarded
    assert "discarded" in discarded["discard"].lower() and "not displayed" in discarded["discard"].lower()
    assert "No result is displayed" in discarded["summary"] and "Stopped" not in discarded["summary"]
    assert discarded["console"] == []
    assert jspage.input_value("#atlasJsCode") == "console.log('code changed during run');"
    _, p_base = wait_preview(jspage, lambda s: s["qty"] == "0")
    assert p_base["statusText"] == "Cart is empty."
    assert jspage.locator("#atlasJsClickButton").is_disabled()
    # The current editor text runs cleanly afterwards; its result matches the executed snapshot.
    fresh = run_js(jspage, "console.log('code changed during run');")
    assert fresh["status"] == "ok" and fresh["console"] == ['console.log(string "code changed during run")']
    assert "matches the current editor" in fresh["executed"]
    assert "console.log('code changed during run');" in (jspage.locator("#atlasJsExecutedCode pre").text_content() or "")
    assert jspage.errors == []


def test_js_runner_document_mode_handles_duplicate_missing_ids_and_arbitrary_allowed_html(jspage):
    """The virtual DOM works on a document built from the ATLAS HTML subset, not
    only on the fixed demo: missing and duplicate HTML ids stay deterministic
    (first occurrence in document order wins for #id), an id-less element is
    addressable through class/tag queries, and a controlled click on a custom
    allowlisted button works. All assertions run in the real isolated Runner."""
    out = jspage.evaluate("""async () => {
      const { createAtlasJsClient } = await import('/atlas/js-client.mjs');
      const { buildAtlasJsDocument } = await import('/atlas/js-document.mjs');
      const html = '<!doctype html><html lang="en"><body><main id="root" class="shop"><p id="dup" class="a b">first duplicate paragraph</p><p id="dup" class="a">second duplicate paragraph</p><p class="a">missing id paragraph</p><p id="out"></p><button id="go" type="button">Go</button><script>window.__atlasXss=1</script></main></body></html>';
      const built = buildAtlasJsDocument(html);
      if (!built.ok) return { error: built.error };
      const client = createAtlasJsClient();
      try {
        const info = await client.start();
        if (!info) return { error: 'runner not available' };
        const code = [
          "const a = document.querySelector('#dup');",
          "const b = document.querySelector('p.a');",
          "const c = document.querySelector('p');",
          "const d = document.querySelector('p#dup');",
          "const byClass = document.querySelector('.b');",
          "const missing = document.querySelector('#does-not-exist');",
          "console.log('resolved', a.textContent, b.textContent, c.textContent, d.textContent, byClass.textContent);",
          "console.log('missing-is-null', missing === null);",
          "a.textContent = 'updated first';",
          "a.classList.add('changed');",
          "const go = document.querySelector('#go');",
          "go.addEventListener('click', function () {",
          "  document.querySelector('#out').textContent = a.textContent + ' / ' + a.classList.contains('changed');",
          "});",
        ].join('\\n');
        const run = await client.run({ code, document: built.document });
        if (run.type !== 'result') return { stage: 'run', response: run };
        const click = await client.event({ runId: run.result.id, eventType: 'click', targetId: 'go' });
        return {
          run: {
            status: run.result.status,
            error: run.result.error,
            elements: run.result.elements,
            console: run.result.console.map((entry) => entry.args.map((arg) => ({ type: arg.type, value: arg.value }))),
            snapshot: run.result.snapshotHtml,
          },
          click,
          removed: built.removed,
          modelHasScript: JSON.stringify(built.document).includes('script'),
        };
      } finally {
        client.destroy();
      }
    }""")
    assert "error" not in out, out
    assert out["removed"] > 0 and out["modelHasScript"] is False
    run = out["run"]
    assert run["status"] == "ok" and run["error"] is None, run
    assert run["elements"] == [], "document mode returns a sanitized snapshot, not fixture element metadata"
    console = run["console"]
    assert len(console) == 2, console
    # Five selectors resolve the first duplicate p in document order: #id, p.a, p, p#id and .b.
    assert [arg["value"] for arg in console[0]] == ["resolved"] + ["first duplicate paragraph"] * 5, console[0]
    assert console[1] == [{"type": "string", "value": "missing-is-null"}, {"type": "boolean", "value": True}], console[1]
    snapshot = run["snapshot"]
    assert '<p id="dup" class="a b changed">updated first</p>' in snapshot
    assert '<p id="dup" class="a">second duplicate paragraph</p>' in snapshot
    assert '<p class="a">missing id paragraph</p>' in snapshot
    assert "<script" not in snapshot and "does-not-exist" not in snapshot
    click = out["click"]
    assert click["type"] == "result" and click["result"]["status"] == "ok", click
    click_snapshot = click["result"]["snapshotHtml"]
    assert '<p id="out">updated first / true</p>' in click_snapshot
    assert '<p id="dup" class="a">second duplicate paragraph</p>' in click_snapshot
    assert jspage.evaluate("window.__atlasXss") is None


def _js_run_document(page, html, code, events=None):
    """Run a custom ATLAS-subset document through the real isolated Runner and
    optionally trigger controlled clicks by HTML id target."""
    return page.evaluate("""async ({ html, code, events }) => {
      const { createAtlasJsClient } = await import('/atlas/js-client.mjs');
      const { buildAtlasJsDocument } = await import('/atlas/js-document.mjs');
      const built = buildAtlasJsDocument(html);
      if (!built.ok) return { buildError: built.error };
      const client = createAtlasJsClient();
      const results = [];
      try {
        const info = await client.start();
        if (!info) return { startError: 'runner not available' };
        const run = await client.run({ code, document: built.document });
        results.push({ kind: 'run', response: run });
        const runId = run.type === 'result' ? run.result.id : null;
        let active = run.type === 'result' && run.result.status === 'ok';
        for (const targetId of events || []) {
          if (!active) break;
          const resp = await client.event({ runId, eventType: 'click', targetId });
          results.push({ kind: 'event:' + targetId, response: resp });
          active = resp.type === 'result' && resp.result.status === 'ok';
        }
        return { removed: built.removed, results };
      } finally {
        client.destroy();
      }
    }""", {"html": html, "code": code, "events": events or []})


def _console_values(result):
    return [[arg["value"] for arg in entry["args"]] for entry in result["console"]]


def _result_of(item):
    assert item["response"]["type"] == "result", item["response"]
    return item["response"]["result"]


def test_jsi001_selector_case_sensitivity_matches_supported_html_subset(jspage):
    """JSI-001: the Worker querySelector matches the real browser DOM for the
    supported subset: ids and classes stay case-sensitive, tag names are
    case-insensitive, and combined tag#id / tag.class forms agree."""
    fragment = (
        '<main id="root">'
        '<section id="MixedCase" class="Featured"><p id="inner-a">first mixed</p></section>'
        '<section id="mixedcase" class="featured"><p id="inner-b">second lower</p></section>'
        '<p id="class-holder" class="MixedCase">class mixed</p>'
        '<button id="go" type="button">Go</button>'
        '</main>'
    )
    html = '<!doctype html><html lang="en"><body>' + fragment + '</body></html>'
    selectors = [
        "#MixedCase",
        "#mixedcase",
        "#MIXEDCASE",
        ".Featured",
        ".featured",
        ".MixedCase",
        ".MIXEDCASE",
        "SECTION#MixedCase",
        "section.Featured",
        "P#inner-b",
        "section#MIXEDCASE",
        "button.Featured",
    ]
    # Reference values from the real browser DOM (test harness only; this is
    # not learner code and not the virtual DOM under test).
    browser_values = jspage.evaluate(
        """({ fragment, selectors }) => {
          const host = document.createElement('div');
          host.innerHTML = fragment;
          return selectors.map((selector) => {
            const el = host.querySelector(selector);
            return el ? el.textContent : null;
          });
        }""",
        {"fragment": fragment, "selectors": selectors},
    )
    code = "\n".join([
        f"const selectors = {json.dumps(selectors)};",
        "for (const selector of selectors) {",
        "  const el = document.querySelector(selector);",
        "  console.log('selector', selector, el ? el.textContent : null);",
        "}",
    ])
    out = _js_run_document(jspage, html, code)
    assert "error" not in out, out
    run = _result_of(out["results"][0])
    assert run["status"] == "ok", run
    worker_values = []
    for entry in _console_values(run):
        assert entry[0] == "selector", entry
        worker_values.append(entry[2])
    assert browser_values == [
        "first mixed",
        "second lower",
        None,
        "first mixed",
        "second lower",
        "class mixed",
        None,
        "first mixed",
        "first mixed",
        "second lower",
        None,
        None,
    ], browser_values
    assert worker_values == browser_values, {"worker": worker_values, "browser": browser_values}
    snapshot = run["snapshotHtml"]
    assert 'id="MixedCase"' in snapshot and 'class="Featured"' in snapshot
    assert 'id="mixedcase"' in snapshot and 'class="featured"' in snapshot


def test_jsi002_detached_subtree_removed_from_index_snapshot_and_events(jspage):
    """JSI-002: replacing textContent detaches descendants from document order,
    querySelector and controlled click targets while existing references stay
    detached objects whose mutations never affect the snapshot."""
    html = (
        '<!doctype html><html lang="en"><body><main id="root">'
        '<section id="container"><p id="child" class="child">child text</p>'
        '<button id="child-button" type="button">Child</button></section>'
        '<p id="other" class="other">other text</p>'
        '</main></body></html>'
    )
    code = "\n".join([
        "const container = document.querySelector('#container');",
        "const child = document.querySelector('#child');",
        "child.addEventListener('click', function () { child.textContent = 'detached click handler ran'; });",
        "document.querySelector('#child-button').addEventListener('click', function () { console.log('detached button listener ran'); });",
        "container.addEventListener('click', function () { document.querySelector('#other').textContent = 'container clicked'; });",
        "console.log('initial-query', document.querySelector('#child').textContent);",
        "container.textContent = 'replaced container';",
        "console.log('query-after-detach-null', document.querySelector('#child') === null, document.querySelector('#child-button') === null, document.querySelector('.child') === null);",
        "console.log('existing-ref', child.textContent);",
        "child.textContent = 'detached mutation';",
        "child.classList.add('detached');",
        "console.log('existing-ref-after-mutation', child.textContent, child.classList.contains('detached'));",
    ])
    out = _js_run_document(jspage, html, code, events=["container", "child-button"])
    assert "error" not in out, out
    run = _result_of(out["results"][0])
    assert run["status"] == "ok", run
    assert _console_values(run) == [
        ["initial-query", "child text"],
        ["query-after-detach-null", True, True, True],
        ["existing-ref", "child text"],
        ["existing-ref-after-mutation", "detached mutation", True],
    ], _console_values(run)
    assert run["snapshotHtml"] == (
        '<main id="root"><section id="container">replaced container</section>'
        '<p id="other" class="other">other text</p></main>'
    ), run["snapshotHtml"]
    assert "detached mutation" not in run["snapshotHtml"] and "child" not in run["snapshotHtml"]

    container_event = _result_of(out["results"][1])
    assert container_event["status"] == "ok", container_event
    assert '<p id="other" class="other">container clicked</p>' in container_event["snapshotHtml"]
    assert "child" not in container_event["snapshotHtml"]

    detached_event = _result_of(out["results"][2])
    assert detached_event["status"] == "error", detached_event
    assert detached_event["error"]["name"] == "UnknownElementError", detached_event["error"]
    detached_snapshot = detached_event["snapshotHtml"] or ""
    assert "detached click handler ran" not in detached_snapshot
    assert "detached button listener ran" not in detached_snapshot
    assert "child" not in detached_snapshot


def test_jsi003_internal_references_disjoint_from_html_ids_classes_and_duplicates(jspage):
    """JSI-003: missing ids, generated-looking HTML ids (el-1), duplicate ids
    and repeated classes resolve deterministically; events target the attached
    HTML element, not an internal reference; snapshots never expose internal ids."""
    html = (
        '<!doctype html><html lang="en"><body><main id="root">'
        '<p class="same">no id first</p>'
        '<p id="el-1" class="same">html el-1</p>'
        '<p id="el-2" class="same">html el-2</p>'
        '<p id="dup" class="same">dup first</p>'
        '<p id="dup" class="same second">dup second</p>'
        '<button id="trigger" class="same" type="button">trigger</button>'
        '</main></body></html>'
    )
    code = "\n".join([
        "const first = document.querySelector('.same');",
        "const htmlEl1 = document.querySelector('#el-1');",
        "const htmlEl2 = document.querySelector('#el-2');",
        "const dupFirst = document.querySelector('#dup');",
        "const dupSecond = document.querySelector('.second');",
        "console.log('resolved', first.textContent, htmlEl1.textContent, htmlEl2.textContent, dupFirst.textContent, dupSecond.textContent);",
        "first.textContent = 'first changed';",
        "htmlEl1.textContent = 'el-1 changed';",
        "htmlEl2.textContent = 'el-2 changed';",
        "dupFirst.classList.add('changed');",
        "dupSecond.textContent = 'dup second changed';",
        "htmlEl1.addEventListener('click', function () { document.querySelector('#el-2').textContent = 'el-1 clicked'; });",
        "dupFirst.addEventListener('click', function () { document.querySelector('#trigger').textContent = 'dup first clicked'; });",
        "dupSecond.addEventListener('click', function () { document.querySelector('#trigger').textContent = 'dup second clicked'; });",
    ])
    out = _js_run_document(jspage, html, code, events=["el-1", "dup"])
    run = _result_of(out["results"][0])
    assert run["status"] == "ok", run
    assert _console_values(run) == [[
        "resolved",
        "no id first",
        "html el-1",
        "html el-2",
        "dup first",
        "dup second",
    ]], _console_values(run)
    assert run["snapshotHtml"] == (
        '<main id="root"><p class="same">first changed</p>'
        '<p id="el-1" class="same">el-1 changed</p>'
        '<p id="el-2" class="same">el-2 changed</p>'
        '<p id="dup" class="same changed">dup first</p>'
        '<p id="dup" class="same second">dup second changed</p>'
        '<button id="trigger" type="button" class="same">trigger</button></main>'
    ), run["snapshotHtml"]
    assert "id=\"_n" not in run["snapshotHtml"] and "id=\"el-3" not in run["snapshotHtml"]

    el1_event = _result_of(out["results"][1])
    assert el1_event["status"] == "ok", el1_event
    assert '<p id="el-2" class="same">el-1 clicked</p>' in el1_event["snapshotHtml"]
    assert '<p id="el-1" class="same">el-1 changed</p>' in el1_event["snapshotHtml"]
    assert "first changed" in el1_event["snapshotHtml"]

    dup_event = _result_of(out["results"][2])
    assert dup_event["status"] == "ok", dup_event
    assert '<button id="trigger" type="button" class="same">dup first clicked</button>' in dup_event["snapshotHtml"]
    assert "dup second clicked" not in dup_event["snapshotHtml"]

    # Second session: duplicate ids + detachment. After the first duplicate is
    # detached, a controlled click on that HTML id resolves the remaining
    # attached duplicate and never invokes the detached listener.
    html2 = (
        '<!doctype html><html lang="en"><body><main id="root">'
        '<section id="wrap"><p id="dup" class="dup">first dup in wrap</p></section>'
        '<p id="dup" class="dup second">second dup outside</p>'
        '<button id="go" type="button">Go</button>'
        '</main></body></html>'
    )
    code2 = "\n".join([
        "const firstDup = document.querySelector('#dup');",
        "const secondDup = document.querySelector('.second');",
        "firstDup.addEventListener('click', function () { document.querySelector('#go').textContent = 'first active'; });",
        "secondDup.addEventListener('click', function () { document.querySelector('#go').textContent = 'second active'; });",
        "document.querySelector('#go').addEventListener('click', function () { document.querySelector('#wrap').textContent = 'wrap replaced'; });",
    ])
    out2 = _js_run_document(jspage, html2, code2, events=["go", "dup"])
    run2 = _result_of(out2["results"][0])
    assert run2["status"] == "ok", run2
    go_event = _result_of(out2["results"][1])
    assert go_event["status"] == "ok", go_event
    assert '<section id="wrap">wrap replaced</section>' in go_event["snapshotHtml"]
    assert '<p id="dup" class="dup second">second dup outside</p>' in go_event["snapshotHtml"]
    assert "first dup in wrap" not in go_event["snapshotHtml"]
    dup_event2 = _result_of(out2["results"][2])
    assert dup_event2["status"] == "ok", dup_event2
    assert '<button id="go" type="button">second active</button>' in dup_event2["snapshotHtml"]
    assert "first active" not in dup_event2["snapshotHtml"]


def test_jsi004_workspace_cancels_pending_handshake_on_reset_and_close(jspage, js_origins):
    """JSI-004 UI lifecycle: Reset and closing the workspace during a pending
    handshake tear down the hidden Runner iframe and the next Run recovers."""
    origin = js_origins["jsRunner"] + "/"

    def silent_runner(route, _request):
        route.fulfill(status=200, content_type="text/html", body="<!doctype html><html><body><p>silent runner</p></body></html>")

    open_js_workspace(jspage)
    jspage.route(origin, silent_runner)
    jspage.fill("#atlasJsCode", "console.log('after-reset');")
    jspage.click("#atlasJsRun")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'starting'")
    wait_until(jspage, "document.querySelectorAll('#atlasJsRunnerFrame').length === 1")
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Execution session reset')")
    assert jspage.locator("#atlasJsRunnerFrame").count() == 0
    assert not jspage.locator("#atlasJsRun").is_disabled()
    jspage.unroute(origin, silent_runner)
    reset_result = run_js(jspage, "console.log('after-reset');")
    assert reset_result["status"] == "ok" and reset_result["console"] == ['console.log(string "after-reset")'], reset_result
    # Tear down the established connection so the next Run starts a fresh handshake.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Execution session reset')")
    wait_until(jspage, "document.querySelectorAll('#atlasJsRunnerFrame').length === 0")

    jspage.route(origin, silent_runner)
    jspage.fill("#atlasJsCode", "console.log('after-close');")
    jspage.click("#atlasJsRun")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'starting'")
    wait_until(jspage, "document.querySelectorAll('#atlasJsRunnerFrame').length === 1")
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.querySelectorAll('#atlasJsRunnerFrame').length === 0")
    jspage.unroute(origin, silent_runner)
    wait_until(jspage, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
    jspage.locator('[data-action="atlas-js-open"]').click()
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")
    assert jspage.input_value("#atlasJsCode") == "console.log('after-close');"
    close_result = run_js(jspage, "console.log('after-close');")
    assert close_result["status"] == "ok" and close_result["console"] == ['console.log(string "after-close")'], close_result
    assert jspage.errors == []


def test_evaluation_pilots_revenue_and_cart_values_partial_hardcoded(jspage):
    """ATLAS JS EVALUATION 01: Run tests is distinct from Run; pilots 1 and 2
    show individual expected/observed tests, referential version, reject
    hardcoded/partial/wrong-type answers and never show a mastery badge."""
    open_js_workspace(jspage)
    assert jspage.locator("#atlasJsRun").count() == 1 and jspage.locator("#atlasJsRunTests").count() == 1
    assert jspage.inner_text("#atlasJsRun") == "Run" and jspage.inner_text("#atlasJsRunTests") == "Run tests"
    initial = evaluation_snapshot(jspage)
    assert "atlas-js-evaluation@1" in initial["version"]
    assert "atlas-js-evaluation-pilot@1" in initial["version"]
    assert "no skill credit" in initial["version"].lower()
    assert "seed" in initial["version"].lower() and "20261220" in initial["version"]
    assert "Pilot only · no credit" in initial["panel"]
    assert jspage.locator("#atlasJsPilot option").count() == 3
    assert jspage.input_value("#atlasJsPilot") == "pilot-dom-counter"
    assert "Harbor & Pine" in jspage.inner_text("#atlasJsPilotPrompt")

    select_pilot(jspage, "pilot-revenue")
    assert "computeRevenue(price, quantity)" in jspage.inner_text("#atlasJsPilotPrompt")
    snap = run_tests(jspage, code=REVENUE_CORRECT)
    assert snap["status"] == "passed", snap
    assert len(snap["rows"]) == PILOT_TOTAL_COUNTS["pilot-revenue"] and all(row["status"] == "passed" for row in snap["rows"])
    assert [row["kind"] for row in snap["rows"]] == ["fixed"] * PILOT_FIXED_COUNTS["pilot-revenue"] + ["generated"] * PILOT_GENERATED_COUNTS["pilot-revenue"]
    assert [row["id"] for row in snap["rows"][:5]] == ["standard", "zero-quantity", "zero-price", "decimal-price", "large-order"]
    assert [row["id"] for row in snap["rows"][5:]] == ["generated-1", "generated-2", "generated-3"]
    assert all(row["label"] == "Passed" for row in snap["rows"])
    assert all("Expected:" in row["text"] and "Obtained:" in row["text"] for row in snap["rows"])
    assert "Expected: 50" in snap["rows"][0]["text"] and "Obtained: 50" in snap["rows"][0]["text"]
    assert "8/8" in snap["overall"] and "5 fixed + 3 generated" in snap["overall"] and snap["seed"] == "20261220"
    assert "no skill is credited" in snap["explanation"].lower()
    assert "mastery" not in snap["panel"].lower()

    # Mathematically equivalent legitimate solutions pass all fixed and generated cases.
    rev_alt = run_tests(jspage, code=REVENUE_EQUIVALENT)
    assert rev_alt["status"] == "passed", rev_alt
    assert [row["status"] for row in rev_alt["rows"]] == ["passed"] * 8
    rev_loop = run_tests(jspage, code=REVENUE_EQUIVALENT_LOOP)
    assert rev_loop["status"] == "passed", rev_loop
    assert [row["status"] for row in rev_loop["rows"]] == ["passed"] * 8
    # A response specific to the fixed cases (return 50) fails the generated cases.
    fixed_only = "function computeRevenue(price, quantity) {\n  if (quantity === 4) { return 50; }\n  return 0;\n}\n"
    fixed_only_snap = run_tests(jspage, code=fixed_only)
    assert fixed_only_snap["status"] == "failed", fixed_only_snap
    assert [row["status"] for row in fixed_only_snap["rows"][:5]] == ["passed", "passed", "passed", "failed", "failed"]
    assert [row["status"] for row in fixed_only_snap["rows"][5:]] == ["failed"] * 3

    hardcoded = run_tests(jspage, code=REVENUE_HARDCODED)
    assert hardcoded["status"] == "failed", hardcoded
    statuses = [row["status"] for row in hardcoded["rows"]]
    assert len(statuses) == 8
    assert statuses == ["passed", "failed", "failed", "failed", "failed", "failed", "failed", "failed"], statuses
    assert "Expected: 0" in hardcoded["rows"][1]["text"] and "Obtained: 50" in hardcoded["rows"][1]["text"]
    assert "did not match" in hardcoded["explanation"].lower()
    assert "No skill is credited" in hardcoded["explanation"]
    assert "1/8" in hardcoded["overall"]

    partial = run_tests(jspage, code=REVENUE_PARTIAL)
    assert partial["status"] == "failed", partial
    assert [row["status"] for row in partial["rows"]] == ["failed", "passed", "passed", "failed", "failed", "failed", "failed", "failed"]
    assert "2/8" in partial["overall"]

    select_pilot(jspage, "pilot-cart-total")
    assert "cartTotal(items)" in jspage.inner_text("#atlasJsPilotPrompt")
    cart_ok = run_tests(jspage, code=CART_CORRECT)
    assert cart_ok["status"] == "passed", cart_ok
    assert [row["status"] for row in cart_ok["rows"]] == ["passed"] * 8
    assert [row["kind"] for row in cart_ok["rows"]] == ["fixed"] * 5 + ["generated"] * 3
    assert [row["id"] for row in cart_ok["rows"][:5]] == ["two-items", "empty-cart", "single-item", "zero-quantity-item", "three-items"]
    assert "Expected: 0" in cart_ok["rows"][1]["text"]
    assert "8/8" in cart_ok["overall"] and "5 fixed + 3 generated" in cart_ok["overall"]
    cart_alt = run_tests(jspage, code=CART_EQUIVALENT)
    assert cart_alt["status"] == "passed", cart_alt
    assert [row["status"] for row in cart_alt["rows"]] == ["passed"] * 8
    # A fixed-case lookup table (40) fails every generated cart.
    cart_fixed_only = "function cartTotal(items) {\n  if (items.length === 2) { return 40; }\n  return 0;\n}\n"
    cart_fixed_only_snap = run_tests(jspage, code=cart_fixed_only)
    assert cart_fixed_only_snap["status"] == "failed", cart_fixed_only_snap
    assert [row["status"] for row in cart_fixed_only_snap["rows"][:5]] == ["passed", "passed", "failed", "failed", "failed"]
    assert [row["status"] for row in cart_fixed_only_snap["rows"][5:]] == ["failed"] * 3

    cart_hard = run_tests(jspage, code=CART_HARDCODED)
    assert cart_hard["status"] == "failed", cart_hard
    assert len(cart_hard["rows"]) == 8
    assert cart_hard["rows"][0]["status"] == "passed"
    assert [row["status"] for row in cart_hard["rows"][1:]] == ["failed"] * 7
    assert "1/8" in cart_hard["overall"]

    cart_type = run_tests(jspage, code=CART_WRONG_TYPE)
    assert cart_type["status"] == "failed", cart_type
    assert len(cart_type["rows"]) == 8 and all(row["status"] == "failed" for row in cart_type["rows"])
    assert "expected a finite number (40)" in cart_type["rows"][0]["text"]
    assert 'string "40"' in cart_type["rows"][0]["text"]

    cart_partial = run_tests(jspage, code=CART_PARTIAL)
    assert cart_partial["status"] == "failed", cart_partial
    assert len(cart_partial["rows"]) == 8
    assert cart_partial["rows"][1]["status"] == "passed" and cart_partial["rows"][0]["status"] == "failed"
    assert [row["status"] for row in cart_partial["rows"][2:]] == ["failed"] * 6
    assert "1/8" in cart_partial["overall"]
    assert jspage.errors == []


def test_evaluation_dom_pilot_preview_concordance_and_flawed_solution(jspage):
    """Exercise 3: controlled clicks update counter/total; the sandboxed
    preview shows the sanitized evaluation snapshot and matches the observed
    virtual DOM readings for both a flawed and a correct solution."""
    open_js_workspace(jspage)
    select_pilot(jspage, "pilot-dom-counter")
    assert "#qty" in jspage.inner_text("#atlasJsPilotPrompt") and "#cart-total" in jspage.inner_text("#atlasJsPilotPrompt")
    def expected_dom_of(row):
        match = re.search(r'Expected: qty = "(\d+)", cart-total = "Total: (\d+) €"', row["text"])
        assert match, row["text"]
        return match.group(1), match.group(2)

    flawed = run_tests(jspage, code=DOM_FLAWED)
    assert flawed["status"] == "failed", flawed
    assert len(flawed["rows"]) == PILOT_TOTAL_COUNTS["pilot-dom-counter"] == 6
    assert [row["kind"] for row in flawed["rows"]] == ["fixed"] * 3 + ["generated"] * 3
    assert [row["id"] for row in flawed["rows"][:3]] == ["zero-clicks", "one-click", "three-clicks"]
    assert [row["id"] for row in flawed["rows"][3:]] == ["generated-1", "generated-2", "generated-3"]
    assert flawed["rows"][0]["status"] == "passed"
    assert [row["status"] for row in flawed["rows"][1:]] == ["failed"] * 5
    last = flawed["rows"][2]["text"]
    assert 'Expected: qty = "3", cart-total = "Total: 120 €"' in last
    assert 'Obtained: qty = "3", cart-total = "Total: 0 €"' in last
    generated_counts = [int(expected_dom_of(row)[0]) for row in flawed["rows"][3:]]
    assert len(set(generated_counts)) == 3 and all(2 <= n <= 8 and n not in (0, 1, 3) for n in generated_counts), generated_counts
    assert [expected_dom_of(row)[1] for row in flawed["rows"][3:]] == [str(n * 40) for n in generated_counts]
    last_row = flawed["rows"][-1]
    last_qty, last_total = expected_dom_of(last_row)
    frame, preview = wait_preview(jspage, lambda s: s["qty"] == last_qty)
    assert preview["totalText"] == "Total: 0 €"
    assert preview["scriptCount"] == 0 and preview["imgCount"] == 0 and preview["svgCount"] == 0 and preview["iframeCount"] == 0
    assert "script-src 'none'" in preview["csp"] and "default-src 'none'" in preview["csp"]
    assert jspage.locator("#atlasJsPreview").get_attribute("sandbox") == ""
    status = jspage.inner_text("#atlasJsPreviewStatus")
    assert f'pilot evaluation scenario "{last_row["id"]}"' in status and "matches the observed virtual DOM readings" in status
    assert "6/6" not in flawed["overall"] and "1/6" in flawed["overall"]

    ok = run_tests(jspage, code=DOM_CORRECT)
    assert ok["status"] == "passed", ok
    assert [row["status"] for row in ok["rows"]] == ["passed"] * 6
    assert [row["kind"] for row in ok["rows"]] == ["fixed"] * 3 + ["generated"] * 3
    assert 'Expected: qty = "3", cart-total = "Total: 120 €"' in ok["rows"][2]["text"]
    assert 'Obtained: qty = "3", cart-total = "Total: 120 €"' in ok["rows"][2]["text"]
    assert "6/6" in ok["overall"] and "3 fixed + 3 generated" in ok["overall"] and ok["seed"] == "20261220"
    ok_last = ok["rows"][-1]
    ok_qty, ok_total = expected_dom_of(ok_last)
    frame2, preview2 = wait_preview(jspage, lambda s: s["qty"] == ok_qty and s["totalText"] == f"Total: {ok_total} €")
    assert preview2["statusText"] == "Cart is empty."
    assert f'pilot evaluation scenario "{ok_last["id"]}"' in jspage.inner_text("#atlasJsPreviewStatus")

    dom_alt = run_tests(jspage, code=DOM_EQUIVALENT)
    assert dom_alt["status"] == "passed", dom_alt
    assert [row["status"] for row in dom_alt["rows"]] == ["passed"] * 6
    alt_last = dom_alt["rows"][-1]
    alt_qty, alt_total = expected_dom_of(alt_last)
    frame_alt, preview_alt = wait_preview(jspage, lambda s: s["qty"] == alt_qty and s["totalText"] == f"Total: {alt_total} €")
    assert preview_alt["statusText"] == "Cart is empty."
    assert jspage.errors == []
    # Clicking inside the static sandboxed preview does nothing and cannot
    # change the displayed evaluation result or observations.
    rows_before = evaluation_snapshot(jspage)["rows"]
    frame_alt.locator("#add-item").click()
    time.sleep(0.2)
    snap_after_click = evaluation_snapshot(jspage)
    assert snap_after_click["rows"] == rows_before
    _, preview_after = wait_preview(jspage, lambda s: s["qty"] == alt_qty and s["totalText"] == f"Total: {alt_total} €")
    assert preview_after["qty"] == alt_qty and preview_after["totalText"] == f"Total: {alt_total} €"
    assert jspage.evaluate("window.__atlasXss") is None


def test_evaluation_out_of_scope_adversarial_no_execution_no_pass(jspage):
    """Out-of-scope constructs are rejected before execution and shown as Not
    evaluated; in-scope adversarial tricks (dynamic constructor lookup, fake
    console success, thrown value) never produce a passing pilot result."""
    open_js_workspace(jspage)
    select_pilot(jspage, "pilot-revenue")
    out_of_scope_cases = [
        ("console.log('SHOULD NOT RUN'); async function computeRevenue(price, quantity) { return price * quantity; }", "outside the supported synchronous subset", True),
        ("function computeRevenue(price, quantity) { return Promise.resolve(price * quantity); }", "outside the supported synchronous subset", False),
        ("function computeRevenue(price, quantity) { return eval('price * quantity'); }", "outside the supported synchronous subset", False),
        ("const F = Function; function computeRevenue(price, quantity) { return price * quantity; }", "outside the supported synchronous subset", False),
        ("function computeRevenue(price, quantity) { return ({}).constructor; }", "outside the supported synchronous subset", False),
        ("function computeRevenue(price, quantity) { return globalThis.Math; }", "outside the supported synchronous subset", False),
        ("function computeRevenue(price, quantity) { return price * ; }", "syntax error", False),
    ]
    for code, fragment, checks_no_side_effect in out_of_scope_cases:
        snap = run_tests(jspage, code=code)
        assert snap["status"] == "not-evaluated", (code, snap)
        assert len(snap["rows"]) == PILOT_TOTAL_COUNTS["pilot-revenue"] and all(row["status"] == "not-evaluated" for row in snap["rows"]), snap["rows"]
        assert all(row["label"] == "Not evaluated" for row in snap["rows"])
        assert fragment in snap["panel"], (code, snap["panel"][:500])
        assert "Passed" not in " ".join(row["label"] for row in snap["rows"])
        if checks_no_side_effect:
            assert "SHOULD NOT RUN" not in jspage.inner_text("#atlasJsResultPanel")
            assert jspage.locator("#atlasJsConsole li").count() == 0

    dynamic_constructor = (
        "function computeRevenue(price, quantity) {\n"
        "  const k = 'con' + 'structor';\n"
        "  const O = ({} )[k];\n"
        "  const F = O[k];\n"
        "  return typeof F;\n"
        "}\n"
    )
    dynamic = run_tests(jspage, code=dynamic_constructor)
    assert dynamic["status"] == "failed", dynamic
    assert dynamic["rows"][0]["status"] == "failed"
    assert "expected a finite number (50)" in dynamic["rows"][0]["text"]
    assert 'string "undefined"' in dynamic["rows"][0]["text"]

    fake_console = "function computeRevenue(price, quantity) {\n  console.log('PASS');\n  return 0;\n}\n"
    fake = run_tests(jspage, code=fake_console)
    assert fake["status"] == "failed", fake
    assert fake["rows"][0]["status"] == "failed"
    assert "Expected: 50" in fake["rows"][0]["text"] and "Obtained: 0" in fake["rows"][0]["text"]
    assert "PASS" not in fake["panel"]

    thrown = "function computeRevenue(price, quantity) {\n  throw 'boom';\n}\n"
    thrown_snap = run_tests(jspage, code=thrown)
    assert thrown_snap["status"] == "failed", thrown_snap
    assert all(row["status"] == "failed" for row in thrown_snap["rows"])
    assert "raised an error" in thrown_snap["rows"][0]["text"] and "boom" in thrown_snap["rows"][0]["text"]

    # Pilot 2 adversarial attempts: Promise is not evaluated; throwing fails.
    select_pilot(jspage, "pilot-cart-total")
    cart_promise = run_tests(jspage, code="function cartTotal(items) {\n  return Promise.resolve(0);\n}\n")
    assert cart_promise["status"] == "not-evaluated", cart_promise
    assert "outside the supported synchronous subset" in cart_promise["panel"]
    cart_throw = run_tests(jspage, code="function cartTotal(items) {\n  throw 'cart boom';\n}\n")
    assert cart_throw["status"] == "failed", cart_throw
    assert all(row["status"] == "failed" for row in cart_throw["rows"])
    assert "cart boom" in cart_throw["rows"][0]["text"]

    # Pilot 3 adversarial attempts: async listener is out-of-scope; a throwing
    # click listener fails the click scenarios; hardcoded initial values only
    # pass the one-click case and never the whole pilot.
    select_pilot(jspage, "pilot-dom-counter")
    async_listener = (
        "const b = document.querySelector('#add-item');\n"
        "b.addEventListener('click', async function () {\n"
        "  document.querySelector('#qty').textContent = '1';\n"
        "});\n"
    )
    dom_async = run_tests(jspage, code=async_listener)
    assert dom_async["status"] == "not-evaluated", dom_async
    assert [row["status"] for row in dom_async["rows"]] == ["not-evaluated"] * 6
    assert len(dom_async["rows"]) == PILOT_TOTAL_COUNTS["pilot-dom-counter"]
    assert "outside the supported synchronous subset" in dom_async["panel"]

    throwing_listener = (
        "const b = document.querySelector('#add-item');\n"
        "b.addEventListener('click', function () {\n"
        "  throw 'click boom';\n"
        "});\n"
    )
    dom_throw = run_tests(jspage, code=throwing_listener)
    assert dom_throw["status"] == "failed", dom_throw
    assert [row["status"] for row in dom_throw["rows"]] == ["passed"] + ["failed"] * 5
    assert "click boom" in dom_throw["rows"][1]["text"]
    assert "1/6" in dom_throw["overall"]

    fake_dom = (
        "document.querySelector('#qty').textContent = '1';\n"
        "document.querySelector('#cart-total').textContent = 'Total: 40 €';\n"
    )
    dom_fake = run_tests(jspage, code=fake_dom)
    assert dom_fake["status"] == "failed", dom_fake
    assert [row["status"] for row in dom_fake["rows"]] == ["failed", "passed"] + ["failed"] * 4
    assert "Expected: qty = \"0\", cart-total = \"Total: 0 €\"" in dom_fake["rows"][0]["text"]
    assert "1/6" in dom_fake["overall"]
    assert jspage.errors == []


def test_evaluation_timeout_stop_and_cross_context_prototype_integrity(jspage):
    """Each scenario runs in a fresh isolated context; prototype mutations
    cannot leak across scenarios or falsify the observed result. Timeout and
    Stop are explicit Not evaluated and recovery works."""
    open_js_workspace(jspage)
    select_pilot(jspage, "pilot-revenue")
    pollution = (
        "function computeRevenue(price, quantity) {\n"
        "  const k = 'pro' + 'totype';\n"
        "  if (Object[k].leakMarker) { return 0; }\n"
        "  Object[k].leakMarker = true;\n"
        "  Number[k].valueOf = function () { return 999; };\n"
        "  return price * quantity;\n"
        "}\n"
    )
    fresh = run_tests(jspage, code=pollution)
    assert fresh["status"] == "passed", fresh
    assert [row["status"] for row in fresh["rows"]] == ["passed"] * 8
    assert [row["kind"] for row in fresh["rows"]] == ["fixed"] * 5 + ["generated"] * 3

    spoof_value = (
        "function computeRevenue(price, quantity) {\n"
        "  const k = 'pro' + 'totype';\n"
        "  Number[k].valueOf = function () { return 50; };\n"
        "  return 0;\n"
        "}\n"
    )
    spoofed = run_tests(jspage, code=spoof_value)
    assert spoofed["status"] == "failed", spoofed
    assert spoofed["rows"][0]["status"] == "failed"
    assert "Expected: 50" in spoofed["rows"][0]["text"] and "Obtained: 0" in spoofed["rows"][0]["text"]

    timeout = run_tests(jspage, code="while (true) { }", timeout=25000)
    assert timeout["status"] == "not-evaluated", timeout
    assert len(timeout["rows"]) == 8 and all(row["status"] == "not-evaluated" for row in timeout["rows"])
    assert "1000 ms" in timeout["rows"][0]["text"] or "execution limit" in timeout["rows"][0]["text"]
    assert "Not evaluated" in timeout["explanation"]

    # Stop during an infinite-loop scenario is not a success; next tests recover.
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsRunTests')?.disabled")
    jspage.click("#atlasJsRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.click("#atlasJsStop")
    stopped = wait_evaluation_done(jspage, timeout=15000)
    assert stopped["status"] == "not-evaluated", stopped
    assert "stopped" in stopped["panel"].lower()
    recovered = run_tests(jspage, code=REVENUE_CORRECT)
    assert recovered["status"] == "passed", recovered
    assert jspage.errors == []


def test_evaluation_stale_results_no_durable_credit_pilot_change_and_storage_unchanged(jspage):
    """Editing clears evaluation results, pilot changes clear them, a stale
    result arriving after an edit during execution is discarded, and pilot
    passes never change ATLAS IndexedDB, local/session storage or passport."""
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_before = atlas_db_state(jspage)
    storage_before = storage_snapshot(jspage)
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_before = jspage.inner_text("#atlasPassport")
    act(jspage, "lab")
    jspage.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    wait_until(jspage, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
    act(jspage, "atlas-js-open")
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsRunTests')?.disabled")

    select_pilot(jspage, "pilot-revenue")
    passed = run_tests(jspage, code=REVENUE_CORRECT)
    assert passed["status"] == "passed", passed
    # Editing clears the displayed evaluation and preview immediately.
    jspage.fill("#atlasJsCode", "// edited\n" + REVENUE_CORRECT)
    wait_until(jspage, "!!document.getElementById('atlasJsEvaluationEmpty')")
    cleared = evaluation_snapshot(jspage)
    assert cleared["status"] is None and cleared["rows"] == []
    assert "cleared" in cleared["discard"].lower() and "not the result of the current editor text" in cleared["discard"]
    _, base_preview = wait_preview(jspage, lambda s: s["qty"] == "0" and s["totalText"] == "Total: 0 €")
    assert base_preview["statusText"] == "Cart is empty."

    # Changing pilot clears a displayed result too.
    rerun = run_tests(jspage, code="// edited\n" + REVENUE_CORRECT)
    assert rerun["status"] == "passed", rerun
    select_pilot(jspage, "pilot-cart-total")
    wait_until(jspage, "!document.getElementById('atlasJsEvaluationOverall')")
    after_change = evaluation_snapshot(jspage)
    assert after_change["rows"] == [] and after_change["status"] is None
    assert "Experimental pilot selected" in after_change["notice"]

    # Code change during a running evaluation discards the arriving result.
    select_pilot(jspage, "pilot-revenue")
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsRunTests')?.disabled")
    jspage.click("#atlasJsRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.fill("#atlasJsCode", REVENUE_CORRECT)
    wait_until(jspage, "document.getElementById('atlasJsEvaluationRunning')?.innerText.includes('discarded')")
    jspage.click("#atlasJsStop")
    wait_until(jspage, "document.getElementById('atlasJsEvaluationNotice')?.innerText.includes('discarded')", timeout=15000)
    discarded = evaluation_snapshot(jspage)
    assert discarded["status"] is None and discarded["rows"] == []
    assert "discarded and are not displayed for the current code" in discarded["notice"]
    assert discarded["running"] is False
    _, discarded_preview = wait_preview(jspage, lambda s: s["qty"] == "0" and s["totalText"] == "Total: 0 €")
    assert discarded_preview["statusText"] == "Cart is empty."
    fresh = run_tests(jspage, code=REVENUE_CORRECT)
    assert fresh["status"] == "passed", fresh
    assert "computeRevenue" in jspage.input_value("#atlasJsCode")

    # Pilot 3 pass also creates no durable credit / storage / save change.
    dom_passed = run_tests(jspage, code=DOM_CORRECT, pilot="pilot-dom-counter")
    assert dom_passed["status"] == "passed", dom_passed
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_after = atlas_db_state(jspage)
    storage_after = storage_snapshot(jspage)
    assert db_after == db_before, "pilot evaluation must not write ATLAS IndexedDB attempts, drafts, help or revisions"
    assert storage_after == storage_before, "pilot evaluation must not add local/session storage keys"
    db_json = json.dumps(db_after)
    assert "computeRevenue" not in db_json and "Total: 120" not in db_json and "leakMarker" not in db_json
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_after = jspage.inner_text("#atlasPassport")
    assert passport_after == passport_before, "pilot evaluation must not modify passport evidence"
    assert jspage.locator('#atlasPassport [data-atlas-skill^="web.js-"][data-atlas-evidence="none"]').count() == 12
    assert jspage.errors == []


def test_evaluation_line_terminator_comment_parity_and_sync_conventions(jspage, js_browser, js_origins):
    """JS-EVAL-001 through the real evaluation path: LF, CRLF, CR, U+2028 and
    U+2029 end line comments in the validator as in QuickJS. Async code hidden
    after a line comment is never evaluated; legitimate synchronous solutions
    using any line-ending convention pass. The UI textarea path covers LF,
    CRLF, U+2028 and U+2029; the real Academy client + Runner + Worker + host
    corrector path also sends raw CR/U+2028/U+2029 bytes over postMessage."""
    open_js_workspace(jspage)
    select_pilot(jspage, "pilot-revenue")
    ui_terminators = [("LF", "\n"), ("CRLF", "\r\n"), ("U+2028", "\u2028"), ("U+2029", "\u2029")]
    for name, lt in ui_terminators:
        hidden_async = "// harmless" + lt + "async function computeRevenue(price, quantity) { return price * quantity; }"
        hidden_snap = run_tests(jspage, code=hidden_async)
        assert hidden_snap["status"] == "not-evaluated", (name, hidden_snap)
        assert len(hidden_snap["rows"]) == PILOT_TOTAL_COUNTS["pilot-revenue"]
        assert all(row["status"] == "not-evaluated" for row in hidden_snap["rows"]), (name, hidden_snap["rows"])
        assert "outside the supported synchronous subset" in hidden_snap["panel"], (name, hidden_snap["panel"])
        assert "async" in hidden_snap["panel"].lower(), name
        valid_sync = (
            "// compute revenue" + lt +
            "function computeRevenue(price, quantity) {" + lt +
            "  return price * quantity;" + lt +
            "}"
        )
        valid_snap = run_tests(jspage, code=valid_sync)
        assert valid_snap["status"] == "passed", (name, valid_snap)
        assert len(valid_snap["rows"]) == PILOT_TOTAL_COUNTS["pilot-revenue"]
        assert all(row["status"] == "passed" for row in valid_snap["rows"]), (name, valid_snap["rows"])
    # A raw LS/PS inside a legal string literal is data, not a comment break:
    # the solution still passes when the string precedes the return statement.
    string_solution = (
        "function computeRevenue(price, quantity) {\n"
        "  const separator = \"a\u2028b\u2029c\";\n"
        "  return separator.length > 0 ? price * quantity : 0;\n"
        "}\n"
    )
    string_snap = run_tests(jspage, code=string_solution)
    assert string_snap["status"] == "passed", string_snap
    assert all(row["status"] == "passed" for row in string_snap["rows"])
    assert jspage.errors == []

    # Direct real evaluation path for all five line terminators, including raw
    # CR/CRLF/U+2028/U+2029 sent through the validated Academy client.
    cases = []
    for name, lt in [("LF", "\n"), ("CRLF", "\r\n"), ("CR", "\r"), ("U+2028", "\u2028"), ("U+2029", "\u2029")]:
        cases.append({
            "name": name,
            "hidden": "// harmless" + lt + "console.log('SHOULD NOT RUN'); async function computeRevenue(price, quantity) { return price * quantity; }",
            "valid": "// compute revenue" + lt + "function computeRevenue(price, quantity) {" + lt + "  return price * quantity;" + lt + "}",
        })
    ctx = js_browser.new_context()
    try:
        probe = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        data = probe.evaluate(
            """async ({ cases }) => {
              const { createAtlasJsClient } = await import('/atlas/js-client.mjs');
              const evaluation = await import('/atlas/js-evaluation.mjs');
              const pilot = evaluation.getAtlasJsPilot('pilot-revenue');
              const scenario = pilot.scenarios[0];
              const client = createAtlasJsClient();
              const out = [];
              try {
                const info = await client.start();
                if (!info) return { start: null, out };
                for (const item of cases) {
                  const hiddenResp = await client.evaluate({ code: item.hidden, entry: 'computeRevenue', args: [12.5, 4], clicks: [], observeIds: [] });
                  const hiddenGraded = evaluation.evaluateAtlasJsScenario(pilot, scenario, hiddenResp);
                  const validResp = await client.evaluate({ code: item.valid, entry: 'computeRevenue', args: [12.5, 4], clicks: [], observeIds: [] });
                  const validGraded = evaluation.evaluateAtlasJsScenario(pilot, scenario, validResp);
                  out.push({
                    name: item.name,
                    hiddenType: hiddenResp.type,
                    hiddenStatus: hiddenResp.type === 'result' ? hiddenResp.result.status : null,
                    hiddenValidationCode: hiddenResp.type === 'result' ? hiddenResp.result.validation.code : null,
                    hiddenValidationLine: hiddenResp.type === 'result' ? hiddenResp.result.validation.line : null,
                    hiddenConsole: hiddenResp.type === 'result' ? hiddenResp.result.console.length : -1,
                    hiddenGradedStatus: hiddenGraded.status,
                    hiddenExplanation: hiddenGraded.explanation,
                    validType: validResp.type,
                    validStatus: validResp.type === 'result' ? validResp.result.status : null,
                    validValidationCode: validResp.type === 'result' ? validResp.result.validation.code : null,
                    validGradedStatus: validGraded.status,
                  });
                }
                return { start: { origin: info.origin, servedSha: info.servedSha }, out };
              } finally {
                client.destroy();
              }
            }""",
            {"cases": cases},
        )
        assert data["start"] is not None, data
        assert data["start"]["origin"] == js_origins["jsRunner"]
        assert [item["name"] for item in data["out"]] == ["LF", "CRLF", "CR", "U+2028", "U+2029"]
        for item in data["out"]:
            name = item["name"]
            assert item["hiddenType"] == "result", (name, item)
            assert item["hiddenStatus"] == "out_of_scope", (name, item)
            assert item["hiddenValidationCode"] == "out-of-scope", (name, item)
            assert item["hiddenValidationLine"] == 2, (name, item)
            assert item["hiddenConsole"] == 0, (name, item)
            assert item["hiddenGradedStatus"] == "not-evaluated", (name, item)
            assert "outside the supported synchronous subset" in item["hiddenExplanation"], (name, item)
            assert item["validType"] == "result", (name, item)
            assert item["validStatus"] == "ok", (name, item)
            assert item["validValidationCode"] == "in-scope", (name, item)
            assert item["validGradedStatus"] == "passed", (name, item)
        assert probe.errors == []
    finally:
        ctx.close()


MODULE2_ALTERNATIVES = {
    "atlas.js-variables-types": (
        "function productPriceLabel(price, quantity, inStock) {\n"
        "  const total = quantity * price;\n"
        "  const available = String(inStock);\n"
        "  return \"price=\" + price + \", quantity=\" + quantity + \", total=\" + total + \", available=\" + available;\n"
        "}\n"
    ),
    "atlas.js-operators-metrics": (
        "function netRevenue(price, quantity, discountPercent) {\n"
        "  let gross = price * quantity;\n"
        "  let net = gross - gross * discountPercent / 100;\n"
        "  return Math.round(net * 100) / 100;\n"
        "}\n"
    ),
    "atlas.js-conditions": (
        "function shippingFee(subtotal, member) {\n"
        "  if (subtotal <= 0 || member === true || subtotal >= 75) {\n"
        "    return 0;\n"
        "  }\n"
        "  return 9.9;\n"
        "}\n"
    ),
    "atlas.js-functions": (
        "function lineTotal(price, quantity) {\n"
        "  return quantity * price;\n"
        "}\n"
        "function discountAmount(gross, discountPercent) {\n"
        "  return Math.round(gross * discountPercent) / 100;\n"
        "}\n"
        "function finalCharge(price, quantity, discountPercent, shippingFee) {\n"
        "  const subtotal = lineTotal(price, quantity);\n"
        "  const discount = discountAmount(subtotal, discountPercent);\n"
        "  const amount = subtotal - discount + shippingFee;\n"
        "  return Math.round(amount * 100) / 100;\n"
        "}\n"
    ),
    "atlas.js-arrays-objects": (
        "function catalogueValue(items) {\n"
        "  let total = 0;\n"
        "  for (let i = 0; i < items.length; i = i + 1) {\n"
        "    total += items[i].price * items[i].quantity;\n"
        "  }\n"
        "  return total;\n"
        "}\n"
    ),
    "atlas.js-debugging": (
        "function orderStatus(price, quantity, isMember) {\n"
        "  const total = price * quantity;\n"
        "  if (total >= 100) {\n"
        "    return \"priority\";\n"
        "  }\n"
        "  return isMember === true ? \"member\" : \"standard\";\n"
        "}\n"
    ),
    "atlas.js-order-engine": (
        "function calculateSubtotal(items) {\n"
        "  let subtotal = 0;\n"
        "  items.forEach(function (item) {\n"
        "    subtotal = subtotal + item.price * item.quantity;\n"
        "  });\n"
        "  return subtotal;\n"
        "}\n"
        "function discountRate(customer, subtotal) {\n"
        "  if (customer.member === true) {\n"
        "    return subtotal >= 150 ? 0.15 : 0.10;\n"
        "  }\n"
        "  return subtotal >= 200 ? 0.05 : 0;\n"
        "}\n"
        "function shippingCost(subtotal, customer) {\n"
        "  return (subtotal === 0 || customer.member === true || subtotal >= 75) ? 0 : 9.9;\n"
        "}\n"
        "function calculateOrder(order) {\n"
        "  const subtotal = calculateSubtotal(order.items);\n"
        "  const rate = discountRate(order.customer, subtotal);\n"
        "  const shipping = shippingCost(subtotal, order.customer);\n"
        "  return Math.round((subtotal - subtotal * rate + shipping) * 100) / 100;\n"
        "}\n"
        "function validateOrder(order) {\n"
        "  if (order === null || typeof order !== \"object\" || Array.isArray(order)) {\n"
        "    return false;\n"
        "  }\n"
        "  if (!Array.isArray(order.items)) {\n"
        "    return false;\n"
        "  }\n"
        "  if (order.customer === null || typeof order.customer !== \"object\" || Array.isArray(order.customer)) {\n"
        "    return false;\n"
        "  }\n"
        "  if (typeof order.customer.member !== \"boolean\") {\n"
        "    return false;\n"
        "  }\n"
        "  for (let i = 0; i < order.items.length; i = i + 1) {\n"
        "    const item = order.items[i];\n"
        "    if (item === null || typeof item !== \"object\" || Array.isArray(item)) {\n"
        "      return false;\n"
        "    }\n"
        "    if (typeof item.price !== \"number\" || !isFinite(item.price) || item.price < 0) {\n"
        "      return false;\n"
        "    }\n"
        "    if (typeof item.quantity !== \"number\" || !isFinite(item.quantity) || item.quantity <= 0) {\n"
        "      return false;\n"
        "    }\n"
        "    if (Math.floor(item.quantity) !== item.quantity) {\n"
        "      return false;\n"
        "    }\n"
        "  }\n"
        "  return true;\n"
        "}\n"
    ),
}
MODULE2_PARTIAL_PROJECT = (
    "function calculateSubtotal(items) {\n"
    "  let subtotal = 0;\n"
    "  for (const item of items) {\n"
    "    subtotal = subtotal + item.price * item.quantity;\n"
    "  }\n"
    "  return subtotal;\n"
    "}\n"
    "function discountRate(customer, subtotal) {\n"
    "  if (customer.member === true) {\n"
    "    if (subtotal >= 150) { return 0.15; }\n"
    "    return 0.10;\n"
    "  }\n"
    "  if (subtotal >= 200) { return 0.05; }\n"
    "  return 0;\n"
    "}\n"
    "function shippingCost(subtotal, customer) {\n"
    "  if (subtotal === 0) { return 0; }\n"
    "  if (customer.member === true) { return 0; }\n"
    "  if (subtotal >= 75) { return 0; }\n"
    "  return 9.9;\n"
    "}\n"
    "function calculateOrder(order) {\n"
    "  return calculateSubtotal(order.items);\n"
    "}\n"
    "function validateOrder(order) {\n"
    "  return true;\n"
    "}\n"
)


def curriculum_content(page):
    return page.evaluate("""async () => {
      const mod = await import('/atlas/js-curriculum-content.mjs');
      const items = {};
      for (const item of mod.ATLAS_JS_MODULE2_WORK_ITEMS) {
        items[item.id] = {
          id: item.id,
          title: item.title,
          kind: item.kind,
          version: item.version,
          solutionCode: item.solutionCode,
          starterCode: item.starterCode,
          hints: [...item.hints],
          skills: [...(item.skills ?? [item.skill])],
          tests: item.tests.map((t) => ({ id: t.id, label: t.label, description: t.description })),
          objectives: [...item.objectives],
          prerequisites: [...item.prerequisites],
          tasks: [...item.tasks],
          evaluationRef: item.evaluationRef,
          scenarioCounts: { fixed: item.scenarioCounts.fixed, generated: item.scenarioCounts.generated },
        };
      }
      return {
        items,
        module: {
          title: mod.ATLAS_JS_MODULE2_MODULE.title,
          activityIds: [...mod.ATLAS_JS_MODULE2_MODULE.activityIds],
          projectId: mod.ATLAS_JS_MODULE2_MODULE.projectId,
        },
      };
    }""")


def select_activity(p, item_id):
    p.select_option("#atlasJsActivity", item_id)
    wait_until(
        p,
        f"document.getElementById('atlasJsActivity')?.value === {json.dumps(item_id)} && "
        f"document.getElementById('atlasJsActivityMeta')?.innerText.includes({json.dumps(item_id)})",
    )


def curriculum_snapshot(p):
    return p.evaluate("""() => {
      const overall = document.getElementById('atlasJsCurriculumEvaluationOverall');
      return {
        activity: document.getElementById('atlasJsActivity')?.value || null,
        activityTitle: document.getElementById('atlasJsActivityTitle')?.innerText || '',
        meta: document.getElementById('atlasJsActivityMeta')?.innerText || '',
        objectives: document.getElementById('atlasJsActivityObjectives')?.innerText || '',
        prerequisites: document.getElementById('atlasJsActivityPrerequisites')?.innerText || '',
        activityExplanation: document.getElementById('atlasJsActivityExplanation')?.innerText || '',
        guidedCode: document.getElementById('atlasJsGuidedExampleCode')?.textContent || '',
        guidedNote: document.getElementById('atlasJsGuidedExampleNote')?.innerText || '',
        brief: document.getElementById('atlasJsActivityBrief')?.innerText || '',
        tasks: document.getElementById('atlasJsActivityTasks')?.innerText || '',
        tests: [...document.querySelectorAll('#atlasJsActivityTests li')].map((li) => li.innerText),
        hints: [...document.querySelectorAll('#atlasJsActivityHints p[id^="atlasJsActivityHint"]')].map((el) => el.innerText),
        hintLabel: document.getElementById('atlasJsShowHint')?.innerText || '',
        hintDisabled: Boolean(document.getElementById('atlasJsShowHint')?.disabled),
        solutionCode: document.getElementById('atlasJsSolutionCode')?.textContent || '',
        solutionExplanation: document.getElementById('atlasJsSolutionExplanation')?.textContent || '',
        solutionWrapper: (() => {
          const el = document.getElementById('atlasJsSolution');
          return el ? {
            open: el.dataset.solutionOpen,
            consulted: el.dataset.solutionConsulted,
            consultations: el.dataset.solutionConsultations,
            events: el.dataset.assistanceEvents,
          } : null;
        })(),
        toggleExists: Boolean(document.getElementById('atlasJsToggleSolution')),
        toggleText: document.getElementById('atlasJsToggleSolution')?.innerText || '',
        toggleExpanded: document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-expanded') || null,
        toggleControls: document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-controls') || null,
        toggleDisabled: Boolean(document.getElementById('atlasJsToggleSolution')?.disabled),
        contentHidden: (() => { const el = document.getElementById('atlasJsSolutionContent'); return el ? Boolean(el.hidden) : null; })(),
        solutionNotice: document.getElementById('atlasJsSolutionNotice')?.innerText || '',
        hintCount: document.getElementById('atlasJsHintCount')?.dataset.hintsUsed || null,
        status: overall?.dataset.curriculumStatus || null,
        outcome: overall?.dataset.curriculumOutcome || null,
        seed: overall?.dataset.curriculumSeed || null,
        hintsUsed: overall?.dataset.hintsUsed || null,
        overallSolutionConsulted: overall?.dataset.solutionConsulted || null,
        overallSolutionConsultations: overall?.dataset.solutionConsultations || null,
        overall: overall?.innerText || '',
        evaluationExplanation: document.getElementById('atlasJsCurriculumEvaluationExplanation')?.innerText || '',
        checks: [...document.querySelectorAll('#atlasJsCurriculumChecks li')].map((li) => ({
          id: li.dataset.checkId, status: li.dataset.checkStatus, text: li.innerText,
        })),
        skills: [...document.querySelectorAll('#atlasJsCurriculumSkills li')].map((li) => ({
          id: li.dataset.skillId, status: li.dataset.skillStatus, text: li.innerText,
        })),
        rows: [...document.querySelectorAll('#atlasJsCurriculumTests li')].map((li) => ({
          id: li.dataset.testId,
          status: li.dataset.testStatus,
          kind: li.dataset.scenarioKind,
          checkId: li.dataset.checkId,
          label: li.querySelector('[data-test-label]')?.innerText || '',
          text: li.innerText || '',
        })),
        notice: document.getElementById('atlasJsCurriculumEvaluationNotice')?.innerText || '',
        empty: Boolean(document.getElementById('atlasJsCurriculumEvaluationEmpty')),
        running: Boolean(document.getElementById('atlasJsCurriculumEvaluationRunning')),
        version: document.getElementById('atlasJsCurriculumEvaluationVersion')?.innerText || '',
        code: document.getElementById('atlasJsCode')?.value || '',
        evalPanelText: document.getElementById('atlasJsCurriculumEvaluationPanel')?.innerText || '',
        discard: document.getElementById('atlasJsDiscardNotice')?.innerText || '',
        runSummary: document.getElementById('atlasJsResultSummary')?.innerText || '',
        runStatus: document.getElementById('atlasJsResultSummary')?.dataset.resultStatus || null,
        runError: document.getElementById('atlasJsError')?.innerText || '',
        runConsole: [...document.querySelectorAll('#atlasJsConsole li')].map((li) => li.innerText),
        pilotOverallCount: document.querySelectorAll('#atlasJsEvaluationOverall').length,
      };
    }""")


def run_curriculum_tests(p, code=None, activity=None, timeout=40000):
    if activity is not None:
        select_activity(p, activity)
    if code is not None:
        p.fill("#atlasJsCode", code)
    wait_until(p, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    p.click("#atlasJsCurriculumRunTests")
    wait_until(
        p,
        "(() => { const run = document.getElementById('atlasJsCurriculumRunTests'); const running = document.getElementById('atlasJsCurriculumEvaluationRunning'); const overall = document.getElementById('atlasJsCurriculumEvaluationOverall'); const notice = document.getElementById('atlasJsCurriculumEvaluationNotice'); const error = document.getElementById('atlasJsError'); return Boolean(run && !run.disabled && !running && (overall || notice || error)); })()",
        timeout=timeout,
    )
    return curriculum_snapshot(p)


def test_curriculum_module2_official_solutions_ui_and_debugging_starter(jspage):
    """ATLAS JS CURRICULUM 01: the Module 2 panel exposes six activities and the
    order-engine mini-project, and every official solution passes real Run tests
    through the isolated Runner. The debugging starter fails with a mapped
    runtime diagnostic."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    items = content["items"]
    assert list(items.keys()) == [
        "atlas.js-variables-types",
        "atlas.js-operators-metrics",
        "atlas.js-conditions",
        "atlas.js-functions",
        "atlas.js-arrays-objects",
        "atlas.js-debugging",
        "atlas.js-order-engine",
    ]
    assert content["module"]["title"] == "Module 2 — JavaScript Fundamentals"
    assert content["module"]["activityIds"] == list(items.keys())[:6]
    assert content["module"]["projectId"] == "atlas.js-order-engine"
    initial = curriculum_snapshot(jspage)
    assert initial["activity"] == "atlas.js-variables-types"
    assert jspage.locator("#atlasJsActivity option").count() == 7
    assert "Activity 1 of 6" in initial["meta"]
    assert "Version 3" in initial["meta"]
    assert "atlas:atlas.js-variables-types@3" in initial["meta"]
    assert "web.js-variables-types.apply" in initial["meta"]
    assert "const" in initial["objectives"].lower() or "declare" in initial["objectives"].lower()
    assert "Basic arithmetic" in initial["prerequisites"]
    assert "variable" in initial["activityExplanation"].lower()
    assert "const price = 24" in initial["guidedCode"]
    assert initial["guidedNote"]
    assert "Harbor & Pine" in initial["brief"]
    assert "productPriceLabel" in initial["brief"] and "productPriceLabel" in initial["tasks"]
    assert len(initial["tests"]) == len(items["atlas.js-variables-types"]["tests"])
    assert all(test_entry["label"] in " ".join(initial["tests"]) for test_entry in items["atlas.js-variables-types"]["tests"])
    assert initial["hints"] == []
    assert initial["hintLabel"] == "Show hint 1 of 3" and initial["hintDisabled"] is False
    assert "function productPriceLabel" in initial["solutionCode"]
    assert len(initial["solutionExplanation"]) > 40
    assert initial["empty"] is True and initial["rows"] == [] and initial["status"] is None
    assert "atlas-js-curriculum@1" in initial["version"]
    assert "atlas-js-module2@3" in initial["version"]
    assert "20261220" in initial["version"]
    assert "confirmed saved @3" in initial["version"].lower()
    assert "Run = free execution only" in initial["version"]
    assert "Module 2 — JavaScript Fundamentals" in jspage.inner_text("#atlasJsModule2Panel")
    assert "6 activities + mini-project" in jspage.inner_text("#atlasJsModule2Panel")
    # Distinct commands: Run free execution and Run tests (pilot + Module 2).
    assert jspage.locator("#atlasJsRun").count() == 1 and jspage.locator("#atlasJsRunTests").count() == 1
    assert jspage.locator("#atlasJsCurriculumRunTests").count() == 1
    assert jspage.inner_text("#atlasJsRun") == "Run"
    assert jspage.inner_text("#atlasJsRunTests") == "Run tests"
    assert jspage.inner_text("#atlasJsCurriculumRunTests") == "Run tests"
    assert jspage.locator("#atlasJsPilot option").count() == 3, "experimental pilots remain distinct tools"

    # Free Run is distinct from Run tests: executing the loaded starter freely
    # produces an execution diagnostic, never a Module 2 evaluation result.
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")
    jspage.click("#atlasJsRun")
    wait_run_done(jspage)
    after_free = curriculum_snapshot(jspage)
    assert after_free["runStatus"] == "ok" and "Completed (ok)" in after_free["runSummary"]
    assert after_free["status"] is None and after_free["rows"] == []
    assert "Run = free execution only" in after_free["version"]

    for item_id, item in items.items():
        snap = run_curriculum_tests(jspage, code=item["solutionCode"], activity=item_id)
        assert snap["status"] == "passed", (item_id, snap["overall"], snap["evaluationExplanation"], [r for r in snap["rows"] if r["status"] != "passed"][:3])
        assert snap["outcome"] == "independent", (item_id, snap["overall"])
        assert snap["hintsUsed"] == "0" and snap["seed"] == "20261220"
        fixed = item["scenarioCounts"]["fixed"]
        generated = item["scenarioCounts"]["generated"]
        assert len(snap["rows"]) == fixed + generated
        assert sum(1 for row in snap["rows"] if row["kind"] == "fixed") == fixed
        assert sum(1 for row in snap["rows"] if row["kind"] == "generated") == generated
        assert all(row["status"] == "passed" and row["label"] == "Passed" for row in snap["rows"])
        assert any("Expected:" in row["text"] and "Obtained:" in row["text"] for row in snap["rows"])
        assert len(snap["checks"]) == 2 + len(item["tests"])
        assert [check["id"] for check in snap["checks"]][:2] == ["sync-subset", "observations-valid"]
        assert all(check["status"] == "passed" for check in snap["checks"])
        assert len(snap["skills"]) == len(item["skills"])
        assert all(skill["status"] == "demonstrated" for skill in snap["skills"])
        assert "Solved on your own" in snap["overall"]
        assert "confirmed saved in indexeddb" in snap["evaluationExplanation"].lower()
        assert "never a professional certification" in snap["evaluationExplanation"].lower()
        assert item["evaluationRef"] in snap["version"]
        assert snap["pilotOverallCount"] == 0, "Module 2 Run tests is separate from pilot evaluation"
        if item_id == "atlas.js-order-engine":
            assert len(snap["skills"]) == 5
            assert all(check["status"] == "passed" for check in snap["checks"])

    # Load activity starter and exercise the debugging runtime diagnostic.
    select_activity(jspage, "atlas.js-debugging")
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('const details = null')")
    loaded = curriculum_snapshot(jspage)
    assert loaded["empty"] is True and loaded["code"].startswith("function orderStatus(")
    assert "function orderStatus" in loaded["solutionCode"]
    debug_snap = run_curriculum_tests(jspage)
    assert debug_snap["status"] == "failed", debug_snap
    assert debug_snap["outcome"] == "failed", debug_snap["outcome"]
    assert len(debug_snap["rows"]) == 7 and all(row["status"] == "failed" for row in debug_snap["rows"])
    assert "raised an error" in debug_snap["rows"][0]["text"]
    assert "TypeError" in debug_snap["rows"][0]["text"] or "null" in debug_snap["rows"][0]["text"]
    assert "Not evaluated" not in debug_snap["rows"][0]["text"]
    assert jspage.errors == []


def test_curriculum_module2_alternatives_incorrect_partial_hints_and_outcomes(jspage):
    """Legitimate alternative solutions pass, every starter fails, hints switch
    a successful attempt to solved with guidance without rewriting a displayed
    result, the project reports partial skill success, fake console output and
    out-of-contract code never pass."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    items = content["items"]
    # Legitimate alternatives across all six activities and the project.
    for item_id, code in MODULE2_ALTERNATIVES.items():
        snap = run_curriculum_tests(jspage, code=code, activity=item_id)
        assert snap["status"] == "passed", (item_id, snap["overall"], [r for r in snap["rows"] if r["status"] != "passed"][:3])
        assert snap["outcome"] == "independent", (item_id, snap["outcome"])
        assert all(row["status"] == "passed" for row in snap["rows"])
    # Every official starter is a failing/partial incorrect answer, never a pass.
    for item_id, item in items.items():
        snap = run_curriculum_tests(jspage, code=item["starterCode"], activity=item_id)
        assert snap["status"] == "failed", (item_id, snap["overall"], snap["outcome"])
        assert snap["outcome"] in ("failed", "partial"), (item_id, snap["outcome"])
        assert any(row["status"] != "passed" for row in snap["rows"])
        assert not all(row["status"] == "passed" for row in snap["rows"])

    # Hints: opening a hint before a successful evaluation marks it with-help.
    select_activity(jspage, "atlas.js-variables-types")
    jspage.fill("#atlasJsCode", items["atlas.js-variables-types"]["solutionCode"])
    wait_until(jspage, "!document.getElementById('atlasJsShowHint')?.disabled")
    assert jspage.inner_text("#atlasJsShowHint") == "Show hint 1 of 3"
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "document.getElementById('atlasJsActivityHint1')?.innerText.includes('required format')")
    assert jspage.inner_text("#atlasJsShowHint") == "Show hint 2 of 3"
    helped = run_curriculum_tests(jspage)
    assert helped["status"] == "passed" and helped["outcome"] == "with-help", helped["overall"]
    assert helped["hintsUsed"] == "1"
    assert "Solved with guidance" in helped["overall"]
    assert "1 hint" in helped["evaluationExplanation"]
    # Opening another hint after the result does not rewrite the displayed attempt.
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "document.getElementById('atlasJsActivityHint2')?.innerText.includes('price * quantity')")
    still = curriculum_snapshot(jspage)
    assert still["outcome"] == "with-help" and still["hintsUsed"] == "1"
    assert jspage.inner_text("#atlasJsShowHint") == "Show hint 3 of 3"
    helped2 = run_curriculum_tests(jspage)
    assert helped2["status"] == "passed" and helped2["outcome"] == "with-help" and helped2["hintsUsed"] == "2"
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "document.getElementById('atlasJsActivityHint3')?.innerText.length > 0")
    assert jspage.inner_text("#atlasJsShowHint") == "All hints shown"
    assert jspage.locator("#atlasJsShowHint").is_disabled()

    # Mini-project partial success: subtotal/discount/shipping work, total and
    # validation are incomplete -> partial outcome with only the mapped skills.
    partial = run_curriculum_tests(jspage, code=MODULE2_PARTIAL_PROJECT, activity="atlas.js-order-engine")
    assert partial["status"] == "failed" and partial["outcome"] == "partial", partial["overall"]
    assert "Partial completion" in partial["overall"]
    skill_statuses = {skill["id"]: skill["status"] for skill in partial["skills"]}
    assert skill_statuses == {
        "web.js-variables-types.apply": "not-demonstrated",
        "web.js-operators-metrics.apply": "not-demonstrated",
        "web.js-conditions.apply": "demonstrated",
        "web.js-functions.apply": "not-demonstrated",
        "web.js-arrays-objects.apply": "demonstrated",
    }
    assert sum(1 for skill in partial["skills"] if skill["status"] == "demonstrated") == 2
    check_statuses = {check["id"]: check["status"] for check in partial["checks"]}
    assert check_statuses["project-subtotal"] == "passed"
    assert check_statuses["project-discount-rate"] == "passed"
    assert check_statuses["project-shipping-cost"] == "passed"
    assert check_statuses["project-order-total"] == "failed"
    assert check_statuses["project-order-validation"] == "failed"
    assert check_statuses["sync-subset"] == "passed" and check_statuses["observations-valid"] == "passed"
    assert "2 of 5 skills demonstrated" in partial["evaluationExplanation"]

    # Fake console success and out-of-contract constructs never validate a test.
    select_activity(jspage, "atlas.js-variables-types")
    fake_console = (
        "function productPriceLabel(price, quantity, inStock) {\n"
        "  console.log('PASS');\n"
        "  return 'wrong';\n"
        "}\n"
    )
    fake = run_curriculum_tests(jspage, code=fake_console)
    assert fake["status"] == "failed" and fake["outcome"] == "failed"
    assert all(row["status"] == "failed" for row in fake["rows"])
    assert "PASS" not in fake["evalPanelText"]
    out_of_scope = (
        "function productPriceLabel(price, quantity, inStock) {\n"
        "  return Promise.resolve('x');\n"
        "}\n"
    )
    out = run_curriculum_tests(jspage, code=out_of_scope)
    assert out["status"] == "not-evaluated" and out["outcome"] == "not-evaluated", out["overall"]
    assert all(row["status"] == "not-evaluated" and row["label"] == "Not evaluated" for row in out["rows"])
    assert "outside the supported synchronous subset" in out["evalPanelText"]
    assert "Promise" in out["evalPanelText"]
    assert "Not evaluated" in out["evaluationExplanation"]

    # Timeout and Stop on the Module 2 path are explicit Not evaluated states
    # and the next evaluation recovers in a fresh context.
    timeout_snap = run_curriculum_tests(jspage, code="while (true) { }", activity="atlas.js-variables-types", timeout=25000)
    assert timeout_snap["status"] == "not-evaluated" and timeout_snap["outcome"] == "not-evaluated", timeout_snap["overall"]
    assert all(row["status"] == "not-evaluated" for row in timeout_snap["rows"])
    assert "Not evaluated" in timeout_snap["evaluationExplanation"]
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    jspage.click("#atlasJsCurriculumRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.click("#atlasJsStop")
    wait_until(
        jspage,
        "document.getElementById('atlasJsCurriculumEvaluationOverall')?.dataset.curriculumOutcome === 'not-evaluated' && !document.getElementById('atlasJsCurriculumEvaluationRunning')",
        timeout=15000,
    )
    stopped = curriculum_snapshot(jspage)
    assert stopped["status"] == "not-evaluated" and stopped["outcome"] == "not-evaluated"
    assert "stopped" in stopped["evaluationExplanation"].lower() or "stopped" in stopped["evalPanelText"].lower()
    recovered = run_curriculum_tests(jspage, code=items["atlas.js-variables-types"]["solutionCode"])
    assert recovered["status"] == "passed"
    assert jspage.errors == []


def test_curriculum_module2_stale_results_and_no_durable_credit(jspage):
    """Editing, changing the activity, or editing during execution clears or
    discards Module 2 results. Passing Module 2 runs, including with hints, is
    saved only in the versioned JavaScript section of ATLAS IndexedDB; it never
    writes HTML/CSS records, localStorage or the durable passport."""
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_before = atlas_db_state(jspage)
    storage_before = storage_snapshot(jspage)
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_before = jspage.inner_text("#atlasPassport")
    act(jspage, "lab")
    jspage.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    wait_until(jspage, "!!document.querySelector('[data-action=\"atlas-js-open\"]')")
    act(jspage, "atlas-js-open")
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "!!document.getElementById('atlasJsActivityHint1')")
    passed = run_curriculum_tests(jspage, code=solution, activity="atlas.js-variables-types")
    assert passed["status"] == "passed" and passed["outcome"] == "with-help"
    # Editing clears the displayed result and shows a Module 2 stale notice.
    jspage.fill("#atlasJsCode", "// edited\n" + solution)
    wait_until(
        jspage,
        "!document.getElementById('atlasJsCurriculumEvaluationOverall') && "
        "document.getElementById('atlasJsCurriculumEvaluationNotice')?.innerText.includes('cleared')",
    )
    edited = curriculum_snapshot(jspage)
    assert edited["rows"] == [] and edited["status"] is None and edited["empty"] is False
    assert "Module 2" in edited["notice"]
    assert "not the result of the current editor text" in edited["notice"]
    assert "Module 2" in edited["discard"]
    assert "not the result of the current editor text" in edited["discard"]
    # Changing the activity clears a displayed result too.
    rerun = run_curriculum_tests(jspage, code=solution)
    assert rerun["status"] == "passed"
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, "document.getElementById('atlasJsCurriculumEvaluationNotice')?.innerText.includes('Module 2 item selected')")
    changed = curriculum_snapshot(jspage)
    assert changed["rows"] == [] and changed["status"] is None
    assert "Module 2 item selected" in changed["notice"]
    # Code change during a running evaluation discards the arriving result.
    select_activity(jspage, "atlas.js-variables-types")
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    jspage.click("#atlasJsCurriculumRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.fill("#atlasJsCode", solution)
    wait_until(jspage, "document.getElementById('atlasJsCurriculumEvaluationRunning')?.innerText.includes('discarded')")
    jspage.click("#atlasJsStop")
    wait_until(
        jspage,
        "document.getElementById('atlasJsCurriculumEvaluationNotice')?.innerText.includes('discarded') && !document.getElementById('atlasJsCurriculumEvaluationRunning')",
        timeout=15000,
    )
    discarded = curriculum_snapshot(jspage)
    assert discarded["status"] is None and discarded["rows"] == [] and discarded["running"] is False
    assert "discarded and are not displayed for the current code" in discarded["notice"]
    # Module 2 persistence is confined to the versioned JavaScript section of
    # ATLAS IndexedDB. HTML/CSS records and localStorage remain untouched; the
    # confirmed @3 attempts are projected into durable local skill credit.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_after = atlas_db_state(jspage)
    storage_after = storage_snapshot(jspage)
    assert db_after["state"] is not None and db_after["meta"] is not None
    assert db_after["meta"]["schema"] == "skilltrail.atlas" and db_after["meta"]["version"] == 2
    doc = db_after["state"]["doc"]
    assert doc["schema"] == "skilltrail.atlas" and doc["version"] == 2
    before_doc = (db_before["state"] or {}).get("doc") or {}
    for key in ("attempts", "helpEvents"):
        assert doc[key] == before_doc.get(key, []), f"Module 2 must not write HTML/CSS {key}"
    assert doc["revisions"] == before_doc.get("revisions", {}), "Module 2 must not write HTML/CSS revisions"
    assert doc["drafts"] == before_doc.get("drafts", {}), "Module 2 must not write HTML/CSS drafts"
    assert doc["javascript"]["schema"] == "skilltrail.atlas.javascript" and doc["javascript"]["version"] == 2
    js_data = doc["javascript"]
    assert js_data["drafts"]["atlas.js-variables-types"]["code"]
    assert js_data["revisions"]["atlas.js-variables-types"]
    assert js_data["attempts"], "Run tests is saved as evaluated Module 2 attempts"
    assert any(a["status"] == "passed" and a["outcome"] == "with-help" for a in js_data["attempts"])
    assert js_data["assistanceEvents"], "Hints opened for Module 2 are stored as assistance events"
    assert all(a["status"] == "passed" for a in js_data["attempts"]), "discarded/interrupted runs never become saved successes"
    assert storage_after["local"] == storage_before["local"], "Module 2 persistence must not write localStorage"
    allowed_session = set(storage_before["session"]) | {
        "skilltrail.atlas.js.draft",
        "skilltrail.atlas.js.pending-assistance",
    }
    assert set(storage_after["session"]) <= allowed_session
    evidence = jspage.evaluate("""async (d) => {
      const m = await import('/atlas/contract.mjs');
      return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d) };
    }""", doc)
    assert evidence["credited"] == {"web.js-variables-types.apply": {"independent": False, "withHelp": True, "attempts": 2}}
    assert evidence["evidence"]["totals"]["attempts"] == 2
    js_rows = [a for a in evidence["evidence"]["attempts"] if a.get("source") == "javascript"]
    assert len(js_rows) == 2 and all(a["durable"] is True and a["creditedSkills"] == ["web.js-variables-types.apply"] for a in js_rows)
    assert not any(b["id"] == "js-discarded" for b in evidence["evidence"]["attempts"])
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'with-help'")
    passport_after = jspage.inner_text("#atlasPassport")
    assert passport_after != passport_before
    assert "web.js-variables-types.apply" in passport_after
    row = jspage.locator('[data-atlas-skill="web.js-variables-types.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "with-help"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Solved with guidance", "0", "2", "0"]
    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert jspage.errors == []


def test_curriculum_module2_review_m2_001_gates_prevent_demonstrated_skills_after_timeout(jspage):
    """ATLAS JS CURRICULUM REVIEW 01 M2-001: a timeout in the last project
    scenario must leave global status/outcome not-evaluated, both mandatory
    gates not passed and every skill not-evaluated while keeping individual
    passed diagnostics visible for the learner."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-order-engine"]["solutionCode"]
    timeout_code = solution.replace("function validateOrder(order) {\n", "function validateOrder(order) {\n  while (true) { }\n")
    assert timeout_code != solution
    snap = run_curriculum_tests(jspage, code=timeout_code, activity="atlas.js-order-engine", timeout=30000)
    assert snap["status"] == "not-evaluated" and snap["outcome"] == "not-evaluated", snap["overall"]
    assert "Not evaluated" in snap["overall"]
    assert "Not evaluated" in snap["evaluationExplanation"]
    gates = {check["id"]: check["status"] for check in snap["checks"]}
    assert gates["sync-subset"] == "not-evaluated"
    assert gates["observations-valid"] == "not-evaluated"
    assert len(snap["skills"]) == 5
    assert all(skill["status"] == "not-evaluated" for skill in snap["skills"]), snap["skills"]
    assert not any(skill["status"] == "demonstrated" for skill in snap["skills"])
    assert len(snap["rows"]) == 37
    passed_rows = [row for row in snap["rows"] if row["status"] == "passed"]
    not_evaluated_rows = [row for row in snap["rows"] if row["status"] == "not-evaluated"]
    assert len(passed_rows) == 14, [row["id"] for row in passed_rows]
    assert len(not_evaluated_rows) == 23
    assert any(row["id"] == "order-regular" and row["status"] == "passed" for row in passed_rows)
    assert all("Expected:" in row["text"] and "Obtained:" in row["text"] for row in passed_rows)
    assert any(row["id"] == "validation-valid" and row["status"] == "not-evaluated" for row in not_evaluated_rows)
    assert "No test or skill is considered demonstrated" in snap["evaluationExplanation"]
    assert "Solved on your own" not in snap["overall"] and "Partial completion" not in snap["overall"]
    assert jspage.errors == []


def test_curriculum_module2_review_m2_002_solution_consultation_assistance_keyboard_and_no_silent_clear(jspage):
    """ATLAS JS CURRICULUM REVIEW 01 M2-002: the reference solution is a
    keyboard-accessible disclosure explicitly tracked as assistance distinct
    from hints, making later evaluations non-independent for that activity,
    never rewriting a displayed attempt and never cleared silently by Reset or
    an activity change; since ATLAS JS PERSISTENCE 01 the same counters are
    mirrored in the local JavaScript persistence events."""
    open_js_workspace(jspage)
    items = curriculum_content(jspage)["items"]
    select_activity(jspage, "atlas.js-variables-types")
    initial = curriculum_snapshot(jspage)
    assert initial["solutionWrapper"] == {"open": "false", "consulted": "false", "consultations": "0", "events": "0"}
    assert initial["toggleExists"] is True
    assert jspage.locator("#atlasJsSolution summary").count() == 0
    assert initial["toggleText"] == "Show reference solution"
    assert initial["toggleExpanded"] == "false" and initial["toggleControls"] == "atlasJsSolutionContent"
    assert initial["contentHidden"] is True
    assert initial["hintCount"] == "0" and initial["hintLabel"] == "Show hint 1 of 3"

    # Independent attempt displayed before any consultation.
    independent = run_curriculum_tests(jspage, code=items["atlas.js-variables-types"]["solutionCode"])
    assert independent["status"] == "passed" and independent["outcome"] == "independent"
    assert independent["overallSolutionConsulted"] == "false" and independent["overallSolutionConsultations"] == "0"
    assert independent["hintsUsed"] == "0"

    # Open the reference solution from the keyboard (real button, Enter).
    jspage.focus("#atlasJsToggleSolution")
    jspage.keyboard.press("Enter")
    wait_until(jspage, "document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-expanded') === 'true'")
    opened = curriculum_snapshot(jspage)
    assert opened["solutionWrapper"] == {"open": "true", "consulted": "true", "consultations": "1", "events": "1"}
    assert opened["toggleText"] == "Hide reference solution" and opened["contentHidden"] is False
    assert "Reference solution consulted" in opened["solutionNotice"]
    assert "independent success" in opened["solutionNotice"]
    # Opening a hint is a distinct assistance counter (still 0 here).
    assert opened["hintCount"] == "0"
    # The displayed attempt is not rewritten retroactively.
    assert opened["status"] == "passed" and opened["outcome"] == "independent"
    assert opened["overallSolutionConsulted"] == "false" and opened["overallSolutionConsultations"] == "0"
    assert "not rewritten retroactively" in opened["solutionNotice"]

    # Space closes without recording; Space reopens and records a second
    # consultation. Focus stays on the toggle button for keyboard users.
    assert jspage.evaluate("document.activeElement?.id || null") == "atlasJsToggleSolution"
    jspage.keyboard.press("Space")
    wait_until(jspage, "document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-expanded') === 'false'")
    closed = curriculum_snapshot(jspage)
    assert closed["solutionWrapper"] == {"open": "false", "consulted": "true", "consultations": "1", "events": "1"}
    assert closed["contentHidden"] is True
    assert jspage.evaluate("document.activeElement?.id || null") == "atlasJsToggleSolution"
    jspage.keyboard.press("Space")
    wait_until(jspage, "document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-expanded') === 'true'")
    reopened = curriculum_snapshot(jspage)
    assert reopened["solutionWrapper"] == {"open": "true", "consulted": "true", "consultations": "2", "events": "2"}

    # Reset clears the displayed result but never silently clears assistance.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumEvaluationOverall')")
    after_reset = curriculum_snapshot(jspage)
    assert after_reset["status"] is None and after_reset["rows"] == []
    assert after_reset["solutionWrapper"] == {"open": "true", "consulted": "true", "consultations": "2", "events": "2"}
    assert after_reset["hintCount"] == "0"

    # Changing activity keeps per-activity state distinct and does not erase it.
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, "document.getElementById('atlasJsCurriculumEvaluationNotice')?.innerText.includes('Module 2 item selected')")
    other_activity = curriculum_snapshot(jspage)
    assert other_activity["solutionWrapper"] == {"open": "false", "consulted": "false", "consultations": "0", "events": "0"}
    assert "remain counted" in other_activity["notice"]
    select_activity(jspage, "atlas.js-variables-types")
    back = curriculum_snapshot(jspage)
    assert back["solutionWrapper"] == {"open": "true", "consulted": "true", "consultations": "2", "events": "2"}

    # Later evaluation for the consulted activity is never independent.
    assisted = run_curriculum_tests(jspage, code=items["atlas.js-variables-types"]["solutionCode"])
    assert assisted["status"] == "passed" and assisted["outcome"] == "with-help"
    assert assisted["hintsUsed"] == "0"
    assert assisted["overallSolutionConsulted"] == "true" and assisted["overallSolutionConsultations"] == "2"
    assert "Solved with guidance" in assisted["overall"]
    assert "Solved on your own" not in assisted["overall"]
    assert "reference solution consulted in this tab (2 consultations)" in assisted["evaluationExplanation"]

    # Hints and solution consultation are distinct counters and combine in the
    # next evaluation of another activity.
    select_activity(jspage, "atlas.js-conditions")
    wait_until(jspage, "!document.getElementById('atlasJsShowHint')?.disabled")
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "!!document.getElementById('atlasJsActivityHint1')")
    hint_only = curriculum_snapshot(jspage)
    assert hint_only["hintCount"] == "1" and hint_only["solutionWrapper"]["consultations"] == "0"
    jspage.focus("#atlasJsToggleSolution")
    jspage.keyboard.press("Enter")
    wait_until(jspage, "document.getElementById('atlasJsToggleSolution')?.getAttribute('aria-expanded') === 'true'")
    both_live = curriculum_snapshot(jspage)
    assert both_live["hintCount"] == "1"
    assert both_live["solutionWrapper"] == {"open": "true", "consulted": "true", "consultations": "1", "events": "1"}
    both = run_curriculum_tests(jspage, code=items["atlas.js-conditions"]["solutionCode"])
    assert both["status"] == "passed" and both["outcome"] == "with-help"
    assert both["hintsUsed"] == "1" and both["overallSolutionConsulted"] == "true" and both["overallSolutionConsultations"] == "1"
    assert "1 hint opened in this tab" in both["evaluationExplanation"]
    assert "the reference solution consulted in this tab (1 consultation)" in both["evaluationExplanation"]
    assert jspage.errors == []


def test_curriculum_module2_review_m2_003_debugging_starter_free_run_reproduces_type_error(jspage):
    """ATLAS JS CURRICULUM REVIEW 01 M2-003: loading the debugging starter and
    clicking the free Run button reproduces the announced TypeError with a
    friendly diagnostic and line/column, while Run stays free execution and Run
    tests still fails the starter through the mapped runtime error."""
    open_js_workspace(jspage)
    select_activity(jspage, "atlas.js-debugging")
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('console.log(orderStatus(100, 1, false));')")
    loaded = curriculum_snapshot(jspage)
    assert "const details = null" in loaded["code"]
    assert loaded["code"].rstrip().endswith("console.log(orderStatus(100, 1, false));")
    assert loaded["status"] is None and loaded["rows"] == [] and loaded["empty"] is True
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")
    jspage.click("#atlasJsRun")
    wait_run_done(jspage)
    ran = curriculum_snapshot(jspage)
    assert ran["runStatus"] == "error"
    assert "Execution error (error)" in ran["runSummary"]
    assert "TypeError" in ran["runError"]
    assert "Type problem" in ran["runError"]
    assert "cannot read property 'total' of null" in ran["runError"]
    assert "(line 3, column 14)" in ran["runError"]
    assert "Technical: TypeError" in ran["runError"]
    assert ran["runConsole"] == []
    # Free execution remains distinct from evaluation: no Module 2 result appears.
    assert ran["status"] is None and ran["outcome"] is None and ran["rows"] == []
    assert ran["empty"] is True
    assert ran["pilotOverallCount"] == 0
    assert "Run = free execution only" in ran["version"]
    # Run tests still evaluates the starter and maps the runtime failure.
    evaluated = run_curriculum_tests(jspage)
    assert evaluated["status"] == "failed" and evaluated["outcome"] == "failed"
    assert len(evaluated["rows"]) == 7 and all(row["status"] == "failed" for row in evaluated["rows"])
    assert "raised an error" in evaluated["rows"][0]["text"]
    assert "TypeError" in evaluated["rows"][0]["text"]
    assert "null" in evaluated["rows"][0]["text"]
    assert jspage.errors == []


def test_curriculum_module2_review_m2_004_m2_005_mutation_caught_fixed_validation_and_regular_label(jspage):
    """ATLAS JS CURRICULUM REVIEW 01 M2-004/M2-005: removing the member boolean
    check from the official project solution is caught by fixed validation
    scenarios (not only a random generated mutation), keeps a legitimate
    partial outcome, and the order-regular row displays its corrected free
    shipping label with the correct 83 result."""
    open_js_workspace(jspage)
    items = curriculum_content(jspage)["items"]
    solution = items["atlas.js-order-engine"]["solutionCode"]
    removed_line = '  if (typeof order.customer.member !== "boolean") {\n    return false;\n  }\n'
    assert removed_line in solution
    mutated = solution.replace(removed_line, "")
    snap = run_curriculum_tests(jspage, code=mutated, activity="atlas.js-order-engine")
    assert snap["status"] == "failed" and snap["outcome"] == "partial", snap["overall"]
    assert "Partial completion" in snap["overall"]
    assert "atlas-js-module2@3" in snap["version"]
    assert "atlas:atlas.js-order-engine@3" in snap["version"]
    assert len(snap["rows"]) == 37
    passed = [row for row in snap["rows"] if row["status"] == "passed"]
    failed = [row for row in snap["rows"] if row["status"] != "passed"]
    assert len(passed) == 35 and len(failed) == 2, [row["id"] for row in failed]
    failed_ids = sorted(row["id"] for row in failed)
    assert failed_ids == ["validation-member-missing", "validation-member-wrong-type"]
    fixed_validation = [row for row in snap["rows"] if row["id"].startswith("validation-") and row["kind"] == "fixed"]
    assert len(fixed_validation) == 18
    assert all(row["status"] == "passed" for row in fixed_validation if row["id"] not in failed_ids)
    assert all(row["kind"] == "fixed" for row in failed), "fixed validation scenarios catch the omitted rule independently of generated-5"
    assert len([row for row in snap["rows"] if row["kind"] == "generated"]) == 5
    checks = {check["id"]: check["status"] for check in snap["checks"]}
    assert checks["project-order-validation"] == "failed"
    assert checks["sync-subset"] == "passed" and checks["observations-valid"] == "passed"
    assert checks["project-subtotal"] == "passed" and checks["project-order-total"] == "passed"
    skills = {skill["id"]: skill["status"] for skill in snap["skills"]}
    assert skills["web.js-variables-types.apply"] == "not-demonstrated"
    assert skills["web.js-functions.apply"] == "not-demonstrated"
    assert skills["web.js-operators-metrics.apply"] == "demonstrated"
    assert skills["web.js-conditions.apply"] == "demonstrated"
    assert skills["web.js-arrays-objects.apply"] == "demonstrated"
    regular = next(row for row in snap["rows"] if row["id"] == "order-regular")
    assert regular["status"] == "passed" and regular["kind"] == "fixed"
    assert "non-member above 75 with free shipping and no discount" in regular["text"]
    assert "paid shipping" not in regular["text"].lower()
    assert "Expected: 83" in regular["text"] and "Obtained: 83" in regular["text"]
    assert jspage.errors == []


def wait_js_db(p, predicate, timeout=15000):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            state = atlas_db_state(p)
            if predicate(state):
                return state
            last = state
        except Exception as exc:
            last = exc
        time.sleep(0.05)
    shown = p.evaluate("[document.getElementById('atlasSaveStatus')?.dataset.saveState, document.getElementById('atlasSaveStatus')?.innerText]")
    raise AssertionError(f"timed out waiting for JavaScript database state; the page says {shown}; last={last!r}")


def js_doc_of(state):
    return ((state or {}).get("state") or {}).get("doc") or {}


def js_section(state):
    return js_doc_of(state).get("javascript") or {}


def session_js_drafts(p):
    return json.loads(p.evaluate("sessionStorage.getItem('skilltrail.atlas.js.draft')") or "{}")


def session_pending_assistance(p):
    return json.loads(p.evaluate("sessionStorage.getItem('skilltrail.atlas.js.pending-assistance')") or "[]")


def test_persistence_module2_autosave_independent_drafts_starter_restore_and_reload(jspage):
    """LOT B: Module 2 autosave, independent per-activity drafts with Unicode,
    starter without silent loss, revision restore and reload restoration."""
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    content = curriculum_content(jspage)
    variables = content["items"]["atlas.js-variables-types"]
    operators = content["items"]["atlas.js-operators-metrics"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code", "").startswith("function productPriceLabel"))
    code_v = "// Draft variables é 漢 😀\n" + variables["starterCode"] + "\n// variables marker\n"
    jspage.fill("#atlasJsCode", code_v)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved' && document.getElementById('atlasJsSavedState')?.innerText.includes('autosaved on this device')")
    state_v = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code_v)
    assert any(r["code"] == code_v for r in js_section(state_v)["revisions"]["atlas.js-variables-types"])
    assert "é 漢 😀" in js_section(state_v)["drafts"]["atlas.js-variables-types"]["code"]
    assert "Saved Module 2 work" in jspage.inner_text("#atlasJsPersistencePanel")
    assert "Confirmed saved @3 attempts can credit local JavaScript skills" in jspage.inner_text("#atlasJsPersistencePanel")
    assert "experimental @1/@2 attempts remain history only and are never credited" in jspage.inner_text("#atlasJsPersistencePanel")
    assert not jspage.locator("#atlasJsAttemptHistory li").count(), "autosave never creates an evaluated attempt"

    # Independent draft for another Module 2 item.
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
    code_o = "// Draft operators 漢字\n" + operators["starterCode"] + "\n// operators marker\n"
    jspage.fill("#atlasJsCode", code_o)
    wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == code_o)
    state_o = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code_v and js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == code_o)
    assert "é 漢 😀" in js_section(state_o)["drafts"]["atlas.js-variables-types"]["code"]
    assert "漢字" in js_section(state_o)["drafts"]["atlas.js-operators-metrics"]["code"]

    # Loading starter keeps the previous code as a revision (no silent loss).
    select_activity(jspage, "atlas.js-variables-types")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(code_v)}")
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(variables['starterCode'])}")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('previous code was kept as a saved revision')")
    state_start = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == variables["starterCode"])
    revisions = js_section(state_start)["revisions"]["atlas.js-variables-types"]
    assert any(r["code"] == code_v for r in revisions), "starter load keeps previous code as a revision"
    assert any(r["kind"] == "start" and r["code"] == variables["starterCode"] for r in revisions)
    assert revisions[-1]["at"] >= revisions[-2]["at"]

    # Restore an older revision: current code is preserved before the restore revision.
    old_revision = next(r for r in revisions if r["code"] == code_v)
    jspage.locator(f'[data-action="atlas-js-restore-revision:{old_revision["id"]}"]').first.click()
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(code_v)}")
    state_restore = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code_v and any(r["kind"] == "restore" for r in js_section(s).get("revisions", {}).get("atlas.js-variables-types", [])))
    revisions = js_section(state_restore)["revisions"]["atlas.js-variables-types"]
    assert any(r["kind"] == "restore" and r["code"] == code_v for r in revisions)
    assert any(r["code"] == variables["starterCode"] for r in revisions), "restoring keeps the previous starter revision"

    # Reset execution session never clears saved work; reload restores activity and code.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Saved JavaScript drafts')")
    assert js_section(atlas_db_state(jspage))["drafts"]["atlas.js-variables-types"]["code"] == code_v
    assert js_section(atlas_db_state(jspage))["drafts"]["atlas.js-operators-metrics"]["code"] == code_o
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('variables marker')")
    assert jspage.input_value("#atlasJsCode") == code_v, "reload restores saved draft and last selected activity"
    assert jspage.locator("#atlasJsActivity").input_value() == "atlas.js-variables-types"
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(code_o)}")
    assert "é 漢 😀" in js_section(atlas_db_state(jspage))["drafts"]["atlas.js-variables-types"]["code"]
    assert jspage.errors == []


def test_persistence_module2_attempts_assistance_no_free_run_and_no_passport_credit(jspage):
    """LOT C/D/G + JS SKILL PASSPORT 01: only real Run tests attempts are saved with
    individual results, gates, referential version, seed and assistance; free Run
    never creates an attempt; assistance is non-retroactive and never reset
    silently; confirmed @3 attempts credit only demonstrated skills."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "!!document.getElementById('atlasJsActivityHint1')")
    jspage.click("#atlasJsToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsSolutionContent')?.hidden === false")
    wait_js_db(jspage, lambda s: len(js_section(s).get("assistanceEvents", [])) == 2)
    jspage.click("#atlasJsToggleSolution")  # closing does not add another consultation
    snap = run_curriculum_tests(jspage, code=solution, activity="atlas.js-variables-types")
    assert snap["status"] == "passed" and snap["outcome"] == "with-help"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device in the local ATLAS history')")
    state1 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1)
    js = js_section(state1)
    attempt1 = js["attempts"][0]
    assert attempt1["activityId"] == "atlas.js-variables-types" and attempt1["version"] == 3
    assert attempt1["evaluationRef"] == "atlas:atlas.js-variables-types@3"
    assert attempt1["seed"] == 20261220 and attempt1["status"] == "passed" and attempt1["outcome"] == "with-help"
    assert attempt1["hintsUsed"] == 1 and attempt1["solutionConsultations"] == 1 and attempt1["assistance"] == "with-help"
    assert attempt1["gates"] == {"sync-subset": "passed", "observations-valid": "passed"}
    assert attempt1["total"] == 7 and len(attempt1["results"]) == 7 and all(r["status"] == "passed" for r in attempt1["results"])
    assert len(attempt1["assistanceEventIds"]) == 2
    assert attempt1["codeRevisionId"] in {r["id"] for r in js["revisions"]["atlas.js-variables-types"] if r["kind"] == "check"}
    assert len(js["assistanceEvents"]) == 2 and {e["kind"] for e in js["assistanceEvents"]} == {"hint-opened", "solution-consulted"}
    assert all(e["durable"] is True and e["persisted"] is True for e in js["assistanceEvents"])
    history_item = jspage.locator("#atlasJsAttemptHistory li").first
    assert history_item.get_attribute("data-js-attempt-status") == "passed"
    assert history_item.get_attribute("data-js-attempt-outcome") == "with-help"
    assert history_item.get_attribute("data-js-attempt-ref") == "atlas:atlas.js-variables-types@3"
    assert history_item.get_attribute("data-js-attempt-credit") == "durable-local-when-confirmed"
    history_text = history_item.inner_text()
    assert "seed 20261220" in history_text and "gates: sync-subset passed, observations-valid passed" in history_text
    assert "assistance: 1 hint, 1 solution consultation" in history_text and "Individual results (7)" in history_text
    assert "Confirmed saved @3 attempts can credit local JavaScript skills" in jspage.inner_text("#atlasJsPersistencePanel")
    assert "never a professional certification" in jspage.inner_text("#atlasJsPersistencePanel")

    # Free Run executes the diagnostic only and never creates a saved attempt.
    run_js(jspage, solution)
    time.sleep(0.4)
    assert len(js_section(atlas_db_state(jspage))["attempts"]) == 1, "free Run is never saved as an evaluated attempt"

    # Consulting the solution after the stored attempt is non-retroactive: the
    # old attempt keeps 1 consultation; the next attempt records 2.
    jspage.click("#atlasJsToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '2'")
    wait_js_db(jspage, lambda s: len(js_section(s).get("assistanceEvents", [])) == 3)
    mid = js_section(atlas_db_state(jspage))
    assert mid["attempts"][0]["solutionConsultations"] == 1, "later consultation never rewrites a stored attempt"
    snap2 = run_curriculum_tests(jspage, code=solution)
    assert snap2["status"] == "passed" and snap2["outcome"] == "with-help"
    state2 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 2)
    attempts = js_section(state2)["attempts"]
    assert attempts[0]["solutionConsultations"] == 1 and attempts[1]["solutionConsultations"] == 2
    assert attempts[0]["codeRevisionId"] != attempts[1]["codeRevisionId"]
    assert jspage.locator("#atlasJsAttemptHistory li").count() == 2

    # Reset, starter load and activity change never reset saved assistance.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Execution session reset')")
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-solution-consultations") == "2"
    select_activity(jspage, "atlas.js-operators-metrics")
    select_activity(jspage, "atlas.js-variables-types")
    wait_until(jspage, "document.getElementById('atlasJsActivityHint1') !== null")
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-solution-consultations") == "2"
    assert "Show hint 2 of 3" in jspage.inner_text("#atlasJsShowHint")
    wait_js_db(jspage, lambda s: js_section(s).get("preferences", {}).get("lastActivityId") == "atlas.js-variables-types")

    # Reload restores attempts, assistance counters and hint content.
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasJsActivity')?.value === 'atlas.js-variables-types'")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '2'")
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
    assert "Show hint 2 of 3" in jspage.inner_text("#atlasJsShowHint")
    assert jspage.locator("#atlasJsAttemptHistory li").count() == 2
    assert "2 saved code revision" not in jspage.inner_text("#atlasJsSavedState")
    state_reload = atlas_db_state(jspage)
    assert len(js_section(state_reload)["attempts"]) == 2

    # Confirmed durable @3 attempts appear as local skill credit in the passport.
    evidence = jspage.evaluate("""async (d) => {
      const m = await import('/atlas/contract.mjs');
      return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d) };
    }""", js_doc_of(state_reload))
    assert evidence["credited"] == {"web.js-variables-types.apply": {"independent": False, "withHelp": True, "attempts": 2}}
    assert evidence["evidence"]["totals"]["attempts"] == 2
    js_rows = [a for a in evidence["evidence"]["attempts"] if a.get("source") == "javascript"]
    assert len(js_rows) == 2 and all(a["durable"] is True and a["experimental"] is False for a in js_rows)
    assert all(a["creditedSkills"] == ["web.js-variables-types.apply"] for a in js_rows)
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    assert "Saved JavaScript Module 2 work on this device" in jspage.inner_text("#atlasJsPersistenceNotice")
    assert "Open the experimental JavaScript workspace to continue" in jspage.inner_text("#atlasJsPersistenceNotice")
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'with-help'")
    passport = jspage.inner_text("#atlasPassport")
    assert "web.js-variables-types.apply" in passport
    row = jspage.locator('[data-atlas-skill="web.js-variables-types.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "with-help"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Solved with guidance", "0", "2", "0"]
    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert "No ATLAS attempt recorded yet" not in passport
    assert jspage.errors == []


def test_persistence_module2_quota_failure_never_confirms_optimistic_attempt_and_recovers(jspage):
    """LOT F: quota failure keeps the saved document unchanged, never confirms
    an optimistic Run tests attempt, preserves the draft in sessionStorage and
    replays it as a new revision after reload."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    saved_code = "// saved before quota\n" + solution
    jspage.fill("#atlasJsCode", saved_code)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    before = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == saved_code)
    assert js_section(before)["attempts"] == []

    jspage.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state') throw new DOMException('Synthetic JavaScript quota', 'QuotaExceededError');
        return orig.call(this, value, key);
      };
    }""")
    failed_code = "// quota edit 漢 😀\n" + solution
    jspage.fill("#atlasJsCode", failed_code)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'storage-error' && document.getElementById('atlasSaveStatus').innerText.includes('Not saved')")
    assert "Storage error" in jspage.inner_text("#atlasSaveStatus")
    assert jspage.input_value("#atlasJsCode") == failed_code, "unsaved code stays in the editor"
    assert js_section(atlas_db_state(jspage))["drafts"]["atlas.js-variables-types"]["code"] == saved_code
    draft_map = session_js_drafts(jspage)
    assert draft_map["atlas.js-variables-types"]["code"] == failed_code

    # Run tests still gives a live diagnostic, but the failed write is marked
    # Not saved and never appears in saved history.
    snap = run_curriculum_tests(jspage, code=failed_code, activity="atlas.js-variables-types")
    assert snap["status"] == "passed"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Not saved')")
    notice = jspage.inner_text("#atlasJsCurriculumSaveNotice")
    assert "live diagnostic only" in notice and "does not appear in saved history" in notice
    after_failure = atlas_db_state(jspage)
    assert after_failure == before, "quota failure leaves state/meta/rev byte-for-byte unchanged"
    assert js_section(after_failure)["attempts"] == []
    assert jspage.locator("#atlasJsAttemptHistoryEmpty").count() == 1, "unconfirmed optimistic attempt is not shown as saved history"
    assert "Not saved" in jspage.inner_text("#atlasSaveStatus")

    # Restore storage and reload: pending draft is replayed as a new import
    # revision and the saved work remains readable.
    jspage.evaluate("() => { IDBObjectStore.prototype.put = window.__origPut; }")
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(failed_code)}")
    recovered = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == failed_code)
    js = js_section(recovered)
    assert js["attempts"] == [], "a failed persistence attempt is never transformed into a saved attempt after reload"
    revisions = js["revisions"]["atlas.js-variables-types"]
    assert any(r["code"] == saved_code for r in revisions), "previous saved code remains in history"
    assert any(r["kind"] == "import" and r["code"] == failed_code for r in revisions), "pending draft restored as a new import revision"
    wait_until(jspage, "document.getElementById('atlasStorageNotice')?.innerText.includes('restored as new revisions')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    assert jspage.errors == []


def test_persistence_module2_interrupted_transaction_reports_not_saved_and_keeps_pending_draft(jspage):
    """LOT F: an aborted/interrupted IndexedDB transaction is reported honestly
    and the pending JavaScript draft survives in sessionStorage for replay."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    operators = content["items"]["atlas.js-operators-metrics"]
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
    first_code = "// first operators revision\n" + operators["starterCode"]
    jspage.fill("#atlasJsCode", first_code)
    before = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == first_code)

    jspage.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state') throw new DOMException('Synthetic interrupted JavaScript transaction', 'AbortError');
        return orig.call(this, value, key);
      };
    }""")
    second_code = "// interrupted edit\n" + operators["starterCode"]
    jspage.fill("#atlasJsCode", second_code)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'storage-error'")
    status_text = jspage.inner_text("#atlasSaveStatus")
    assert "Storage error" in status_text and "interrupted before confirmation" in status_text and "Not saved" in status_text
    assert jspage.input_value("#atlasJsCode") == second_code
    assert atlas_db_state(jspage) == before, "interrupted transaction leaves saved state/meta unchanged"
    assert session_js_drafts(jspage)["atlas.js-operators-metrics"]["code"] == second_code

    jspage.evaluate("() => { IDBObjectStore.prototype.put = window.__origPut; }")
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(second_code)}")
    recovered = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == second_code)
    revisions = js_section(recovered)["revisions"]["atlas.js-operators-metrics"]
    assert any(r["code"] == first_code for r in revisions)
    assert any(r["kind"] == "import" and r["code"] == second_code for r in revisions)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    assert jspage.errors == []


def test_persistence_two_tabs_read_only_resume_keeps_js_draft_and_pending_assistance(jspage):
    """LOT F: a second ATLAS tab is read-only for JavaScript too; typed draft
    and pending assistance stay in sessionStorage, then replay after explicit
    resume once the writer tab closes."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    operators = content["items"]["atlas.js-operators-metrics"]
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
    first_code = "// writer tab code\n" + operators["starterCode"]
    jspage.fill("#atlasJsCode", first_code)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    before = wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == first_code)

    other = jspage.context.new_page()
    other.set_default_timeout(15000)
    other_errors = []
    other.on("pageerror", lambda e: other_errors.append(str(e)))
    other.goto(jspage.url)
    other.wait_for_selector("#nav button")
    assert "Another tab" in other.locator("#warning").inner_text()
    open_js_workspace(other)
    wait_until(other, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'read-only'")
    assert "Read-only" in other.inner_text("#atlasSaveStatus")
    wait_until(other, f"document.getElementById('atlasJsCode')?.value === {json.dumps(first_code)}")
    readonly_code = "// read-only tab code\n" + operators["starterCode"]
    other.fill("#atlasJsCode", readonly_code)
    assert "Read-only" in other.inner_text("#atlasSaveStatus")
    assert "read-only tab code" in other.input_value("#atlasJsCode")
    assert session_js_drafts(other)["atlas.js-operators-metrics"]["code"] == readonly_code
    # Assistance opened in the read-only tab is pending in sessionStorage only.
    other.click("#atlasJsShowHint")
    wait_until(other, "!!document.getElementById('atlasJsActivityHint1')")
    pending_events = session_pending_assistance(other)
    assert len(pending_events) == 1 and pending_events[0]["itemId"] == "atlas.js-operators-metrics"
    assert pending_events[0]["kind"] == "hint-opened" and pending_events[0]["hintIndex"] == 1
    assert other.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
    # No JavaScript write reached IndexedDB from the read-only tab.
    assert atlas_db_state(other) == before
    assert other.locator('[data-action="resume-writing"]').count() == 0

    # Close the writer tab; explicit resume replays the draft and assistance.
    jspage.close()
    other.locator('[data-action="resume-writing"]').wait_for(timeout=10000)
    other.locator('[data-action="resume-writing"]').click()
    other.wait_for_selector("#nav button")
    assert "Another tab" not in other.locator("#warning").inner_text()
    open_js_workspace(other)
    wait_until(other, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    wait_until(other, f"document.getElementById('atlasJsCode')?.value === {json.dumps(readonly_code)}")
    state_after = wait_js_db(other, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == readonly_code and len(js_section(s).get("assistanceEvents", [])) == 1)
    js = js_section(state_after)
    revisions = js["revisions"]["atlas.js-operators-metrics"]
    assert any(r["code"] == first_code for r in revisions)
    assert any(r["kind"] == "import" and r["code"] == readonly_code for r in revisions)
    assert js["assistanceEvents"][0]["kind"] == "hint-opened" and js["assistanceEvents"][0]["hintIndex"] == 1
    assert session_pending_assistance(other) == []
    assert other.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
    assert "Show hint 2 of 3" in other.inner_text("#atlasJsShowHint")
    assert other_errors == []


def test_persistence_module2_native_backup_v2_js_roundtrip_double_import_conflicts_and_corruption(jspage, js_browser, js_origins, tmp_path):
    """LOT E: export/import native v2 with JavaScript data in a blank profile,
    idempotent double import, explicit conflict keeping current, corrupt JS
    references refused before write, Unicode preserved."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "!!document.getElementById('atlasJsActivityHint1')")
    code = "// Backup Unicode é 漢 😀\n" + solution
    snap = run_curriculum_tests(jspage, code=code, activity="atlas.js-variables-types")
    assert snap["status"] == "passed" and snap["outcome"] == "with-help"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    source_state = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1 and js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code)
    source_js = js_section(source_state)
    assert len(source_js["attempts"]) == 1 and len(source_js["assistanceEvents"]) == 1

    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    with jspage.expect_download() as dl:
        act(jspage, "atlas-export")
    backup_path = tmp_path / "atlas-js-v2.json"
    dl.value.save_as(str(backup_path))
    wait_until(jspage, "document.getElementById('atlasBackupStatus')?.innerText.includes('ATLAS backup complete')")
    backup = json.loads(backup_path.read_text(encoding="utf-8"))
    assert backup["format"] == "skilltrail.atlas.backup" and backup["version"] == 2
    assert backup["data"]["schema"] == "skilltrail.atlas" and backup["data"]["version"] == 2
    assert backup["data"]["javascript"] == source_js
    assert "é 漢 😀" in backup["data"]["javascript"]["drafts"]["atlas.js-variables-types"]["code"]

    # Blank profile (same loopback origin, fresh context) restores everything.
    ctx_b = js_browser.new_context(accept_downloads=True)
    b = _make_page(ctx_b, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_atlas(b)
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        b.set_input_files("#atlasImport", str(backup_path))
        b.wait_for_selector("#atlasImportBox")
        preview = b.inner_text("#atlasImportPreview")
        assert "ATLAS backup v2" in preview
        assert "JavaScript:" in preview and "1 assistance event" in preview
        assert "1 new record" in preview or "new records" in preview
        b.click('[data-action="atlas-import-confirm"]')
        wait_until(b, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        restored = wait_js_db(b, lambda s: js_section(s).get("attempts") and js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code)
        assert js_section(restored) == source_js
        b.reload()
        b.wait_for_selector("#nav button")
        open_js_workspace(b)
        wait_until(b, f"document.getElementById('atlasJsCode')?.value === {json.dumps(code)}")
        wait_until(b, "document.getElementById('atlasJsAttemptHistory')?.querySelectorAll('li').length === 1")
        assert "é 漢 😀" in b.input_value("#atlasJsCode")
        assert b.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "1"
        assert "Show hint 2 of 3" in b.inner_text("#atlasJsShowHint")
        item = b.locator("#atlasJsAttemptHistory li").first
        assert item.get_attribute("data-js-attempt-outcome") == "with-help"
        assert "atlas:atlas.js-variables-types@3" in item.inner_text()
        assert "assistance: 1 hint, 0 solution consultations" in item.inner_text()

        # Double import is idempotent and writes nothing.
        b.locator('[data-action="atlas-home"]').first.click()
        wait_until(b, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        before_second = atlas_db_state(b)
        b.set_input_files("#atlasImport", str(backup_path))
        b.wait_for_selector("#atlasImportBox")
        preview2 = b.inner_text("#atlasImportPreview")
        assert "0 new records" in preview2 and "JavaScript:" in preview2
        assert "Import 0 items" in preview2
        b.click('[data-action="atlas-import-confirm"]')
        wait_until(b, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        assert atlas_db_state(b) == before_second

        # Corrupt JS reference is refused as a whole before any write.
        corrupt = json.loads(json.dumps(backup))
        corrupt["data"]["javascript"]["attempts"][0]["codeRevisionId"] = "missing-revision"
        corrupt_path = tmp_path / "atlas-js-corrupt.json"
        corrupt_path.write_text(json.dumps(corrupt, ensure_ascii=False), encoding="utf-8")
        b.set_input_files("#atlasImport", str(corrupt_path))
        wait_until(b, "document.getElementById('atlasImportError')?.innerText.includes('missing code revision')")
        assert "Nothing imported" in b.inner_text("#atlasImportError")
        assert b.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(b) == before_second

        # JSP-001: incoherent evaluated attempts (failed check in a passed
        # attempt, bogus demonstrated skill) are refused before any write.
        corrupt_checks = json.loads(json.dumps(backup))
        for check in corrupt_checks["data"]["javascript"]["attempts"][0]["checks"]:
            if check["kind"] == "check":
                check["status"] = "failed"
                break
        corrupt_skill = json.loads(json.dumps(backup))
        corrupt_skill["data"]["javascript"]["attempts"][0]["skills"][0]["id"] = "web.js-forged.apply"
        for name, content in (("atlas-js-corrupt-check.json", corrupt_checks), ("atlas-js-corrupt-skill.json", corrupt_skill)):
            path = tmp_path / name
            path.write_text(json.dumps(content, ensure_ascii=False), encoding="utf-8")
            b.set_input_files("#atlasImport", str(path))
            wait_until(b, "document.getElementById('atlasImportError')?.innerText.includes('contradicts')")
            assert "Nothing imported" in b.inner_text("#atlasImportError")
            assert b.locator('[data-action="atlas-import-confirm"]').count() == 0
            assert atlas_db_state(b) == before_second

        # Local edit conflicts with an incoming draft: current version kept.
        open_js_workspace(b)
        local_code = "// local kept\n" + solution
        b.fill("#atlasJsCode", local_code)
        wait_js_db(b, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == local_code)
        b.locator('[data-action="atlas-home"]').first.click()
        wait_until(b, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        b.set_input_files("#atlasImport", str(backup_path))
        b.wait_for_selector("#atlasImportBox")
        conflict_preview = b.inner_text("#atlasImportPreview")
        assert "conflict" in conflict_preview and "js-draft" in conflict_preview
        b.click('[data-action="atlas-import-confirm"]')
        wait_until(b, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        assert "kept your current version" in b.inner_text("#atlasBackupStatus")
        after_conflict = atlas_db_state(b)
        assert js_section(after_conflict)["drafts"]["atlas.js-variables-types"]["code"] == local_code
        assert len(js_section(after_conflict)["attempts"]) == 1
        assert b.errors == []
    finally:
        ctx_b.close()


def test_persistence_v1_database_migration_and_legacy_native_backup_preserve_js(jspage, js_browser, js_origins, tmp_path):
    """LOT A/E/F: an existing skilltrail.atlas v1 database migrates in memory to
    v2 without losing HTML/CSS facts; first JS write persists v2; an old native
    v1 backup remains importable and never drops existing JavaScript data."""
    legacy_html = "<p>Legacy HTML é 漢 😀</p>"
    now = "2026-12-19T10:00:00.000Z"
    v1_state = {
        "schema": "skilltrail.atlas",
        "version": 1,
        "attempts": [
            {
                "id": "attempt-legacy-v999",
                "activityId": "atlas.html-document",
                "version": 999,
                "evaluationRef": "atlas:atlas.html-document@999",
                "at": now,
                "passed": True,
                "checks": [{"id": "legacy-check", "ok": True}],
                "helpEventIds": [],
                "outcome": "independent",
            }
        ],
        "helpEvents": [],
        "drafts": {"atlas.html-document": {"html": legacy_html, "css": "", "updatedAt": now}},
        "revisions": {"atlas.html-document": [{"id": "rev-legacy", "at": now, "kind": "import", "html": legacy_html, "css": ""}]},
    }
    ctx = js_browser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    try:
        # Seed a raw v1 database on the origin before opening ATLAS.
        p.goto(js_origins["academy"] + "/")
        p.wait_for_selector("#nav button")
        p.evaluate("""async (payload) => {
          const state = JSON.parse(payload);
          await new Promise((resolve, reject) => {
            const req = indexedDB.open('skilltrail-atlas', 1);
            req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
              const db = req.result;
              const tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ text: JSON.stringify(state), rev: 1 }, 'state');
              tx.objectStore('kv').put({ schema: 'skilltrail.atlas', version: 1, rev: 1, createdAt: state.drafts['atlas.html-document'].updatedAt, updatedAt: state.drafts['atlas.html-document'].updatedAt }, 'meta');
              tx.oncomplete = () => { db.close(); resolve(); };
              tx.onerror = () => { db.close(); reject(tx.error); };
            };
          });
        }""", json.dumps(v1_state, ensure_ascii=False))
        p.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        p.wait_for_selector("#nav button")
        open_js_workspace(p)
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        # Non-destructive read: the stored v1 document is not rewritten before a write.
        before = atlas_db_state(p)
        assert before["meta"]["version"] == 1 and js_doc_of(before)["version"] == 1
        assert js_doc_of(before)["drafts"]["atlas.html-document"]["html"] == legacy_html
        p.click("#atlasJsLoadActivityStarter")
        wait_until(p, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
        js_code = "// after migration é 漢 😀\n" + p.input_value("#atlasJsCode")
        p.fill("#atlasJsCode", js_code)
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        migrated = wait_js_db(p, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == js_code)
        assert migrated["meta"]["version"] == 2
        doc = js_doc_of(migrated)
        assert doc["version"] == 2 and doc["javascript"]["version"] == 2
        assert doc["drafts"]["atlas.html-document"]["html"] == legacy_html
        assert doc["attempts"][0]["evaluationRef"] == "atlas:atlas.html-document@999"
        assert doc["revisions"]["atlas.html-document"][0]["id"] == "rev-legacy"
        assert p.evaluate("""async (d) => {
          const m = await import('/atlas/contract.mjs');
          return m.creditedSkills(d);
        }""", doc) == {}

        # Old native v1 backup remains importable; it is migrated and never
        # drops the JavaScript draft/records already present in v2.
        legacy_backup = {"format": "skilltrail.atlas.backup", "version": 1, "exportedAt": "2026-12-19T10:00:01.000Z", "data": v1_state}
        backup_path = tmp_path / "legacy-v1.json"
        backup_path.write_text(json.dumps(legacy_backup, ensure_ascii=False), encoding="utf-8")
        p.locator('[data-action="atlas-home"]').first.click()
        wait_until(p, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        p.set_input_files("#atlasImport", str(backup_path))
        p.wait_for_selector("#atlasImportBox")
        preview = p.inner_text("#atlasImportPreview")
        assert "ATLAS backup v1" in preview
        p.click('[data-action="atlas-import-confirm"]')
        wait_until(p, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        after = js_doc_of(atlas_db_state(p))
        assert after["version"] == 2
        assert after["drafts"]["atlas.html-document"]["html"] == legacy_html
        assert after["javascript"]["drafts"]["atlas.js-variables-types"]["code"] == js_code
        assert "é 漢 😀" in after["javascript"]["drafts"]["atlas.js-variables-types"]["code"]
        assert p.errors == []
    finally:
        ctx.close()


def test_persistence_js_disabled_preserves_and_includes_existing_js_in_native_and_global_v2_backups(jspage, js_browser, js_origins, tmp_path):
    """LOT E: when the JavaScript editor is not requested again, pre-existing
    JavaScript data stays preserved and is included in native ATLAS v2 and
    global version 2 exports."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    jspage.click("#atlasJsShowHint")
    wait_until(jspage, "!!document.getElementById('atlasJsActivityHint1')")
    code = "// Disabled-mode preserved é 漢 😀\n" + solution
    snap = run_curriculum_tests(jspage, code=code, activity="atlas.js-variables-types")
    assert snap["status"] == "passed"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    source_state = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1 and js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == code)
    js_before = js_section(source_state)
    # Close the writer tab so the same profile reopens writable without the
    # JavaScript flag; sessionStorage is not relied upon here.
    ctx = jspage.context
    jspage.close()
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    try:
        # Same profile/origin, JavaScript editor disabled (only ?atlas=1).
        p.goto(js_origins["academy"] + "/?atlas=1")
        p.wait_for_selector("#nav button")
        open_atlas(p)
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_until(p, "!!document.getElementById('atlasJsPersistenceNotice')")
        notice = p.inner_text("#atlasJsPersistenceNotice")
        assert "Saved JavaScript Module 2 work on this device" in notice
        assert "preserved even when the JavaScript editor is disabled" in notice
        assert "1 draft" in notice and "1 evaluated attempt" in notice and "1 assistance event" in notice
        assert js_section(atlas_db_state(p)) == js_before, "disabled mode keeps existing JavaScript data intact"

        # Native v2 export includes JavaScript data even in disabled mode.
        with p.expect_download() as dl:
            act(p, "atlas-export")
        native_path = tmp_path / "disabled-native.json"
        dl.value.save_as(str(native_path))
        wait_until(p, "document.getElementById('atlasBackupStatus')?.innerText.includes('ATLAS backup complete')")
        native = json.loads(native_path.read_text(encoding="utf-8"))
        assert native["version"] == 2 and native["data"]["javascript"] == js_before
        assert "é 漢 😀" in native["data"]["javascript"]["drafts"]["atlas.js-variables-types"]["code"]

        # Global v2 export includes the same JavaScript section and counts.
        act(p, "backup")
        p.wait_for_selector("#exportPanel")
        with p.expect_download() as dl2:
            act(p, "global-export")
        global_path = tmp_path / "disabled-global-v2.json"
        dl2.value.save_as(str(global_path))
        wait_until(p, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')")
        env = json.loads(global_path.read_text(encoding="utf-8"))
        assert env["version"] == 2 and env["sections"]["atlas"]["version"] == 2
        assert env["sections"]["atlas"]["data"]["javascript"] == js_before
        inv = {x["section"]: x for x in env["inventory"]}
        assert inv["atlas"]["counts"]["javascript"] == {
            "drafts": len(js_before["drafts"]),
            "revisions": sum(len(v) for v in js_before["revisions"].values()),
            "attempts": len(js_before["attempts"]),
            "assistanceEvents": len(js_before["assistanceEvents"]),
            "module3": {"drafts": 0, "revisions": 0, "attempts": 0, "assistanceEvents": 0},
        }
        assert inv["atlas"]["counts"]["javascript"]["attempts"] == 1 and inv["atlas"]["counts"]["javascript"]["assistanceEvents"] == 1
        assert p.errors == []
    finally:
        p.close()


def test_persistence_module2_real_page_close_and_reopen_restores_saved_work(js_browser, js_origins):
    """LOT B/F: closing the real page and opening a new one restores Module 2
    code from IndexedDB (not sessionStorage)."""
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        first = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        open_js_workspace(first)
        content = curriculum_content(first)
        operators = content["items"]["atlas.js-operators-metrics"]
        select_activity(first, "atlas.js-operators-metrics")
        wait_until(first, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
        code = "// survives real page close\n" + operators["starterCode"]
        first.fill("#atlasJsCode", code)
        wait_until(first, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_js_db(first, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == code and js_section(s).get("preferences", {}).get("lastActivityId") == "atlas.js-operators-metrics")
        first.close()

        # New tab in the same browser profile: sessionStorage is empty, but
        # IndexedDB restores the draft and last activity.
        second = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        open_js_workspace(second)
        wait_until(second, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        assert second.evaluate("sessionStorage.getItem('skilltrail.atlas.js.draft')") is None
        wait_until(second, f"document.getElementById('atlasJsCode')?.value === {json.dumps(code)}")
        assert second.locator("#atlasJsActivity").input_value() == "atlas.js-operators-metrics"
        assert "autosaved on this device" in second.inner_text("#atlasJsSavedState")
        assert second.errors == []
    finally:
        ctx.close()


def test_js_runner_security_headers_and_origin_boundaries(js_origins, jspage):
    import http.client

    def get(url, host_header=None):
        parsed = urllib.parse.urlsplit(url)
        conn = http.client.HTTPConnection("127.0.0.1", parsed.port, timeout=5)
        try:
            conn.request("GET", parsed.path or "/", headers={"Host": host_header or parsed.netloc})
            response = conn.getresponse()
            body = response.read().decode("utf-8", "replace")
            return response.status, {k.lower(): v for k, v in response.getheaders()}, body
        finally:
            conn.close()

    academy_origin = js_origins["academy"]
    js_origin = js_origins["jsRunner"]
    # Academy route returns the local JS Runner origin + SHA contract metadata.
    status, _, body = get(academy_origin + "/atlas/js-runner-origin.json")
    assert status == 200
    cfg = json.loads(body)
    assert cfg["runnerOrigin"] == js_origin and cfg["contract"] == "atlas-js-execution-contract@1"
    # JS Runner serves its config pointing only to the Academy origin.
    status, _, body = get(js_origin + "/config.json")
    assert status == 200 and json.loads(body)["hostOrigin"] == academy_origin
    # Every JS Runner asset (document, worker, shared module, WASM) has strict CSP.
    for path in ("/", "/runner.js", "/worker.js", "/shared/protocol.mjs", "/shared/js-subset.mjs", "/vendor/quickjs/quickjs-core.mjs", "/vendor/quickjs/emscripten-module.wasm"):
        status, headers, _ = get(js_origin + path)
        assert status == 200, path
        csp = headers.get("content-security-policy", "")
        assert "default-src 'none'" in csp and "script-src 'self' 'wasm-unsafe-eval'" in csp, (path, csp)
        assert "'unsafe-eval'" not in csp and "worker-src 'self'" in csp and "connect-src 'self'" in csp, (path, csp)
        assert f"frame-ancestors {academy_origin}" in csp, (path, csp)
        assert headers.get("x-content-type-options") == "nosniff"
        if path.endswith(".wasm"):
            assert headers.get("content-type") == "application/wasm"
    # Academy response CSP allows only its own scripts and the two local Runner frames.
    status, headers, body = get(academy_origin + "/")
    assert status == 200
    csp = headers.get("content-security-policy", "")
    assert "script-src 'self'" in csp and "'unsafe-eval'" not in csp
    assert f"frame-src {js_origins['pythonRunner']} {js_origin}" in csp
    assert "frame-ancestors 'none'" in csp
    # Cross-origin path isolation: Academy does not serve python-runner/.
    status, _, _ = get(academy_origin + "/python-runner/")
    assert status == 404
    # JS Runner shared route cannot escape its directory.
    status, _, _ = get(js_origin + "/shared/../serve.py")
    assert status == 404
    assert jspage.errors == []


def seed_atlas_javascript_document(page, js_data):
    page.evaluate("""async ({ jsData }) => {
      const state = {
        schema: 'skilltrail.atlas', version: 2, attempts: [], helpEvents: [], drafts: {}, revisions: {},
        javascript: jsData,
      };
      const now = '2026-12-21T10:00:00.000Z';
      await new Promise((resolve, reject) => {
        const req = indexedDB.open('skilltrail-atlas', 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put({ text: JSON.stringify(state), rev: 1 }, 'state');
          tx.objectStore('kv').put({ schema: 'skilltrail.atlas', version: 2, rev: 1, createdAt: now, updatedAt: now }, 'meta');
          tx.oncomplete = () => { db.close(); resolve(); };
          tx.onerror = () => { db.close(); reject(tx.error); };
        };
      });
    }""", {"jsData": js_data})


def test_persistence_review01_unconfirmed_assistance_never_becomes_independent(jspage):
    """JSP-REVIEW LOT D: a solution consultation that cannot be written to
    IndexedDB (pending in sessionStorage) or written while sessionStorage is
    unavailable (written to IndexedDB) never becomes a confirmed independent
    attempt after reload/recovery."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    jspage.fill("#atlasJsCode", solution)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == solution)

    # 1) IndexedDB failure while sessionStorage works: consultation pending.
    jspage.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state') throw new DOMException('Synthetic IDB failure for assistance', 'QuotaExceededError');
        return orig.call(this, value, key);
      };
    }""")
    jspage.click("#atlasJsToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsSolutionContent')?.hidden === false")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'storage-error'")
    pending = session_pending_assistance(jspage)
    assert len(pending) == 1 and pending[0]["kind"] == "solution-consulted"
    assert js_section(atlas_db_state(jspage))["assistanceEvents"] == []
    assert jspage.evaluate("Object.keys(localStorage).filter((k) => k.toLowerCase().includes('atlas')).length") == 0

    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(solution)}")
    state_replayed = wait_js_db(jspage, lambda s: len(js_section(s).get("assistanceEvents", [])) == 1)
    assert pending[0]["id"] in {e["id"] for e in js_section(state_replayed)["assistanceEvents"]}
    assert session_pending_assistance(jspage) == []
    snap = run_curriculum_tests(jspage, code=solution, activity="atlas.js-variables-types")
    assert snap["status"] == "passed" and snap["outcome"] == "with-help"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    state1 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1)
    attempt = js_section(state1)["attempts"][0]
    assert attempt["outcome"] == "with-help" and attempt["assistance"] == "with-help"
    assert attempt["solutionConsultations"] == 1 and attempt["solutionConsulted"] is True
    assert attempt["assistanceEventIds"] == [pending[0]["id"]]

    # 2) sessionStorage unavailable while IndexedDB works: event stored directly.
    operators = content["items"]["atlas.js-operators-metrics"]
    select_activity(jspage, "atlas.js-operators-metrics")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
    jspage.evaluate("""() => {
      const orig = Storage.prototype.setItem;
      window.__origSessionSet = orig;
      Storage.prototype.setItem = function(k, v) {
        if (this === window.sessionStorage) throw new DOMException('Synthetic sessionStorage unavailable', 'QuotaExceededError');
        return orig.call(this, k, v);
      };
    }""")
    jspage.click("#atlasJsToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
    state2 = wait_js_db(jspage, lambda s: any(e["itemId"] == "atlas.js-operators-metrics" and e["kind"] == "solution-consulted" for e in js_section(s).get("assistanceEvents", [])))
    assert session_pending_assistance(jspage) == []
    assert jspage.evaluate("Object.keys(localStorage).filter((k) => k.toLowerCase().includes('atlas')).length") == 0
    wait_js_db(jspage, lambda s: js_section(s).get("preferences", {}).get("lastActivityId") == "atlas.js-operators-metrics")
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasJsActivity')?.value === 'atlas.js-operators-metrics'")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
    snap2 = run_curriculum_tests(jspage, code=operators["solutionCode"])
    assert snap2["status"] == "passed" and snap2["outcome"] == "with-help"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    state3 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 2)
    operator_attempt = next(a for a in js_section(state3)["attempts"] if a["activityId"] == "atlas.js-operators-metrics")
    assert operator_attempt["outcome"] == "with-help" and operator_attempt["solutionConsultations"] == 1
    assert len(js_section(state3)["assistanceEvents"]) == 2
    assert jspage.errors == []


def test_persistence_review01_both_assistance_storages_unavailable_blocks_confirmed_attempt_and_readonly_resume(js_browser, js_origins):
    """JSP-REVIEW LOT D: when neither IndexedDB nor sessionStorage can store a
    consultation, the tab keeps it in memory, Run tests is refused as Not
    saved, and a read-only Resume saving here reload is paused explicitly."""
    url = js_origins["academy"] + "/?atlas=1&atlas-js=1"
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, url)
        open_js_workspace(page)
        content = curriculum_content(page)
        solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
        page.click("#atlasJsLoadActivityStarter")
        wait_until(page, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
        page.fill("#atlasJsCode", solution)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_js_db(page, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == solution)
        page.evaluate("""() => {
          const origSessionSet = Storage.prototype.setItem;
          Storage.prototype.setItem = function(k, v) {
            if (this === window.sessionStorage) throw new DOMException('Synthetic sessionStorage unavailable', 'QuotaExceededError');
            return origSessionSet.call(this, k, v);
          };
          const origPut = IDBObjectStore.prototype.put;
          IDBObjectStore.prototype.put = function(value, key) {
            if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state') throw new DOMException('Synthetic IDB failure for assistance', 'QuotaExceededError');
            return origPut.call(this, value, key);
          };
        }""")
        page.click("#atlasJsToggleSolution")
        wait_until(page, "document.getElementById('atlasJsSolutionContent')?.hidden === false")
        # The in-memory pending event still counts in this tab.
        wait_until(page, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'storage-error'")
        assert page.evaluate("sessionStorage.getItem('skilltrail.atlas.js.pending-assistance')") is None
        snap = run_curriculum_tests(page, code=solution, activity="atlas.js-variables-types")
        assert snap["status"] == "passed" and snap["outcome"] == "with-help"
        wait_until(page, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Not saved')")
        notice = page.inner_text("#atlasJsCurriculumSaveNotice")
        assert "live diagnostic only" in notice and "does not appear in saved history" in notice
        assert js_section(atlas_db_state(page))["attempts"] == []
        assert js_section(atlas_db_state(page))["assistanceEvents"] == []
        assert page.locator("#atlasJsAttemptHistoryEmpty").count() == 1
        # Emergency fallback preserves the unconfirmed consultation across reload.
        fallback = json.loads(page.evaluate("localStorage.getItem('skilltrail.atlas.js.pending-assistance.fallback')") or "[]")
        assert len(fallback) == 1 and fallback[0]["kind"] == "solution-consulted"
        page.reload()
        page.wait_for_selector("#nav button")
        open_js_workspace(page)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_until(page, f"document.getElementById('atlasJsCode')?.value === {json.dumps(solution)}")
        recovered = wait_js_db(page, lambda s: len(js_section(s).get("assistanceEvents", [])) == 1)
        assert page.evaluate("localStorage.getItem('skilltrail.atlas.js.pending-assistance.fallback')") is None
        snap2 = run_curriculum_tests(page, code=solution, activity="atlas.js-variables-types")
        assert snap2["status"] == "passed" and snap2["outcome"] == "with-help"
        wait_until(page, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
        state_recovered = wait_js_db(page, lambda s: len(js_section(s).get("attempts", [])) == 1)
        attempt_recovered = js_section(state_recovered)["attempts"][0]
        assert attempt_recovered["outcome"] == "with-help" and attempt_recovered["assistance"] == "with-help"
        assert attempt_recovered["solutionConsultations"] == 1
        assert attempt_recovered["assistanceEventIds"] == [fallback[0]["id"]]
        page.close()

        # Read-only tab with neither sessionStorage nor localStorage available:
        # a pending consultation is kept in memory only, and Resume saving here
        # refuses to reload and lose it.
        writer = _make_page(ctx, url)
        open_js_workspace(writer)
        operators = content["items"]["atlas.js-operators-metrics"]
        select_activity(writer, "atlas.js-operators-metrics")
        wait_until(writer, f"document.getElementById('atlasJsCode')?.value === {json.dumps(operators['starterCode'])}")
        writer_code = "// writer tab guard\n" + operators["starterCode"]
        writer.fill("#atlasJsCode", writer_code)
        wait_until(writer, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_js_db(writer, lambda s: js_section(s).get("drafts", {}).get("atlas.js-operators-metrics", {}).get("code") == writer_code and js_section(s).get("preferences", {}).get("lastActivityId") == "atlas.js-operators-metrics")

        reader = ctx.new_page()
        reader.set_default_timeout(15000)
        reader_errors = []
        reader.on("pageerror", lambda e: reader_errors.append(str(e)))
        reader.goto(url)
        reader.wait_for_selector("#nav button")
        assert "Another tab" in reader.locator("#warning").inner_text()
        open_js_workspace(reader)
        wait_until(reader, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'read-only'")
        wait_until(reader, f"document.getElementById('atlasJsCode')?.value === {json.dumps(writer_code)}")
        before_reader = atlas_db_state(reader)
        reader.evaluate("""() => {
          const orig = Storage.prototype.setItem;
          Storage.prototype.setItem = function(k, v) {
            if (this === window.sessionStorage || this === window.localStorage) throw new DOMException('Synthetic storage unavailable', 'QuotaExceededError');
            return orig.call(this, k, v);
          };
        }""")
        reader.click("#atlasJsToggleSolution")
        wait_until(reader, "document.getElementById('atlasJsSolutionContent')?.hidden === false")
        wait_until(reader, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
        assert reader.evaluate("sessionStorage.getItem('skilltrail.atlas.js.pending-assistance')") is None
        assert reader.evaluate("localStorage.getItem('skilltrail.atlas.js.pending-assistance.fallback')") is None
        assert atlas_db_state(reader) == before_reader
        writer.close()
        reader.locator('[data-action="resume-writing"]').wait_for(timeout=10000)
        reader.locator('[data-action="resume-writing"]').click()
        wait_until(reader, "document.getElementById('warning')?.innerText.includes('Resume paused')")
        assert "could not be saved to sessionStorage" in reader.inner_text("#warning")
        assert reader.locator('[data-action="resume-writing"]').count() == 1
        assert atlas_db_state(reader) == before_reader
        assert all(a["activityId"] != "atlas.js-operators-metrics" for a in js_section(atlas_db_state(reader)).get("attempts", []))
        assert reader_errors == []
    finally:
        ctx.close()


def test_persistence_review01_merged_assistance_ui_new_attempt_with_help_and_no_event_loss(js_browser, js_origins):
    """JSP-002: merged duplicate hint events and 100 solution events remain
    stored; the UI shows 3 distinct hints and 99 consultations and a new Run
    tests attempt is accepted as with-help with all historical events kept."""
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/")
        js_data = page.evaluate("""async () => {
          const js = await import('/atlas/js-storage.mjs');
          const content = await import('/atlas/js-curriculum-content.mjs');
          const item = content.getAtlasJsCurriculumItem('atlas.js-variables-types');
          const T0 = '2026-12-21T10:00:00.000Z';
          const T1 = '2026-12-21T10:00:01.000Z';
          const K = content.ATLAS_JS_CURRICULUM_ASSISTANCE_KINDS;
          const mk = (id, kind, hintIndex) => js.createStoredAtlasJsAssistanceEvent({ id, itemId: item.id, kind, hintIndex, at: T0, sequence: 0 });
          const docA = js.createAtlasJsData();
          for (let i = 1; i <= 3; i++) js.appendAtlasJsAssistanceEvent(docA, mk(`seed-hint-a-${i}`, K.hint, i));
          for (let i = 1; i <= 50; i++) js.appendAtlasJsAssistanceEvent(docA, mk(`seed-sol-a-${i}`, K.solution, null));
          const docB = js.createAtlasJsData();
          for (let i = 1; i <= 3; i++) js.appendAtlasJsAssistanceEvent(docB, mk(`seed-hint-b-${i}`, K.hint, i));
          for (let i = 1; i <= 50; i++) js.appendAtlasJsAssistanceEvent(docB, mk(`seed-sol-b-${i}`, K.solution, null));
          const merged = js.mergeAtlasJsData(docA, docB);
          const data = merged.data;
          js.applyAtlasJsDraft(data, { activityId: item.id, code: item.solutionCode, kind: 'start', at: T1, id: 'seed-start' });
          return data;
        }""")
        assert len(js_data["assistanceEvents"]) == 106
        seed_atlas_javascript_document(page, js_data)
        page.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        open_js_workspace(page)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_until(page, "document.getElementById('atlasJsCode')?.value.includes('function productPriceLabel')")
        wait_until(page, "document.getElementById('atlasJsAssistanceSummary')?.dataset.hintsUsed === '3'")
        wait_until(page, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '99'")
        assert page.locator("#atlasJsActivityHint1").count() == 1
        assert page.locator("#atlasJsActivityHint2").count() == 1
        assert page.locator("#atlasJsActivityHint3").count() == 1
        snap = run_curriculum_tests(page, code=page.input_value("#atlasJsCode"))
        assert snap["status"] == "passed" and snap["outcome"] == "with-help"
        wait_until(page, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
        state = wait_js_db(page, lambda s: len(js_section(s).get("attempts", [])) == 1)
        attempt = js_section(state)["attempts"][0]
        assert attempt["outcome"] == "with-help" and attempt["assistance"] == "with-help"
        assert attempt["hintsUsed"] == 3, "distinct hint indices consulted = 3"
        assert attempt["solutionConsultations"] == 99, "solution consultations capped at 99"
        assert len(attempt["assistanceEventIds"]) == 106, "all 6 hint events and 100 solution events referenced"
        assert len(js_section(state)["assistanceEvents"]) == 106, "no legitimate event was deleted"
        row = page.locator("#atlasJsAttemptHistory li").first
        assert row.get_attribute("data-js-attempt-hint-events") == "6"
        assert row.get_attribute("data-js-attempt-solution-events") == "100"
        row_text = row.inner_text()
        assert "3 hints (6 historical hint events)" in row_text
        assert "99 solution consultations (100 historical solution events)" in row_text
        assert page.errors == []
    finally:
        ctx.close()


def test_persistence_review01_evidence_survives_100_drafts_and_ui_distinguishes_revisions(js_browser, js_origins):
    """JSP-003: a seeded confirmed success plus 100 draft revisions keeps the
    attempt/evidence revision; the UI shows draft vs evidence counts and a new
    evaluated attempt can still be saved after further edits and reload."""
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/")
        js_data = page.evaluate("""async () => {
          const js = await import('/atlas/js-storage.mjs');
          const content = await import('/atlas/js-curriculum-content.mjs');
          const cur = await import('/atlas/js-curriculum.mjs');
          const item = content.getAtlasJsCurriculumItem('atlas.js-variables-types');
          const plan = cur.getAtlasJsCurriculumPlan(item.id);
          const results = plan.scenarios.map((scenario) => cur.evaluateAtlasJsCurriculumScenario(item, scenario, {
            type: 'result', result: {
              v: 1, type: 'result', id: 'seed-eval', kind: 'evaluation', status: 'ok',
              validation: { ok: true, code: 'in-scope', message: 'ok', line: null, column: null },
              observation: { type: scenario.expectedType, value: scenario.expectedValue },
              domReadings: [], console: [], snapshotHtml: null, elements: null, error: null, timings: { executeMs: 1, totalMs: 2 },
            },
          }));
          const summary = cur.summarizeAtlasJsCurriculumEvaluation(item, results, {
            expectedScenarios: plan.scenarios, seed: plan.seed, fixedScenarioCount: plan.fixedScenarioCount,
            generatedScenarioCount: plan.generatedScenarioCount, hintsUsed: 0,
          });
          const data = js.createAtlasJsData();
          const T1 = '2026-12-21T10:00:01.000Z';
          const attempt = js.createAtlasJsAttemptFromSummary(summary, { id: 'seed-attempt-evidence', at: T1, codeRevisionId: 'seed-check-evidence', assistanceEventIds: [] });
          js.applyAtlasJsCheck(data, { activityId: item.id, code: 'function productPriceLabel() { return "seed"; }', attempt, at: T1 });
          for (let i = 1; i <= 100; i++) {
            const at = new Date(Date.parse(T1) + i * 200).toISOString();
            js.applyAtlasJsDraft(data, { activityId: item.id, code: `// seed draft ${i}\\n` + item.solutionCode, kind: 'manual', at, id: `seed-draft-${i}` });
          }
          return data;
        }""")
        assert len(js_data["revisions"]["atlas.js-variables-types"]) == 41
        assert len(js_data["attempts"]) == 1
        seed_atlas_javascript_document(page, js_data)
        page.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        open_js_workspace(page)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        wait_until(page, "document.getElementById('atlasJsCode')?.value.includes('// seed draft 100')")
        wait_until(page, "document.querySelectorAll('#atlasJsAttemptHistory li').length === 1")
        summary_text = page.inner_text("#atlasJsPersistenceSummary")
        assert "Saved code revisions: 40/40 draft revisions, 1 evaluated-attempt evidence revision retained (41 total) for this item; saved attempts: 1" in summary_text
        assert page.locator("#atlasJsAttemptHistory li").first.get_attribute("data-js-attempt-outcome") == "independent"

        # More draft edits plus a new evaluation keep the original success.
        new_code = "// edited after 100 drafts\n" + js_data["drafts"]["atlas.js-variables-types"]["code"]
        page.fill("#atlasJsCode", new_code)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        page.click("#atlasJsCurriculumRunTests")
        wait_until(page, "document.getElementById('atlasJsCurriculumEvaluationOverall')?.dataset.curriculumStatus === 'passed'", timeout=40000)
        wait_until(page, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
        state = wait_js_db(page, lambda s: len(js_section(s).get("attempts", [])) == 2)
        js = js_section(state)
        attempts = js["attempts"]
        assert {a["id"] for a in attempts} >= {"seed-attempt-evidence"}
        assert attempts[0]["id"] == "seed-attempt-evidence" and attempts[0]["outcome"] == "independent"
        revisions = js["revisions"]["atlas.js-variables-types"]
        revision_ids = {r["id"] for r in revisions}
        assert "seed-check-evidence" in revision_ids
        for a in attempts:
            assert a["codeRevisionId"] in revision_ids
        evidence_count = sum(1 for r in revisions if r["id"] in {a["codeRevisionId"] for a in attempts})
        assert len(revisions) - evidence_count == 40, "ordinary draft revisions stay capped at 40"
        assert evidence_count == 2
        page.reload()
        page.wait_for_selector("#nav button")
        open_js_workspace(page)
        wait_until(page, "document.querySelectorAll('#atlasJsAttemptHistory li').length === 2")
        assert page.locator("#atlasJsAttemptHistory li").first.get_attribute("data-js-attempt-outcome") == "independent"
        assert "2 evaluated-attempt evidence revisions retained (42 total)" in page.inner_text("#atlasJsPersistenceSummary")
        assert page.errors == []
    finally:
        ctx.close()


def test_atlas_js_skill_passport_durable_credit_partial_project_and_reload(jspage):
    """ATLAS JS SKILL PASSPORT 01: confirmed saved @3 independent activity and
    partial mini-project credit only demonstrated skills in the local Skill
    passport; UI statuses, project evidence, uncredited experimental section,
    policy text and reload are explicit."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    variables = content["items"]["atlas.js-variables-types"]

    snap = run_curriculum_tests(jspage, code=variables["solutionCode"], activity="atlas.js-variables-types")
    assert snap["status"] == "passed" and snap["outcome"] == "independent"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    state1 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1)
    independent_attempt = js_section(state1)["attempts"][0]
    assert independent_attempt["version"] == 3
    assert independent_attempt["evaluationRef"] == "atlas:atlas.js-variables-types@3"
    assert independent_attempt["outcome"] == "independent" and independent_attempt["assistance"] == "independent"
    assert independent_attempt["gates"] == {"sync-subset": "passed", "observations-valid": "passed"}

    partial = run_curriculum_tests(jspage, code=MODULE2_PARTIAL_PROJECT, activity="atlas.js-order-engine")
    assert partial["status"] == "failed" and partial["outcome"] == "partial", partial["overall"]
    assert "Partial completion" in partial["overall"]
    partial_skills = {skill["id"]: skill["status"] for skill in partial["skills"]}
    assert partial_skills == {
        "web.js-variables-types.apply": "not-demonstrated",
        "web.js-operators-metrics.apply": "not-demonstrated",
        "web.js-conditions.apply": "demonstrated",
        "web.js-functions.apply": "not-demonstrated",
        "web.js-arrays-objects.apply": "demonstrated",
    }
    assert sum(1 for status in partial_skills.values() if status == "demonstrated") == 2
    wait_until(jspage, "document.querySelectorAll('#atlasJsAttemptHistory li').length === 2")
    state2 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 2)
    project_attempt = js_section(state2)["attempts"][1]
    assert project_attempt["activityId"] == "atlas.js-order-engine"
    assert project_attempt["version"] == 3 and project_attempt["evaluationRef"] == "atlas:atlas.js-order-engine@3"
    assert project_attempt["status"] == "failed" and project_attempt["outcome"] == "partial"
    assert project_attempt["gates"] == {"sync-subset": "passed", "observations-valid": "passed"}
    assert project_attempt["hintsUsed"] == 0 and project_attempt["outcome"] == "partial"

    evidence = jspage.evaluate("""async (d) => {
      const m = await import('/atlas/contract.mjs');
      return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d) };
    }""", js_doc_of(state2))
    assert evidence["credited"] == {
        "web.js-variables-types.apply": {"independent": True, "withHelp": False, "attempts": 1},
        "web.js-conditions.apply": {"independent": True, "withHelp": False, "attempts": 1},
        "web.js-arrays-objects.apply": {"independent": True, "withHelp": False, "attempts": 1},
    }
    assert evidence["evidence"]["totals"] == {
        "attempts": 2,
        "unresolved": 0,
        "experimental": 0,
        "skillsPractised": 5,
        "skillsCredited": 3,
    }

    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'independent'")

    def skill_cells(skill):
        row = jspage.locator(f'[data-atlas-skill="{skill}"]')
        return row, [cell.strip() for cell in row.locator("td").all_inner_texts()]

    own_row, own_cells = skill_cells("web.js-variables-types.apply")
    assert own_row.get_attribute("data-atlas-evidence") == "independent"
    assert own_cells[1:5] == ["Solved on your own", "1", "0", "1"]
    for skill in ("web.js-conditions.apply", "web.js-arrays-objects.apply"):
        row, cells = skill_cells(skill)
        assert row.get_attribute("data-atlas-evidence") == "independent", skill
        assert cells[1:5] == ["Solved on your own", "1", "0", "0"], skill
    for skill in ("web.js-operators-metrics.apply", "web.js-functions.apply"):
        row, cells = skill_cells(skill)
        assert row.get_attribute("data-atlas-evidence") == "not-yet", skill
        assert cells[1:5] == ["Not yet complete", "0", "0", "1"], skill
    debugging_row, debugging_cells = skill_cells("web.js-debugging.apply")
    assert debugging_row.get_attribute("data-atlas-evidence") == "none"
    assert debugging_cells[1:5] == ["Not practised yet", "0", "0", "0"]

    projects = jspage.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 1
    project_row = projects.first
    assert project_row.get_attribute("data-atlas-project-source") == "javascript"
    project_text = project_row.inner_text()
    assert "Mini-project" in project_text and "Harbor & Pine order engine" in project_text
    assert "Not yet complete" in project_text
    assert "web.js-conditions.apply" in project_text and "web.js-arrays-objects.apply" in project_text
    assert "Not yet:" in project_text and "web.js-variables-types.apply" in project_text

    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    policy = jspage.inner_text("#atlasPassportJsPolicy")
    assert "atlas-js-module2-durable@3" in policy
    assert "confirmed IndexedDB snapshot" in policy
    assert "never a professional certification" in policy
    assert "Retention not assessed yet" in jspage.inner_text("#atlasPassportRetention")
    assert "No ATLAS attempt recorded yet" not in jspage.inner_text("#atlasPassport")

    jspage.reload()
    jspage.wait_for_selector("#nav button")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'independent'")
    own_row, own_cells = skill_cells("web.js-variables-types.apply")
    assert own_row.get_attribute("data-atlas-evidence") == "independent"
    assert own_cells[1:5] == ["Solved on your own", "1", "0", "1"]
    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert jspage.locator("#atlasPassportProjectsTable tbody tr").count() == 1
    assert jspage.locator("#atlasPassportProjectsTable tbody tr").first.get_attribute("data-atlas-project-source") == "javascript"
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert jspage.errors == []


def test_atlas_js_skill_passport_legacy_v1_v2_history_stays_uncredited_after_reload(js_browser, js_origins):
    """ATLAS JS SKILL PASSPORT 01 / REVIEW 01: frozen @1 structural fixture and
    authentic QA7 @2 attempt stay visible in history and in the explicit
    experimental section, never retro-credit any JavaScript skill or project
    result, and survive reload."""
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/")
        js_data = page.evaluate("""async () => {
          const js = await import('/atlas/js-storage.mjs');
          const content = await import('/atlas/js-curriculum-content.mjs');
          const data = js.createAtlasJsData();
          const item = content.getAtlasJsCurriculumItem('atlas.js-order-engine');
          for (const version of [1]) {
            const ref = content.getAtlasJsCurriculumReferential(item, version);
            const fixed = ref.fixedScenarioCount;
            const total = fixed + ref.generatedScenarioCount;
            const at = version === 1 ? '2026-12-20T10:00:00.000Z' : '2026-12-21T10:00:00.000Z';
            const revisionId = `legacy-v${version}-revision-project`;
            const results = Array.from({ length: total }, (_, index) => ({
              scenarioId: `legacy-v${version}-scenario-${index + 1}`,
              label: `Legacy v${version} scenario ${index + 1}`,
              status: 'passed',
              reasonCode: null,
              expectedDisplay: 'legacy-expected',
              observedDisplay: 'legacy-expected',
              explanation: 'Legacy result - passed.',
              technical: '',
              generated: index >= fixed,
              checkId: ref.checks[index % ref.checks.length],
            }));
            data.revisions[item.id] = [
              ...(data.revisions[item.id] ?? []),
              { id: revisionId, at, kind: 'check', code: `// legacy v${version} project` },
            ];
            data.attempts.push({
              id: `legacy-v${version}-attempt-project`,
              activityId: item.id,
              version,
              evaluationRef: `atlas:${item.id}@${version}`,
              contract: 'atlas-js-curriculum@1',
              moduleVersion: ref.edition,
              policy: ref.policy,
              at,
              seed: 20261220,
              codeRevisionId: revisionId,
              status: 'passed',
              outcome: 'independent',
              assistance: 'independent',
              hintsUsed: 0,
              solutionConsulted: false,
              solutionConsultations: 0,
              assistanceEventIds: [],
              passedCount: total,
              failedCount: 0,
              notEvaluatedCount: 0,
              total,
              fixedScenarioCount: fixed,
              generatedScenarioCount: ref.generatedScenarioCount,
              reasonCode: null,
              gates: { 'sync-subset': 'passed', 'observations-valid': 'passed' },
              checks: [
                { id: 'sync-subset', kind: 'gate', status: 'passed' },
                { id: 'observations-valid', kind: 'gate', status: 'passed' },
                ...ref.checks.map((id) => ({ id, kind: 'check', status: 'passed' })),
              ],
              skills: ref.skills.map((id) => ({ id, status: 'demonstrated' })),
              results,
            });
          }
          js.validateAtlasJsData(data);
          return data;
        }""")
        # The @2 attempt is the authentic QA7 backup; @1 remains a structural
        # historical fixture validated by its frozen counts/check mapping.
        qa7_fixture = json.loads((ACADEMY / "tests" / "fixtures" / "atlas-js" / "qa7-native-backup-v2.json").read_text(encoding="utf-8"))
        qa7_js = qa7_fixture["data"]["javascript"]
        js_data["drafts"].update(qa7_js["drafts"])
        for work_id, revisions in qa7_js["revisions"].items():
            js_data["revisions"].setdefault(work_id, []).extend(revisions)
        js_data["attempts"].extend(qa7_js["attempts"])
        assert len(js_data["attempts"]) == 2 and {a["version"] for a in js_data["attempts"]} == {1, 2}
        seed_atlas_javascript_document(page, js_data)
        page.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")

        for row in page.locator("#atlasPassport [data-atlas-skill]").all():
            assert row.get_attribute("data-atlas-evidence") == "none"
            assert [cell.strip() for cell in row.locator("td").all_inner_texts()][1:5] == ["Not practised yet", "0", "0", "0"]
        assert page.locator("#atlasPassportNoProject").count() == 1
        experimental = page.inner_text("#atlasPassportExperimentalHistory")
        assert "2 saved attempts" in experimental
        assert "atlas:atlas.js-order-engine@1" in experimental
        assert "atlas:atlas.js-order-engine@2" in experimental
        assert "never credit durable JavaScript skills retroactively" in experimental
        history_rows = page.locator("#atlasPassportHistory li")
        assert history_rows.count() == 2
        for version, attempt_id in ((1, "legacy-v1-attempt-project"), (2, "qa7-attempt-order-engine-v2")):
            item = page.locator(f'#atlasPassportHistory li[data-atlas-attempt="{attempt_id}"]')
            assert item.count() == 1
            assert item.get_attribute("data-atlas-known") == "true"
            assert item.get_attribute("data-atlas-attempt-source") == "javascript"
            assert item.get_attribute("data-atlas-experimental-credit") == "false"
            assert item.get_attribute("data-atlas-durable-credit") is None
            text = item.inner_text()
            assert f"atlas:atlas.js-order-engine@{version}" in text
            assert "Experimental history" in text
            assert "Experimental referential" in text and "preserved in history, not credited" in text

        doc = js_doc_of(atlas_db_state(page))
        evidence = page.evaluate("""async (d) => {
          const m = await import('/atlas/contract.mjs');
          return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d) };
        }""", doc)
        assert evidence["credited"] == {}
        assert evidence["evidence"]["totals"]["attempts"] == 2
        assert evidence["evidence"]["totals"]["experimental"] == 2
        assert evidence["evidence"]["totals"]["skillsCredited"] == 0
        assert len(evidence["evidence"]["experimental"]) == 2
        assert all(row["experimental"] is True and row["durable"] is False and row["creditedSkills"] == [] for row in evidence["evidence"]["attempts"])

        page.reload()
        page.wait_for_selector("#nav button")
        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
        assert page.locator("#atlasPassport [data-atlas-skill]").count() == 24
        for row in page.locator("#atlasPassport [data-atlas-skill]").all():
            assert row.get_attribute("data-atlas-evidence") == "none"
        assert page.locator("#atlasPassportHistory li").count() == 2
        assert "2 saved attempts" in page.inner_text("#atlasPassportExperimentalHistory")
        assert page.locator("#atlasPassportNoProject").count() == 1
        assert page.errors == []
    finally:
        ctx.close()


def test_atlas_js_skill_passport_evidence_visible_when_runner_unavailable_and_no_false_resume(js_browser, js_origins):
    """ATLAS JS SKILL PASSPORT 01: confirmed JavaScript evidence remains visible
    in the passport without the JS Runner, while persisted-work copy must not
    offer to resume an unavailable workspace or expose a dead open action."""
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        source = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        open_js_workspace(source)
        content = curriculum_content(source)
        solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
        snap = run_curriculum_tests(source, code=solution, activity="atlas.js-variables-types")
        assert snap["status"] == "passed" and snap["outcome"] == "independent"
        wait_until(source, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
        wait_js_db(source, lambda s: len(js_section(s).get("attempts", [])) == 1 and js_section(s)["attempts"][0]["status"] == "passed")
        source.close()

        page = ctx.new_page()
        page.set_default_timeout(15000)
        page.errors = []
        page.requests = []
        page.dialogs = []
        page.popups = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.on("request", lambda r: page.requests.append(r.url))
        page.on("dialog", lambda d: (page.dialogs.append(d.message), d.dismiss()))
        page.on("popup", lambda popup: page.popups.append(popup))
        page.route("**/atlas/js-runner-origin.json", lambda route: route.fulfill(status=500, content_type="application/json", body="{}"))
        page.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.wait_for_selector("#nav button")
        open_atlas(page)
        wait_until(page, "!!document.getElementById('atlasJsUnavailable')")
        wait_until(page, "document.getElementById('atlasJsPersistenceNotice')?.innerText.includes('not available in this tab')")
        assert page.locator('[data-action="atlas-js-open"]').count() == 0
        notice = page.inner_text("#atlasJsPersistenceNotice")
        assert "Saved JavaScript Module 2 work on this device" in notice
        assert "1 evaluated attempt" in notice
        assert "Open the experimental JavaScript workspace to continue" not in notice
        assert "not available in this tab" in notice and "return to a loopback" in notice

        # Passport evidence is independent of Runner availability.
        act(page, "skill")
        wait_until(page, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
        wait_until(page, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'independent'")
        row = page.locator('[data-atlas-skill="web.js-variables-types.apply"]')
        assert row.get_attribute("data-atlas-evidence") == "independent"
        assert [cell.strip() for cell in row.locator("td").all_inner_texts()][1:5] == ["Solved on your own", "1", "0", "0"]
        assert page.locator("#atlasPassportHistory li").count() == 1
        assert "atlas:atlas.js-variables-types@3" in page.inner_text("#atlasPassportHistory")
        assert page.locator("#atlasPassportJsPolicy").count() == 1
        assert page.errors == []
    finally:
        ctx.close()


def test_atlas_js_skill_passport_qa7_authentic_v2_backup_restore_double_import_and_mutation_refusal(jspage, tmp_path):
    """REVIEW 01 JSP-PASS-001: a native backup produced by authentic QA7 code
    restores its @2 attempt and assistance without durable credit, survives
    double import, and any mutation of its historical scenario plan is refused
    before write with no change to IndexedDB."""
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "qa7-native-backup-v2.json"
    authentic = json.loads(fixture.read_text(encoding="utf-8"))
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    jspage.set_input_files("#atlasImport", str(fixture))
    jspage.wait_for_selector("#atlasImportBox")
    preview = jspage.inner_text("#atlasImportPreview")
    assert "ATLAS backup v2" in preview and "JavaScript:" in preview
    assert "1 draft, 1 revision, 1 attempt" in preview
    jspage.click('[data-action="atlas-import-confirm"]')
    wait_until(jspage, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
    state = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1)
    js = js_section(state)
    attempt = js["attempts"][0]
    assert attempt["id"] == "qa7-attempt-order-engine-v2"
    assert attempt["version"] == 2 and attempt["moduleVersion"] == "atlas-js-module2@2"
    assert attempt["policy"] == "atlas-js-module2-experimental@2"
    assert attempt["evaluationRef"] == "atlas:atlas.js-order-engine@2"
    assert attempt["total"] == 37 and attempt["fixedScenarioCount"] == 32 and attempt["generatedScenarioCount"] == 5
    assert js["attempts"] == authentic["data"]["javascript"]["attempts"]

    evidence = jspage.evaluate("""async (d) => {
      const m = await import('/atlas/contract.mjs');
      return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d), valid: m.validateAtlasState({ ...d, attempts: [], helpEvents: [], drafts: {}, revisions: {} }) };
    }""", js_doc_of(state))
    assert evidence["credited"] == {}
    assert evidence["evidence"]["totals"]["experimental"] == 1
    assert evidence["evidence"]["totals"]["skillsCredited"] == 0
    assert evidence["evidence"]["attempts"][0]["durable"] is False and evidence["evidence"]["attempts"][0]["experimental"] is True

    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    for row in jspage.locator("#atlasPassport [data-atlas-skill]").all():
        assert row.get_attribute("data-atlas-evidence") == "none"
    experimental = jspage.inner_text("#atlasPassportExperimentalHistory")
    assert "1 saved attempt" in experimental
    assert "atlas:atlas.js-order-engine@2" in experimental
    assert "never credit durable JavaScript skills retroactively" in experimental
    rows = jspage.locator("#atlasPassportHistory li")
    assert rows.count() == 1
    assert rows.first.get_attribute("data-atlas-experimental-credit") == "false"
    assert rows.first.get_attribute("data-atlas-durable-credit") is None
    assert "Experimental history" in rows.first.inner_text()
    assert jspage.locator("#atlasPassportNoProject").count() == 1

    # Reload preserves the authentic @2 history as uncredited local evidence.
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert jspage.locator("#atlasPassportHistory li").count() == 1
    assert "atlas:atlas.js-order-engine@2" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert jspage.locator('#atlasPassport [data-atlas-skill^="web.js-"][data-atlas-evidence="none"]').count() == 12

    # Double import of the authentic backup is idempotent and writes nothing.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.getElementById('atlasImport')")
    before = atlas_db_state(jspage)
    jspage.set_input_files("#atlasImport", str(fixture))
    jspage.wait_for_selector("#atlasImportBox")
    preview2 = jspage.inner_text("#atlasImportPreview")
    assert "0 new records" in preview2 and "JavaScript:" in preview2
    jspage.click('[data-action="atlas-import-confirm"]')
    wait_until(jspage, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
    assert atlas_db_state(jspage) == before

    # Native validation before write rejects inauthentic @2 scenario plan edits.
    mutations = (
        ("scenario-id", lambda a: a["results"][0].__setitem__("scenarioId", "invented-scenario-not-in-qa7"), "does not match expected scenario"),
        ("expected-display", lambda a: a["results"][0].__setitem__("expectedDisplay", "9999"), "expectedDisplay does not match"),
        ("order", lambda a: a["results"].__setitem__(slice(0, 2), [a["results"][1], a["results"][0]]), "does not match expected scenario"),
        ("check-mapping", lambda a: a["results"][0].__setitem__("checkId", "project-discount-rate"), "checkId does not match"),
    )
    for label, mutate, message in mutations:
        modified = json.loads(json.dumps(authentic, ensure_ascii=False))
        mutate(modified["data"]["javascript"]["attempts"][0])
        path = tmp_path / f"qa7-mutated-{label}.json"
        path.write_text(json.dumps(modified, ensure_ascii=False), encoding="utf-8")
        jspage.set_input_files("#atlasImport", str(path))
        wait_until(jspage, "!!document.getElementById('atlasImportError')")
        error_text = jspage.inner_text("#atlasImportError")
        assert "Nothing imported" in error_text and message in error_text, (label, error_text)
        assert jspage.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(jspage) == before, label
    assert jspage.errors == []


def test_atlas_js_skill_passport_prior_independent_survives_solution_consultation_reset_reload(jspage):
    """REVIEW 01 JSP-PASS-002: an autonomous proof recorded before any help
    stays independent and credited; a solution consultation persisted after it
    is never cleared by Reset, activity change or reload and makes later saved
    attempts with-help even though the earlier proof remains best evidence."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    solution = content["items"]["atlas.js-variables-types"]["solutionCode"]
    select_activity(jspage, "atlas.js-variables-types")
    own = run_curriculum_tests(jspage, code=solution, activity="atlas.js-variables-types")
    assert own["status"] == "passed" and own["outcome"] == "independent"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    state1 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 1)
    first_attempt = js_section(state1)["attempts"][0]
    assert first_attempt["outcome"] == "independent" and first_attempt["assistanceEventIds"] == []

    # A later persisted reference-solution consultation never rewrites the
    # earlier attempt.
    jspage.click("#atlasJsToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsSolutionContent')?.hidden === false")
    wait_js_db(jspage, lambda s: any(e["kind"] == "solution-consulted" and e["itemId"] == "atlas.js-variables-types" for e in js_section(s).get("assistanceEvents", [])))
    mid = wait_js_db(jspage, lambda s: len(js_section(s).get("assistanceEvents", [])) == 1)
    solution_event = js_section(mid)["assistanceEvents"][0]
    assert js_section(mid)["attempts"][0]["outcome"] == "independent"
    assert js_section(mid)["attempts"][0]["assistanceEventIds"] == []

    # Reset, activity change and reload never forget the consultation.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Execution session reset')")
    select_activity(jspage, "atlas.js-operators-metrics")
    select_activity(jspage, "atlas.js-variables-types")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(solution)}")
    wait_js_db(jspage, lambda s: js_section(s).get("preferences", {}).get("lastActivityId") == "atlas.js-variables-types")
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-solution-consultations") == "1"
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasJsActivity')?.value === 'atlas.js-variables-types'")
    wait_until(jspage, "document.getElementById('atlasJsAssistanceSummary')?.dataset.solutionConsultations === '1'")
    assert jspage.locator("#atlasJsAssistanceSummary").get_attribute("data-hints-used") == "0"

    later = run_curriculum_tests(jspage, code=solution, activity="atlas.js-variables-types")
    assert later["status"] == "passed" and later["outcome"] == "with-help"
    assert later["overallSolutionConsulted"] == "true" and later["overallSolutionConsultations"] == "1"
    assert later["hintsUsed"] == "0" and "Solved with guidance" in later["overall"]
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    state2 = wait_js_db(jspage, lambda s: len(js_section(s).get("attempts", [])) == 2)
    attempts = js_section(state2)["attempts"]
    assert attempts[0]["outcome"] == "independent" and attempts[0]["assistanceEventIds"] == []
    assert attempts[1]["status"] == "passed" and attempts[1]["outcome"] == "with-help"
    assert attempts[1]["assistance"] == "with-help" and attempts[1]["solutionConsulted"] is True
    assert attempts[1]["solutionConsultations"] == 1 and attempts[1]["hintsUsed"] == 0
    assert attempts[1]["assistanceEventIds"] == [solution_event["id"]]
    evidence = jspage.evaluate("""async (d) => {
      const m = await import('/atlas/contract.mjs');
      return { credited: m.creditedSkills(d), evidence: m.atlasEvidence(d) };
    }""", js_doc_of(state2))
    assert evidence["credited"] == {"web.js-variables-types.apply": {"independent": True, "withHelp": True, "attempts": 2}}
    assert evidence["evidence"]["skills"]["web.js-variables-types.apply"]["status"] == "independent"
    assert [evidence["evidence"]["skills"]["web.js-variables-types.apply"][key] for key in ("independent", "withHelp", "notYet")] == [1, 1, 0]

    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-variables-types.apply\"]')?.dataset.atlasEvidence === 'independent'")
    row = jspage.locator('[data-atlas-skill="web.js-variables-types.apply"]')
    assert row.get_attribute("data-atlas-evidence") == "independent"
    assert [c.strip() for c in row.locator("td").all_inner_texts()][1:5] == ["Solved on your own", "1", "1", "0"]
    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert jspage.errors == []


# --- ATLAS JS DOM CURRICULUM 01: Module 3 experimental preview helpers ------

DOM_MODULE3_ALTERNATIVES = {
    "atlas.js-dom-selecting": (
        "const title = document.querySelector('#shop-title');\n"
        "const subtitle = document.querySelector('p.subtitle');\n"
        "const firstHeading = document.querySelector('H2');\n"
        "title.textContent = 'Harbor & Pine Workshop';\n"
        "subtitle.textContent = 'Fictional outdoor furniture workshop';\n"
        "firstHeading.textContent = 'Featured: Ash lounge chair';\n"
    ),
    "atlas.js-dom-updating": (
        "const name = document.querySelector('#product-name').textContent;\n"
        "const price = document.querySelector('.price');\n"
        "const stock = document.querySelector('#stock-status');\n"
        "document.querySelector('#cart-title').textContent = 'Cart for ' + name;\n"
        "price.textContent = 'Unit price: 40 \u20ac';\n"
        "stock.textContent = 'Stock status: ' + stock.textContent;\n"
    ),
    "atlas.js-dom-classes": (
        "const product = document.querySelector('#product');\n"
        "product.classList.toggle('featured', true);\n"
        "const stock = document.querySelector('#stock-status');\n"
        "stock.classList.toggle('muted', false);\n"
        "stock.classList.toggle('available', true);\n"
        "const note = document.querySelector('#cart-note');\n"
        "note.classList.remove('muted');\n"
    ),
    "atlas.js-dom-events": (
        "function showAdded() {\n"
        "  const status = document.querySelector('#cart-status');\n"
        "  status.textContent = 'Item added to cart.';\n"
        "  status.classList.remove('muted');\n"
        "  status.classList.add('highlight');\n"
        "}\n"
        "document.querySelector('#add-item').addEventListener('click', showAdded);\n"
    ),
    "atlas.js-dom-state": (
        "const addButton = document.querySelector('#add-item');\n"
        "const removeButton = document.querySelector('#remove-item');\n"
        "const quantityDisplay = document.querySelector('#cart-quantity');\n"
        "const totalDisplay = document.querySelector('#cart-total');\n"
        "const status = document.querySelector('#cart-status');\n"
        "const note = document.querySelector('#cart-note');\n"
        "const cart = document.querySelector('#cart');\n"
        "const UNIT_PRICE = 40;\n"
        "let quantity = 0;\n"
        "function renderCart() {\n"
        "  quantityDisplay.textContent = 'Quantity: ' + quantity;\n"
        "  totalDisplay.textContent = 'Total: ' + quantity * UNIT_PRICE + ' \u20ac';\n"
        "  if (quantity === 0) {\n"
        "    status.textContent = 'Cart is empty.';\n"
        "    note.textContent = 'Add an item to start.';\n"
        "  } else if (quantity === 1) {\n"
        "    status.textContent = '1 item in cart.';\n"
        "    note.textContent = 'Add one more item for a discount.';\n"
        "  } else {\n"
        "    status.textContent = quantity + ' items in cart.';\n"
        "    note.textContent = 'Quantity discount available.';\n"
        "  }\n"
        "  if (quantity === 0) {\n"
        "    cart.classList.add('empty');\n"
        "    cart.classList.remove('filled');\n"
        "    status.classList.add('muted');\n"
        "    status.classList.remove('highlight');\n"
        "    note.classList.add('muted');\n"
        "  } else {\n"
        "    cart.classList.remove('empty');\n"
        "    cart.classList.add('filled');\n"
        "    status.classList.remove('muted');\n"
        "    status.classList.add('highlight');\n"
        "    note.classList.remove('muted');\n"
        "  }\n"
        "}\n"
        "addButton.addEventListener('click', function () {\n"
        "  quantity += 1;\n"
        "  renderCart();\n"
        "});\n"
        "removeButton.addEventListener('click', function () {\n"
        "  if (quantity > 0) {\n"
        "    quantity -= 1;\n"
        "  }\n"
        "  renderCart();\n"
        "});\n"
    ),
    "atlas.js-dom-debugging": (
        "const addButton = document.querySelector('#add-item');\n"
        "const removeButton = document.querySelector('#remove-item');\n"
        "const resetButton = document.querySelector('#reset-cart');\n"
        "const quantityDisplay = document.querySelector('#cart-quantity');\n"
        "const totalDisplay = document.querySelector('#cart-total');\n"
        "const status = document.querySelector('#cart-status');\n"
        "const note = document.querySelector('#cart-note');\n"
        "const cart = document.querySelector('#cart');\n"
        "const UNIT_PRICE = 40;\n"
        "let quantity = 0;\n"
        "function renderCart() {\n"
        "  quantityDisplay.textContent = 'Quantity: ' + quantity;\n"
        "  totalDisplay.textContent = 'Total: ' + quantity * UNIT_PRICE + ' \u20ac';\n"
        "  if (quantity === 0) {\n"
        "    status.textContent = 'Cart is empty.';\n"
        "    note.textContent = 'Add an item to start.';\n"
        "  } else if (quantity === 1) {\n"
        "    status.textContent = '1 item in cart.';\n"
        "    note.textContent = 'Add one more item for a discount.';\n"
        "  } else {\n"
        "    status.textContent = quantity + ' items in cart.';\n"
        "    note.textContent = 'Quantity discount available.';\n"
        "  }\n"
        "  if (quantity === 0) {\n"
        "    cart.classList.add('empty');\n"
        "    cart.classList.remove('filled');\n"
        "    cart.classList.remove('discount');\n"
        "    status.classList.add('muted');\n"
        "    status.classList.remove('highlight');\n"
        "    note.classList.add('muted');\n"
        "    note.classList.remove('discount');\n"
        "  } else {\n"
        "    cart.classList.remove('empty');\n"
        "    cart.classList.add('filled');\n"
        "    status.classList.remove('muted');\n"
        "    status.classList.add('highlight');\n"
        "    note.classList.remove('muted');\n"
        "    if (quantity >= 2) {\n"
        "      cart.classList.add('discount');\n"
        "      note.classList.add('discount');\n"
        "    } else {\n"
        "      cart.classList.remove('discount');\n"
        "      note.classList.remove('discount');\n"
        "    }\n"
        "  }\n"
        "}\n"
        "addButton.addEventListener('click', function () {\n"
        "  quantity += 1;\n"
        "  renderCart();\n"
        "});\n"
        "removeButton.addEventListener('click', function () {\n"
        "  if (quantity > 0) {\n"
        "    quantity -= 1;\n"
        "  }\n"
        "  renderCart();\n"
        "});\n"
        "resetButton.addEventListener('click', function () {\n"
        "  quantity = 0;\n"
        "  renderCart();\n"
        "});\n"
    ),
}
DOM_MODULE3_ALTERNATIVES["atlas.js-dom-interactive-cart"] = DOM_MODULE3_ALTERNATIVES["atlas.js-dom-debugging"]


def dom_content(p):
    return p.evaluate("""async () => {
      const m = await import('/atlas/js-dom-curriculum.mjs');
      const items = {};
      for (const item of m.ATLAS_JS_DOM_WORK_ITEMS) {
        items[item.id] = {
          id: item.id,
          kind: item.kind,
          number: item.number,
          version: item.version,
          title: item.title,
          summary: item.summary,
          brief: item.brief,
          explanation: item.explanation,
          solutionExplanation: item.solutionExplanation,
          guidedExample: {
            title: item.guidedExample.title,
            code: item.guidedExample.code,
            expectedOutput: item.guidedExample.expectedOutput,
            note: item.guidedExample.note,
          },
          starterCode: item.starterCode,
          solutionCode: item.solutionCode,
          hints: [...item.hints],
          skills: [...(item.skills ?? [item.skill])],
          tests: item.tests.map((t) => ({ id: t.id, label: t.label, description: t.description })),
          objectives: [...item.objectives],
          prerequisites: [...item.prerequisites],
          tasks: [...item.tasks],
          evaluationRef: item.evaluationRef,
          scenarioCounts: { fixed: item.scenarioCounts.fixed, generated: item.scenarioCounts.generated },
        };
      }
      return {
        items,
        module: {
          id: m.ATLAS_JS_DOM_MODULE_ID,
          title: m.ATLAS_JS_DOM_MODULE.title,
          version: m.ATLAS_JS_DOM_VERSION,
          policy: m.ATLAS_JS_DOM_POLICY,
          contract: m.ATLAS_JS_DOM_CONTRACT,
          activityIds: [...m.ATLAS_JS_DOM_MODULE.activityIds],
          projectId: m.ATLAS_JS_DOM_MODULE.projectId,
        },
        skills: { ...m.ATLAS_JS_DOM_SKILLS },
        referentials: Object.keys(m.ATLAS_JS_DOM_REFERENTIALS),
      };
    }""")


def select_dom_activity(p, item_id):
    current = p.input_value("#atlasJsDomActivity")
    p.select_option("#atlasJsDomActivity", item_id)
    if current == item_id:
        preview_src = p.locator("#atlasJsPreview").get_attribute("srcdoc") or ""
        if "cart-quantity" not in preview_src:
            # The freshly opened workspace still shows the pilot demo while
            # the first Module 3 option is preselected; load its starter to
            # enter Module 3 scope explicitly (same pattern as Module 2).
            p.click("#atlasJsLoadDomStarter")
    wait_until(
        p,
        f"document.getElementById('atlasJsDomActivity')?.value === {json.dumps(item_id)} && "
        f"document.getElementById('atlasJsDomActivityMeta')?.innerText.includes({json.dumps(item_id)}) && "
        "(document.getElementById('atlasJsPreview')?.getAttribute('srcdoc') || '').includes('cart-quantity')",
    )


def dom_snapshot(p):
    return p.evaluate("""() => {
      const overall = document.getElementById('atlasJsDomEvaluationOverall');
      const solution = document.getElementById('atlasJsDomSolution');
      return {
        activity: document.getElementById('atlasJsDomActivity')?.value || null,
        activityTitle: document.getElementById('atlasJsDomActivityTitle')?.innerText || '',
        meta: document.getElementById('atlasJsDomActivityMeta')?.innerText || '',
        objectives: document.getElementById('atlasJsDomActivityObjectives')?.innerText || '',
        prerequisites: document.getElementById('atlasJsDomActivityPrerequisites')?.innerText || '',
        activityExplanation: document.getElementById('atlasJsDomActivityExplanation')?.innerText || '',
        guidedCode: document.getElementById('atlasJsDomGuidedExampleCode')?.textContent || '',
        guidedNote: document.getElementById('atlasJsDomGuidedExampleNote')?.innerText || '',
        brief: document.getElementById('atlasJsDomActivityBrief')?.innerText || '',
        tasks: document.getElementById('atlasJsDomActivityTasks')?.innerText || '',
        tests: [...document.querySelectorAll('#atlasJsDomActivityTests li')].map((li) => li.innerText),
        hints: [...document.querySelectorAll('#atlasJsDomActivityHints p[id^="atlasJsDomHint"]')].map((el) => el.innerText),
        hintLabel: document.getElementById('atlasJsShowDomHint')?.innerText || '',
        hintDisabled: Boolean(document.getElementById('atlasJsShowDomHint')?.disabled),
        hintCount: document.getElementById('atlasJsDomHintCount')?.dataset.hintsUsed || null,
        solutionCode: document.getElementById('atlasJsDomSolutionCode')?.textContent || '',
        solutionExplanation: document.getElementById('atlasJsDomSolutionExplanation')?.textContent || '',
        solutionWrapper: solution ? {
          open: solution.dataset.solutionOpen,
          consulted: solution.dataset.solutionConsulted,
          consultations: solution.dataset.solutionConsultations,
        } : null,
        toggleExists: Boolean(document.getElementById('atlasJsDomToggleSolution')),
        toggleText: document.getElementById('atlasJsDomToggleSolution')?.innerText || '',
        toggleExpanded: document.getElementById('atlasJsDomToggleSolution')?.getAttribute('aria-expanded') || null,
        toggleControls: document.getElementById('atlasJsDomToggleSolution')?.getAttribute('aria-controls') || null,
        toggleDisabled: Boolean(document.getElementById('atlasJsDomToggleSolution')?.disabled),
        contentHidden: (() => { const el = document.getElementById('atlasJsDomSolutionContent'); return el ? Boolean(el.hidden) : null; })(),
        solutionNotice: document.getElementById('atlasJsDomSolutionNotice')?.innerText || '',
        status: overall?.dataset.domStatus || null,
        outcome: overall?.dataset.domOutcome || null,
        seed: overall?.dataset.domSeed || null,
        hintsUsed: overall?.dataset.hintsUsed || null,
        overallSolutionConsulted: overall?.dataset.solutionConsulted || null,
        overallSolutionConsultations: overall?.dataset.solutionConsultations || null,
        durableCredit: overall?.dataset.durableCredit || null,
        persisted: overall?.dataset.persisted || null,
        overall: overall?.innerText || '',
        evaluationExplanation: document.getElementById('atlasJsDomEvaluationExplanation')?.innerText || '',
        checks: [...document.querySelectorAll('#atlasJsDomChecks li')].map((li) => ({
          id: li.dataset.checkId, status: li.dataset.checkStatus, text: li.innerText,
        })),
        skills: [...document.querySelectorAll('#atlasJsDomSkills li')].map((li) => ({
          id: li.dataset.skillId, status: li.dataset.skillStatus, text: li.innerText,
        })),
        rows: [...document.querySelectorAll('#atlasJsDomTests li')].map((li) => ({
          id: li.dataset.testId,
          status: li.dataset.testStatus,
          kind: li.dataset.scenarioKind,
          checkId: li.dataset.checkId,
          label: li.querySelector('[data-test-label]')?.innerText || '',
          text: li.innerText || '',
        })),
        notice: document.getElementById('atlasJsDomEvaluationNotice')?.innerText || '',
        saveNotice: document.getElementById('atlasJsDomSaveNotice')?.innerText || '',
        empty: Boolean(document.getElementById('atlasJsDomEvaluationEmpty')),
        running: Boolean(document.getElementById('atlasJsDomEvaluationRunning')),
        version: document.getElementById('atlasJsDomEvaluationVersion')?.innerText || '',
        previewNote: document.getElementById('atlasJsDomPreviewNote')?.innerText || '',
        previewStatus: document.getElementById('atlasJsPreviewStatus')?.innerText || '',
        code: document.getElementById('atlasJsCode')?.value || '',
        evalPanelText: document.getElementById('atlasJsDomEvaluationPanel')?.innerText || '',
        modulePanelText: document.getElementById('atlasJsModule3Panel')?.innerText || '',
        domSavedState: document.getElementById('atlasJsDomSavedState')?.innerText || '',
        domPersistence: document.getElementById('atlasJsDomPersistencePanel')?.innerText || '',
        domPersistenceSummary: document.getElementById('atlasJsDomPersistenceSummary')?.innerText || '',
        domAssistanceSummary: (() => {
          const el = document.getElementById('atlasJsDomAssistanceSummary');
          return el ? { hints: el.dataset.hintsUsed || null, solutions: el.dataset.solutionConsultations || null, text: el.innerText || '' } : null;
        })(),
        domRevisionKinds: [...document.querySelectorAll('#atlasJsDomRevisionHistory li')].map((li) => li.dataset.jsDomRevisionKind || null),
        domAttempts: [...document.querySelectorAll('#atlasJsDomAttemptHistory li')].map((li) => ({
          id: li.dataset.jsDomAttemptId || null,
          status: li.dataset.jsDomAttemptStatus || null,
          outcome: li.dataset.jsDomAttemptOutcome || null,
          ref: li.dataset.jsDomAttemptRef || null,
          seed: li.dataset.jsDomAttemptSeed || null,
          credit: li.dataset.jsDomAttemptCredit || null,
          hintEvents: li.dataset.jsDomAttemptHintEvents || null,
          solutionEvents: li.dataset.jsDomAttemptSolutionEvents || null,
          text: li.innerText || '',
        })),
        discard: document.getElementById('atlasJsDiscardNotice')?.innerText || '',
        runSummary: document.getElementById('atlasJsResultSummary')?.innerText || '',
        runStatus: document.getElementById('atlasJsResultSummary')?.dataset.resultStatus || null,
        runError: document.getElementById('atlasJsError')?.innerText || '',
        runConsole: [...document.querySelectorAll('#atlasJsConsole li')].map((li) => li.innerText),
        pilotOverallCount: document.querySelectorAll('#atlasJsEvaluationOverall').length,
        curriculumOverallCount: document.querySelectorAll('#atlasJsCurriculumEvaluationOverall').length,
      };
    }""")


def run_dom_tests(p, code=None, activity=None, timeout=45000):
    if activity is not None:
        select_dom_activity(p, activity)
    if code is not None:
        p.fill("#atlasJsCode", code)
    wait_until(p, "!document.getElementById('atlasJsDomRunTests')?.disabled")
    p.click("#atlasJsDomRunTests")
    wait_until(
        p,
        "(() => { const run = document.getElementById('atlasJsDomRunTests'); const running = document.getElementById('atlasJsDomEvaluationRunning'); "
        "const overall = document.getElementById('atlasJsDomEvaluationOverall'); const notice = document.getElementById('atlasJsDomEvaluationNotice'); "
        "const error = document.getElementById('atlasJsError'); return Boolean(run && !run.disabled && !running && (overall || notice || error)); })()",
        timeout=timeout,
    )
    return dom_snapshot(p)


def dom_preview_state(p):
    deadline = time.time() + 10
    last = None
    while time.time() < deadline:
        try:
            element = p.query_selector("#atlasJsPreview")
            frame = element.content_frame() if element is not None else None
            if frame is None:
                last = "preview iframe or content frame not ready"
            else:
                state = frame.evaluate("""() => {
                  const quantity = document.querySelector('#cart-quantity');
                  if (!quantity) return { ready: false };
                  const cart = document.querySelector('#cart');
                  const status = document.querySelector('#cart-status');
                  const note = document.querySelector('#cart-note');
                  return {
                    ready: true,
                    quantity: quantity.textContent,
                    total: document.querySelector('#cart-total')?.textContent ?? null,
                    status: status?.textContent ?? null,
                    note: note?.textContent ?? null,
                    cartClass: cart?.getAttribute('class') || '',
                    statusClass: status?.getAttribute('class') || '',
                    noteClass: note?.getAttribute('class') || '',
                    shopTitle: document.querySelector('#shop-title')?.textContent ?? null,
                    productName: document.querySelector('#product-name')?.textContent ?? null,
                    addCount: document.querySelectorAll('#add-item').length,
                    scriptCount: document.querySelectorAll('script').length,
                    imgCount: document.querySelectorAll('img').length,
                    svgCount: document.querySelectorAll('svg').length,
                    iframeCount: document.querySelectorAll('iframe').length,
                    csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '',
                    bodyHtml: document.body?.innerHTML || '',
                    xss: window.__atlasXss ?? null,
                  };
                }""")
                if state.get("ready"):
                    return frame, state
                last = "Module 3 preview document not ready"
        except Exception as exc:
            last = exc
        time.sleep(0.05)
    raise AssertionError(f"Module 3 JavaScript preview frame not found; last={last!r}")


def get_atlas_db_state(p):
    return atlas_db_state(p)


def test_dom_module3_official_solutions_ui_preview_and_reference_evidence(jspage):
    """ATLAS JS DOM CURRICULUM 01: the Module 3 experimental preview exposes six
    progressive DOM activities and the interactive cart mini-project; every
    official solution passes real controlled-click scenarios through the
    isolated Runner, and the sanitized preview matches the last observed
    scenario with no learner script."""
    open_js_workspace(jspage)
    content = dom_content(jspage)
    items = content["items"]
    assert list(items.keys()) == [
        "atlas.js-dom-selecting",
        "atlas.js-dom-updating",
        "atlas.js-dom-classes",
        "atlas.js-dom-events",
        "atlas.js-dom-state",
        "atlas.js-dom-debugging",
        "atlas.js-dom-interactive-cart",
    ]
    assert content["module"]["title"] == "Module 3 - JavaScript DOM & Events"
    assert content["module"]["version"] == "atlas-js-module3@5"
    assert content["module"]["policy"] == "atlas-js-module3-durable@5"
    assert content["module"]["contract"] == "atlas-js-dom-curriculum@1"
    assert content["module"]["activityIds"] == list(items.keys())[:6]
    assert content["module"]["projectId"] == "atlas.js-dom-interactive-cart"
    assert len(content["referentials"]) == 35
    assert {f"atlas:{item_id}@1" for item_id in items} <= set(content["referentials"])
    assert {f"atlas:{item_id}@2" for item_id in items} <= set(content["referentials"])
    assert {f"atlas:{item_id}@3" for item_id in items} <= set(content["referentials"])
    assert {f"atlas:{item_id}@4" for item_id in items} <= set(content["referentials"])
    assert {f"atlas:{item_id}@5" for item_id in items} <= set(content["referentials"])
    assert jspage.locator("#atlasJsDomActivity option").count() == 7
    assert jspage.locator("#atlasJsDomRunTests").inner_text() == "Run tests"
    # The existing Module 2 panel and primary action remain intact and separate.
    assert jspage.locator("#atlasJsModule2Panel").count() == 1
    assert "Module 2" in jspage.inner_text("#atlasJsModule2Panel")
    assert jspage.locator("#atlasJsCurriculumRunTests").count() == 1
    module_text = jspage.inner_text("#atlasJsModule3Panel")
    for fragment in (
        "Module 3",
        "Local durable edition @5",
        "saved locally",
        "confirmed @5 attempts can credit local skills",
        "Confirmed saved @5 attempts with both integrity gates passed can credit demonstrated Module 3 skills",
        "historical @4 evidence remains readable under JSDOM-PASS-001 eligibility, and @1/@2/@3 attempts remain experimental history and never credit",
        "Interactions are controlled by the host",
        "contains no learner JavaScript",
        "javascript.module3",
    ):
        assert fragment in module_text, fragment

    initial = dom_snapshot(jspage)
    assert initial["activity"] == "atlas.js-dom-selecting"
    assert "Activity 1 of 6" in initial["meta"] and "Version 5" in initial["meta"]
    assert "atlas:atlas.js-dom-selecting@5" in initial["meta"]
    assert "web.js-dom-select.apply" in initial["meta"]
    assert "id" in initial["objectives"].lower()
    assert "Module 2" in initial["prerequisites"]
    assert "querySelector" in initial["activityExplanation"]
    assert "querySelector" in initial["guidedCode"] and initial["guidedNote"]
    assert "Harbor & Pine" in initial["brief"]
    assert "subtitle" in initial["tasks"]
    assert len(initial["tests"]) == 2
    assert initial["hints"] == []
    assert initial["hintLabel"] == "Show hint 1 of 3" and initial["hintDisabled"] is False
    assert "querySelector('#shop-title').textContent" in initial["solutionCode"]
    assert len(initial["solutionExplanation"]) > 40
    assert initial["solutionWrapper"] == {"open": "false", "consulted": "false", "consultations": "0"}
    assert initial["toggleExists"] and initial["contentHidden"] is True
    assert initial["empty"] is True and initial["rows"] == [] and initial["status"] is None
    assert initial["pilotOverallCount"] == 0 and initial["curriculumOverallCount"] == 0
    assert "atlas-js-dom-curriculum@1" in initial["version"]
    assert "atlas-js-module3@5" in initial["version"]
    assert "atlas-js-module3-durable@5" in initial["version"]
    assert "20261220" in initial["version"]

    # Selecting Module 3 switches the preview to the Module 3 fixture. It is
    # static, script-free, sandboxed and host-controlled.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    frame0, preview0 = dom_preview_state(jspage)
    assert preview0["quantity"] == "Quantity: 0" and preview0["total"] == "Total: 0 \u20ac"
    assert preview0["status"] == "Cart is empty." and preview0["note"] == "Add an item to start."
    assert preview0["scriptCount"] == 0 and preview0["imgCount"] == 0 and preview0["iframeCount"] == 0
    assert "script-src 'none'" in preview0["csp"] and "default-src 'none'" in preview0["csp"]
    assert jspage.locator("#atlasJsPreview").get_attribute("sandbox") == ""
    assert "Module 3" in jspage.inner_text("#atlasJsPreviewStatus")
    assert "no learner script" in jspage.inner_text("#atlasJsPreviewStatus").lower()

    # Free Run executes the Module 3 starter in a fresh isolated context and
    # updates the Module 3 preview, but is never a pedagogical evaluation.
    jspage.click("#atlasJsRun")
    free_run = wait_run_done(jspage)
    assert free_run["status"] == "ok" and "Completed (ok)" in free_run["summary"]
    after_free = dom_snapshot(jspage)
    assert after_free["status"] is None and after_free["rows"] == [] and after_free["empty"] is True
    assert after_free["pilotOverallCount"] == 0 and after_free["curriculumOverallCount"] == 0
    _, free_preview = dom_preview_state(jspage)
    assert free_preview["quantity"] == "Quantity: 0" and free_preview["status"] == "Cart is empty."
    assert free_preview["scriptCount"] == 0 and "script-src 'none'" in free_preview["csp"]

    for item_id, item in items.items():
        snap = run_dom_tests(jspage, code=item["solutionCode"], activity=item_id)
        assert snap["status"] == "passed", (item_id, snap["overall"], snap["evaluationExplanation"], [r for r in snap["rows"] if r["status"] != "passed"][:3])
        assert snap["outcome"] == "independent", (item_id, snap["overall"])
        assert snap["durableCredit"] == "true" and snap["persisted"] == "true", (item_id, snap["durableCredit"], snap["persisted"])
        assert snap["hintsUsed"] == "0" and snap["seed"] == "20261220"
        assert snap["overallSolutionConsulted"] == "false" and snap["overallSolutionConsultations"] == "0"
        fixed = item["scenarioCounts"]["fixed"]
        generated = item["scenarioCounts"]["generated"]
        assert len(snap["rows"]) == fixed + generated
        assert sum(1 for row in snap["rows"] if row["kind"] == "fixed") == fixed
        assert sum(1 for row in snap["rows"] if row["kind"] == "generated") == generated
        assert all(row["status"] == "passed" and row["label"] == "Passed" for row in snap["rows"])
        assert any("Expected:" in row["text"] and "Obtained:" in row["text"] for row in snap["rows"])
        assert len(snap["checks"]) == 2 + len(item["tests"])
        assert [check["id"] for check in snap["checks"]][:2] == ["sync-subset", "observations-valid"]
        assert all(check["status"] == "passed" for check in snap["checks"])
        assert len(snap["skills"]) == len(item["skills"])
        assert all(skill["status"] == "demonstrated" for skill in snap["skills"])
        assert "Solved on your own" in snap["overall"]
        explanation = snap["evaluationExplanation"].lower()
        assert "local durable policy" in explanation
        assert "confirmed saved attempt" in explanation
        assert "historical @1/@2/@3 attempts remain experimental history" in explanation
        assert "Saved on this device as confirmed Module 3 @5 practice evidence" in snap["saveNotice"]
        assert "local Skill passport can credit demonstrated Module 3 skills" in snap["saveNotice"]
        assert "Historical @4 attempts remain readable under JSDOM-PASS-001 eligibility" in snap["saveNotice"]
        assert "@1/@2/@3 attempts remain experimental and are never credited" in snap["saveNotice"]
        assert snap["domAttempts"] and snap["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
        assert item["evaluationRef"] in snap["version"]
        assert snap["pilotOverallCount"] == 0 and snap["curriculumOverallCount"] == 0
        assert "Module 3" in snap["previewStatus"]
        assert "no learner script" in snap["previewStatus"].lower()
        if item_id == "atlas.js-dom-interactive-cart":
            assert len(snap["skills"]) == 5
            assert len(snap["rows"]) == 15
            row_ids = {row["id"] for row in snap["rows"]}
            for boundary_id in (
                "initial-empty",
                "remove-from-empty",
                "repeated-remove-below-zero",
                "reset-after-three-adds",
                "new-interaction-after-reset",
                "two-adds-discount",
                "discount-removed-on-remove",
            ):
                assert boundary_id in row_ids, boundary_id
            assert sum(1 for row in snap["rows"] if row["kind"] == "generated") == 5
            # Preview concordance: the iframe contains the sanitized snapshot
            # of the last scenario that returned one, with its exact observed
            # texts and classes.
            import re as _re
            match = _re.search(r'evaluation scenario "([^"]+)"', snap["previewStatus"])
            assert match, snap["previewStatus"]
            scenario_id = match.group(1)
            expected = jspage.evaluate("""async ({ itemId, scenarioId }) => {
              const m = await import('/atlas/js-dom-curriculum.mjs');
              const plan = m.getAtlasJsDomPlan(itemId);
              const scenario = plan.scenarios.find((s) => s.id === scenarioId);
              return scenario ? {
                observeIds: [...scenario.observeIds],
                expectedTexts: { ...scenario.expectedTexts },
                expectedClasses: Object.fromEntries(Object.entries(scenario.expectedClasses).map(([key, value]) => [key, [...value]])),
              } : null;
            }""", {"itemId": item_id, "scenarioId": scenario_id})
            assert expected is not None, scenario_id
            frame, preview = dom_preview_state(jspage)
            key_to_dom = {
                "cart-quantity": "quantity",
                "cart-total": "total",
                "cart-status": "status",
                "cart-note": "note",
            }
            for observe_id in expected["observeIds"]:
                assert preview[key_to_dom[observe_id]] == expected["expectedTexts"][observe_id], (observe_id, preview, expected)
            class_to_dom = {
                "cart": "cartClass",
                "cart-status": "statusClass",
                "cart-note": "noteClass",
            }
            for element_id, expected_classes in expected["expectedClasses"].items():
                actual = sorted(preview[class_to_dom[element_id]].split())
                assert actual == sorted(expected_classes), (element_id, actual, expected_classes)
            assert preview["scriptCount"] == 0 and preview["imgCount"] == 0 and preview["iframeCount"] == 0
            assert "script-src 'none'" in preview["csp"]
            # Clicking inside the sandboxed preview never runs learner code or
            # changes the displayed virtual-DOM snapshot.
            frame.locator("#add-item").click()
            time.sleep(0.2)
            _, preview_after_click = dom_preview_state(jspage)
            assert preview_after_click["quantity"] == preview["quantity"]
            assert preview_after_click["total"] == preview["total"]
            assert preview_after_click["status"] == preview["status"]

    # Confirmed @5 attempts credit all six DOM skills as local practice
    # evidence in the 24-skill passport, and the project attempt appears with
    # only its demonstrated mapped skills (never debugging).
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert jspage.locator("#atlasPassport [data-atlas-skill]").count() == 24
    for skill in (
        "web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply",
        "web.js-dom-events.apply", "web.js-dom-state.apply", "web.js-dom-debugging.apply",
    ):
        row = jspage.locator(f'[data-atlas-skill="{skill}"]')
        assert row.get_attribute("data-atlas-evidence") == "independent", skill
        assert row.locator("td").nth(1).inner_text().strip() == "Solved on your own", skill
    projects = jspage.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 1
    project_text = projects.first.inner_text()
    assert "Harbor & Pine interactive cart" in project_text and "Solved on your own" in project_text
    for skill in ("web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply", "web.js-dom-events.apply", "web.js-dom-state.apply"):
        assert skill in project_text, skill
    assert "web.js-dom-debugging.apply" not in project_text
    assert "atlas-js-module3-durable@5" in jspage.inner_text("#atlasPassportJsPolicy")
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert jspage.errors == []


def test_dom_module3_alternatives_starters_and_technical_classification(jspage):
    """Legitimate alternative DOM solutions pass all official scenarios, every
    starter stays incomplete, out-of-scope/unsupported DOM APIs and runtime
    errors are distinguished, timeout/Stop never validate, and the next run
    recovers in a fresh context."""
    open_js_workspace(jspage)
    content = dom_content(jspage)
    items = content["items"]

    for item_id, code in DOM_MODULE3_ALTERNATIVES.items():
        snap = run_dom_tests(jspage, code=code, activity=item_id)
        assert snap["status"] == "passed", (item_id, snap["overall"], [r for r in snap["rows"] if r["status"] != "passed"][:3])
        assert snap["outcome"] == "independent", (item_id, snap["outcome"])
        assert all(row["status"] == "passed" for row in snap["rows"])
        assert snap["durableCredit"] == "true" and snap["persisted"] == "true"

    for item_id, item in items.items():
        snap = run_dom_tests(jspage, code=item["starterCode"], activity=item_id)
        assert snap["status"] == "failed", (item_id, snap["overall"], snap["outcome"])
        assert snap["outcome"] in ("failed", "partial"), (item_id, snap["outcome"])
        assert any(row["status"] != "passed" for row in snap["rows"])
        assert not all(row["status"] == "passed" for row in snap["rows"])
        assert snap["durableCredit"] == "true" and snap["persisted"] == "true"

    # A constant answer that only paints the empty status cannot satisfy the
    # varying click sequences of the interactive cart mini-project.
    constant_cart = (
        "const status = document.querySelector('#cart-status');\n"
        "status.textContent = 'Cart is empty.';\n"
    )
    constant = run_dom_tests(jspage, code=constant_cart, activity="atlas.js-dom-interactive-cart")
    assert constant["status"] == "failed" and constant["outcome"] in ("failed", "partial"), constant["overall"]
    assert any(row["status"] == "failed" for row in constant["rows"])
    assert not all(row["status"] == "passed" for row in constant["rows"])

    # DOM-002: the hardcoded default Updating solution no longer passes; fixtures
    # vary product name and stock state while the explicit 40 € price stays fixed.
    hardcoded_updating = (
        "document.querySelector('#cart-title').textContent = 'Cart for Ash lounge chair';\n"
        "document.querySelector('#product-price').textContent = 'Unit price: 40 \u20ac';\n"
        "document.querySelector('#stock-status').textContent = 'Stock status: In stock';\n"
    )
    hardcoded = run_dom_tests(jspage, code=hardcoded_updating, activity="atlas.js-dom-updating")
    assert hardcoded["status"] == "failed" and hardcoded["outcome"] in ("failed", "partial"), hardcoded["overall"]
    assert any(row["status"] == "failed" and ("#cart-title" in row["text"] or "#stock-status" in row["text"]) for row in hardcoded["rows"])
    assert any("Cedar dining table" in row["text"] or "In stock: 3 left" in row["text"] for row in hardcoded["rows"])

    # Updating must preserve unrelated cart controls/content as well.
    careless_updating = items["atlas.js-dom-updating"]["solutionCode"] + "document.querySelector('#cart-note').textContent = 'Overwritten by mistake';\n"
    careless = run_dom_tests(jspage, code=careless_updating, activity="atlas.js-dom-updating")
    assert careless["status"] == "failed" and careless["outcome"] in ("failed", "partial"), careless["overall"]
    assert any(row["status"] == "failed" and "#cart-note" in row["text"] for row in careless["rows"])

    # Static Selecting/Classes fixture variants check preservation of unrelated
    # content/classes rather than presenting unchanged no-op clicks as coverage.
    selecting_generated = jspage.evaluate("""async () => {
      const m = await import('/atlas/js-dom-curriculum.mjs');
      const plan = m.getAtlasJsDomPlan('atlas.js-dom-selecting');
      return plan.scenarios.filter((s) => s.generated).map((s) => ({
        id: s.id, fixture: s.fixtureLabel, cartTitle: s.expectedTexts['cart-title'],
        productClasses: s.expectedClasses.product.join(' '),
      }));
    }""")
    assert all(entry["fixture"] != "default" for entry in selecting_generated)
    assert len({entry["cartTitle"] for entry in selecting_generated}) > 1
    classes_generated = jspage.evaluate("""async () => {
      const m = await import('/atlas/js-dom-curriculum.mjs');
      const plan = m.getAtlasJsDomPlan('atlas.js-dom-classes');
      return plan.scenarios.filter((s) => s.generated).map((s) => ({
        id: s.id, fixture: s.fixtureLabel,
        product: s.expectedClasses.product, stock: s.expectedClasses['stock-status'],
        note: s.expectedClasses['cart-note'], cart: s.expectedClasses.cart,
        cartStatus: s.expectedClasses['cart-status'],
        fixtureProduct: s.fixtureData.productClasses, fixtureStock: s.fixtureData.stockClasses,
        fixtureNote: s.fixtureData.cartNoteClasses, fixtureCart: s.fixtureData.cartClasses,
        fixtureCartStatus: s.fixtureData.cartStatusClasses,
      }));
    }""")
    assert all(entry["fixture"] != "default" for entry in classes_generated)
    assert any(len(entry["product"]) > 2 and len(entry["stock"]) > 2 and len(entry["note"]) > 1 for entry in classes_generated)
    # Unrelated fixture content and extra class tokens are preserved exactly
    # while the requested classes are added/removed.
    for entry in classes_generated:
        assert sorted(entry["product"]) == sorted(entry["fixtureProduct"] + ["featured"])
        assert sorted(entry["stock"]) == sorted([c for c in entry["fixtureStock"] if c != "muted"] + ["available"])
        assert sorted(entry["note"]) == sorted([c for c in entry["fixtureNote"] if c != "muted"])
        assert sorted(entry["cart"]) == sorted(entry["fixtureCart"])
        assert sorted(entry["cartStatus"]) == sorted(entry["fixtureCartStatus"])

    # Out-of-contract Promise syntax is not evaluated, never a pedagogical pass.
    selecting = items["atlas.js-dom-selecting"]["solutionCode"]
    promise_code = "Promise.resolve('x');\n" + selecting
    out = run_dom_tests(jspage, code=promise_code, activity="atlas.js-dom-selecting")
    assert out["status"] == "not-evaluated" and out["outcome"] == "not-evaluated", out["overall"]
    assert all(row["status"] == "not-evaluated" for row in out["rows"])
    assert "outside the supported synchronous subset" in out["evalPanelText"]
    assert out["skills"] and all(skill["status"] == "not-evaluated" for skill in out["skills"])
    assert out["checks"][0]["id"] == "sync-subset" and out["checks"][0]["status"] == "failed"

    # Unsupported DOM API (querySelectorAll) is outside the supported DOM
    # subset and classified as not-evaluated/out-of-scope, not as a pass.
    unsupported_dom = "document.querySelectorAll('button');\n" + selecting
    unsupported = run_dom_tests(jspage, code=unsupported_dom, activity="atlas.js-dom-selecting")
    assert unsupported["status"] == "not-evaluated" and unsupported["outcome"] == "not-evaluated", unsupported["overall"]
    assert "outside the supported DOM/virtual-DOM subset" in unsupported["evalPanelText"]
    assert all(skill["status"] == "not-evaluated" for skill in unsupported["skills"])

    # A pedagogical runtime mistake (wrong selector / null dereference) is a
    # failed evaluated result with gates passed, distinct from out-of-scope.
    runtime_error = "document.querySelector('#missing-element').textContent = 'x';\n"
    failed = run_dom_tests(jspage, code=runtime_error, activity="atlas.js-dom-selecting")
    assert failed["status"] == "failed" and failed["outcome"] == "failed", (failed["overall"], failed["evalPanelText"])
    assert all(row["status"] == "failed" for row in failed["rows"])
    assert any("raised an error" in row["text"] for row in failed["rows"])
    assert failed["checks"][0]["status"] == "passed" and failed["checks"][1]["status"] == "passed"
    assert all(skill["status"] == "not-demonstrated" for skill in failed["skills"])

    # Timeout: infinite loop in one scenario breaks the run into explicit
    # Not evaluated rows and never demonstrates a skill.
    timed_out = run_dom_tests(jspage, code="while (true) { }", activity="atlas.js-dom-selecting", timeout=30000)
    assert timed_out["status"] == "not-evaluated" and timed_out["outcome"] == "not-evaluated", (timed_out["overall"], timed_out["evalPanelText"])
    assert all(row["status"] == "not-evaluated" for row in timed_out["rows"])
    assert any("timeout" in row["text"].lower() or "timed out" in row["text"].lower() for row in timed_out["rows"])
    assert all(skill["status"] == "not-evaluated" for skill in timed_out["skills"])

    # Stop: explicit stopped execution is Not evaluated and never a pass.
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsDomRunTests')?.disabled")
    jspage.click("#atlasJsDomRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.click("#atlasJsStop")
    wait_until(
        jspage,
        "document.getElementById('atlasJsDomEvaluationOverall')?.dataset.domOutcome === 'not-evaluated' && !document.getElementById('atlasJsDomEvaluationRunning')",
        timeout=15000,
    )
    stopped = dom_snapshot(jspage)
    assert stopped["status"] == "not-evaluated" and stopped["outcome"] == "not-evaluated", stopped["overall"]
    assert all(row["status"] == "not-evaluated" for row in stopped["rows"])
    assert "stopped" in stopped["evalPanelText"].lower() or "stop" in stopped["evalPanelText"].lower()
    assert all(skill["status"] == "not-evaluated" for skill in stopped["skills"])

    recovered = run_dom_tests(jspage, code=selecting, activity="atlas.js-dom-selecting")
    assert recovered["status"] == "passed" and recovered["outcome"] == "independent"
    assert not jspage.errors


def js_dom_of(state):
    doc = js_doc_of(state)
    return ((doc.get("javascript") or {}).get("module3") or {})


def js_module2_core(state):
    js = js_section(state)
    prefs = js.get("preferences") or {}
    return {
        "drafts": js.get("drafts", {}),
        "revisions": js.get("revisions", {}),
        "attempts": js.get("attempts", []),
        "assistanceEvents": js.get("assistanceEvents", []),
        "lastActivityId": prefs.get("lastActivityId"),
    }


def test_dom_module3_assistance_stale_stop_and_persistent_experimental_history(jspage):
    """ATLAS JS DOM PERSISTENCE 01 / SKILL PASSPORT 01: Module 3 drafts,
    revisions, @5 evaluated attempts and assistance are saved locally in the
    isolated javascript.module3 section; Module 2 JS data is untouched,
    stale/discarded results never appear, and confirmed @5 attempts credit
    demonstrated skills locally while help stays with-help."""
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    act(jspage, "atlas-js-open")
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")
    baseline = atlas_db_state(jspage)
    base_m2 = js_module2_core(baseline)
    base_local = storage_snapshot(jspage)["local"]
    content = dom_content(jspage)
    items = content["items"]
    solution = items["atlas.js-dom-selecting"]["solutionCode"]

    select_dom_activity(jspage, "atlas.js-dom-selecting")
    jspage.click("#atlasJsShowDomHint")
    wait_until(jspage, "document.getElementById('atlasJsDomHint1')?.innerText.includes('selectors')")
    assert jspage.inner_text("#atlasJsShowDomHint") == "Show hint 2 of 3"
    wait_until(jspage, "document.getElementById('atlasJsDomHint2') === null")
    jspage.click("#atlasJsDomToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsDomSolutionContent')?.hidden === false")
    assert jspage.locator("#atlasJsDomToggleSolution").get_attribute("aria-expanded") == "true"
    assert "Reference solution consulted" in jspage.inner_text("#atlasJsDomSolutionNotice")
    wait_js_db(
        jspage,
        lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 2
        and {e["kind"] for e in js_dom_of(s).get("assistanceEvents", [])} == {"hint-opened", "solution-consulted"},
    )
    waited = run_dom_tests(jspage, code=solution, activity=None)
    assert waited["status"] == "passed" and waited["outcome"] == "with-help", (waited["overall"], waited["evaluationExplanation"])
    assert waited["hintsUsed"] == "1"
    assert waited["overallSolutionConsulted"] == "true" and waited["overallSolutionConsultations"] == "1"
    assert waited["durableCredit"] == "true" and waited["persisted"] == "true"
    assert "Solved with guidance" in waited["overall"]
    assert "1 hint" in waited["evaluationExplanation"] and "reference solution consulted" in waited["evaluationExplanation"]
    assert "local durable policy" in waited["evaluationExplanation"].lower()
    assert "confirmed saved attempt" in waited["evaluationExplanation"].lower()
    assert "historical @1/@2/@3 attempts remain experimental history" in waited["evaluationExplanation"]
    assert "Saved on this device as confirmed Module 3 @5 practice evidence" in waited["saveNotice"]
    assert "local Skill passport can credit demonstrated Module 3 skills" in waited["saveNotice"]
    assert "Saved Module 3 work" in waited["domPersistence"]
    assert "Confirmed @5 attempts with both integrity gates passed can credit demonstrated Module 3 skills" in waited["domPersistence"]
    assert "@1/@2/@3 attempts remain experimental history and never credit" in waited["domPersistence"]
    assert waited["domAttempts"] and waited["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
    assert waited["domAttempts"][0]["ref"] == "atlas:atlas.js-dom-selecting@5"
    assert waited["domAttempts"][0]["seed"] == "20261220"
    saved1 = wait_js_db(
        jspage,
        lambda s: len(js_dom_of(s).get("attempts", [])) == 1
        and js_dom_of(s).get("drafts", {}).get("atlas.js-dom-selecting", {}).get("code") == solution,
    )
    dom1 = js_dom_of(saved1)
    attempt1 = dom1["attempts"][0]
    assert attempt1["activityId"] == "atlas.js-dom-selecting" and attempt1["version"] == 5
    assert attempt1["evaluationRef"] == "atlas:atlas.js-dom-selecting@5"
    assert attempt1["moduleVersion"] == "atlas-js-module3@5"
    assert attempt1["policy"] == "atlas-js-module3-durable@5"
    assert attempt1["outcome"] == "with-help" and attempt1["hintsUsed"] == 1 and attempt1["solutionConsultations"] == 1
    assert len(attempt1["results"]) == 6 and len(attempt1["assistanceEventIds"]) == 2
    assert any(r["kind"] == "check" and r["id"] == attempt1["codeRevisionId"] and r["code"] == solution for r in dom1["revisions"]["atlas.js-dom-selecting"])
    assert all(e["moduleId"] == "module3-javascript-dom-events" and e["durable"] is True and e["persisted"] is True for e in dom1["assistanceEvents"])
    assert js_module2_core(saved1) == base_m2, "Module 3 persistence must not alter Module 2 JavaScript records"
    assert js_section(saved1)["preferences"]["lastScope"] == "module3"
    assert js_dom_of(saved1)["preferences"]["lastActivityId"] == "atlas.js-dom-selecting"

    # Opening more help after a displayed result does not rewrite that result.
    jspage.click("#atlasJsShowDomHint")
    wait_until(jspage, "!!document.getElementById('atlasJsDomHint2')")
    wait_js_db(jspage, lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 3)
    jspage.click("#atlasJsDomToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsDomSolutionContent')?.hidden === true")
    still = dom_snapshot(jspage)
    assert still["outcome"] == "with-help" and still["hintsUsed"] == "1"
    assert still["overallSolutionConsultations"] == "1"
    wait_js_db(jspage, lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 3, timeout=3000)
    jspage.click("#atlasJsDomToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsDomSolutionContent')?.hidden === false")
    wait_js_db(jspage, lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 4)
    # Reopening increments the saved consultation count for the next run only.
    waited2 = run_dom_tests(jspage)
    assert waited2["outcome"] == "with-help" and waited2["hintsUsed"] == "2"
    assert waited2["overallSolutionConsultations"] == "2"
    saved2 = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 2)
    attempt2 = js_dom_of(saved2)["attempts"][1]
    assert attempt2["hintsUsed"] == 2 and attempt2["solutionConsultations"] == 2
    assert len(attempt2["assistanceEventIds"]) == 4
    assert js_module2_core(saved2) == base_m2

    # Switching to another Module 3 item restores its own draft and runs
    # independently; returning restores the saved selecting draft and help.
    independent = run_dom_tests(jspage, code=items["atlas.js-dom-updating"]["solutionCode"], activity="atlas.js-dom-updating")
    assert independent["status"] == "passed" and independent["outcome"] == "independent"
    assert independent["hintsUsed"] == "0" and independent["overallSolutionConsulted"] == "false"
    assert independent["persisted"] == "true" and independent["durableCredit"] == "true"
    wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 3)
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    back = dom_snapshot(jspage)
    assert back["code"] == solution, "returning to a Module 3 item restores its saved draft"
    assert back["hintCount"] == "2" and back["solutionWrapper"]["consulted"] == "true"
    assert back["solutionWrapper"]["consultations"] == "2"
    assert back["domAssistanceSummary"]["hints"] == "2" and back["domAssistanceSummary"]["solutions"] == "2"

    # Stale displayed result after editing: cleared and explained, not shown
    # as the result of the new code. The new draft is autosaved in module3.
    passed = run_dom_tests(jspage, code=solution)
    assert passed["status"] == "passed"
    edited_code = "// edited after the last tests\n" + solution
    jspage.fill("#atlasJsCode", edited_code)
    wait_until(
        jspage,
        "!document.getElementById('atlasJsDomEvaluationOverall') && "
        "document.getElementById('atlasJsDomEvaluationNotice')?.innerText.includes('cleared')",
    )
    edited = dom_snapshot(jspage)
    assert edited["rows"] == [] and edited["status"] is None and edited["empty"] is False
    assert "Module 3" in edited["notice"] and "not the result of the current editor text" in edited["notice"]
    assert "Module 3" in edited["discard"] and "not the result of the current editor text" in edited["discard"]
    wait_js_db(jspage, lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-selecting", {}).get("code") == edited_code)
    # The preview resets to the static Module 3 fixture after the stale result.
    _, reset_preview = dom_preview_state(jspage)
    assert reset_preview["quantity"] == "Quantity: 0" and reset_preview["status"] == "Cart is empty."

    # Code change while a Module 3 evaluation is running discards late results.
    jspage.fill("#atlasJsCode", "while (true) { }")
    wait_until(jspage, "!document.getElementById('atlasJsDomRunTests')?.disabled")
    jspage.click("#atlasJsDomRunTests")
    wait_until(jspage, "document.getElementById('atlasJsRunning')?.dataset.phase === 'command'")
    jspage.fill("#atlasJsCode", solution)
    wait_until(jspage, "document.getElementById('atlasJsDomEvaluationRunning')?.innerText.includes('discarded')")
    jspage.click("#atlasJsStop")
    wait_until(
        jspage,
        "document.getElementById('atlasJsDomEvaluationNotice')?.innerText.includes('discarded') && !document.getElementById('atlasJsDomEvaluationRunning')",
        timeout=15000,
    )
    discarded = dom_snapshot(jspage)
    assert discarded["status"] is None and discarded["rows"] == [] and discarded["running"] is False
    assert "discarded and are not displayed for the current code" in discarded["notice"]
    final_state = wait_js_db(
        jspage,
        lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-selecting", {}).get("code") == solution
        and len(js_dom_of(s).get("attempts", [])) == 4,
    )
    assert js_module2_core(final_state) == base_m2, "Module 3 only writes the isolated module3 subsection"
    assert storage_snapshot(jspage)["local"] == base_local, "Module 3 must not write localStorage in normal operation"
    assert jspage.evaluate("""async () => {
      const m = await import('/atlas/content.mjs');
      const dom = await import('/atlas/js-dom-curriculum.mjs');
      return Object.keys(dom.ATLAS_JS_DOM_SKILLS).every((skill) => Object.hasOwn(m.ATLAS_SKILLS, skill));
    }""") is True
    saved_doc = js_doc_of(final_state)
    credit = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", saved_doc)
    assert credit["credited"] == {
        "web.js-dom-select.apply": {"independent": False, "withHelp": True, "attempts": 3},
        "web.js-dom-text.apply": {"independent": True, "withHelp": False, "attempts": 1},
    }, credit["credited"]
    assert credit["evidence"]["totals"]["skillsCredited"] == 2
    assert credit["evidence"]["totals"]["attempts"] == 4
    assert credit["evidence"]["totals"]["experimental"] == 0
    assert credit["evidence"]["experimental"] == []
    assert credit["evidence"]["skills"]["web.js-dom-text.apply"]["status"] == "independent"
    assert credit["evidence"]["skills"]["web.js-dom-select.apply"]["status"] == "with-help"
    assert all(row["module"] == "module3" and row["durable"] is True and row["experimental"] is False and len(row["creditedSkills"]) == 1 for row in credit["evidence"]["attempts"])

    # After reload the last Module 3 item, saved draft and assistance counters
    # are restored from IndexedDB; no evaluation result is displayed.
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(solution)}")
    reloaded = dom_snapshot(jspage)
    assert reloaded["activity"] == "atlas.js-dom-selecting"
    assert reloaded["code"] == solution
    assert reloaded["empty"] is True and reloaded["rows"] == [] and reloaded["status"] is None
    assert reloaded["hintCount"] == "2" and reloaded["solutionWrapper"]["consulted"] == "true"
    assert reloaded["solutionWrapper"]["consultations"] == "2"
    assert len(reloaded["domAttempts"]) == 4
    assert all(attempt["credit"] == "durable-local-when-confirmed" for attempt in reloaded["domAttempts"])
    assert "autosaved on this device" in reloaded["domSavedState"]
    assert "Confirmed @5 attempts with both integrity gates passed can credit demonstrated Module 3 skills" in reloaded["domPersistence"]
    assert "@1/@2/@3 attempts remain experimental history and never credit" in reloaded["domPersistence"]
    assert reloaded["hints"][0].startswith("Hint 1") or "Hint 1" in reloaded["hints"][0]
    assert not jspage.errors


def test_dom_review01_dom001_scope_isolation_with_persistent_module3_and_module2_preservation(jspage, js_browser, js_origins, tmp_path):
    """DOM-001 + DOM PERSISTENCE 01: Module 3, Module 2 and pilot bytes stay in
    their own scope and storage section. Module 3 drafts persist only in
    javascript.module3; Module 2 drafts, revisions, attempts and backing
    evidence are restored/preserved across all scope transitions, including
    selecting the already-selected first Module 2 item after Module 3. Pilot
    bytes are never persisted. Verified with real IndexedDB and native v2
    export/import in a blank profile."""
    open_js_workspace(jspage)
    content = curriculum_content(jspage)
    dom_items = dom_content(jspage)["items"]
    variables = content["items"]["atlas.js-variables-types"]
    solution = variables["solutionCode"]
    M2_CODE = "// DOM-001 Module 2 saved draft\n" + solution
    M3_CODE = dom_items["atlas.js-dom-selecting"]["solutionCode"]
    M3_MARKER = "// DOM-001 Module 3 marker persists only in module3\n" + M3_CODE
    PILOT_MARKER = "// DOM-001 pilot marker must never persist\nreturn 0;\n"
    M2_HEAD = "// DOM-001 Module 2 saved draft"
    M3_HEAD = "// DOM-001 Module 3 marker persists only in module3"
    PILOT_HEAD = "// DOM-001 pilot marker must never persist"

    def module2_text(js):
        return json.dumps({key: js.get(key) for key in ("drafts", "revisions", "attempts", "assistanceEvents")}, ensure_ascii=False)

    def module3_text(js):
        return json.dumps(js.get("module3") or {}, ensure_ascii=False)

    def assert_scopes_clean(label):
        state = atlas_db_state(jspage)
        js = js_section(state)
        raw_m2 = module2_text(js)
        raw_m3 = module3_text(js)
        assert M3_HEAD not in raw_m2, (label, "Module 3 bytes entered Module 2 storage")
        assert PILOT_HEAD not in raw_m2, (label, "pilot bytes entered Module 2 storage")
        assert "atlas.js-dom-" not in raw_m2 and "atlas-js-module3" not in raw_m2, label
        assert PILOT_HEAD not in raw_m3, (label, "pilot bytes entered Module 3 storage")
        assert "atlas-js-module2" not in raw_m3 and M2_HEAD not in raw_m3, (label, "Module 2 bytes entered Module 3 storage")
        return js

    def wait_scope_state(predicate, label):
        try:
            return wait_js_db(jspage, predicate)
        except AssertionError as exc:
            raise AssertionError(f"{label}: {exc}") from exc

    # Saved Module 2 draft, revision and evaluated attempt with real storage.
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsCode')?.value.includes('productPriceLabel')")
    # Typing before this save ends replaces it, on purpose: the newer code wins.
    wait_js_db(jspage, lambda s: any(r["kind"] == "start" for r in js_section(s).get("revisions", {}).get("atlas.js-variables-types", [])))
    snap = run_curriculum_tests(jspage, code=M2_CODE, activity="atlas.js-variables-types")
    assert snap["status"] == "passed" and snap["outcome"] == "independent"
    wait_until(jspage, "document.getElementById('atlasJsCurriculumSaveNotice')?.innerText.includes('Saved on this device')")
    base_state = wait_js_db(
        jspage,
        lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == M2_CODE
        and len(js_section(s).get("attempts", [])) == 1,
    )
    base_js = js_section(base_state)
    base_attempt = base_js["attempts"][0]
    base_rev_ids = {r["id"] for r in base_js["revisions"]["atlas.js-variables-types"]}
    rev_code_v = next(r["id"] for r in base_js["revisions"]["atlas.js-variables-types"] if r["code"] == M2_CODE and r["kind"] == "check")
    rev_start = next(r["id"] for r in base_js["revisions"]["atlas.js-variables-types"] if r["code"] == variables["starterCode"] and r["kind"] == "start")

    def restore_code_v():
        jspage.locator(f'[data-action="atlas-js-restore-revision:{rev_code_v}"]').first.click()
        wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(M2_CODE)}")
        wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == M2_CODE)

    # Module 3 selection and edits persist only in javascript.module3.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(dom_items['atlas.js-dom-selecting']['starterCode'])}")
    jspage.fill("#atlasJsCode", M3_MARKER)
    m3_saved = wait_scope_state(
        lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-selecting", {}).get("code") == M3_MARKER,
        "Module 3 draft is saved locally",
    )
    m3_js = assert_scopes_clean("module3 edit")
    assert js_section(m3_saved)["drafts"]["atlas.js-variables-types"]["code"] == M2_CODE
    assert len(js_section(m3_saved)["attempts"]) == 1
    assert js_dom_of(m3_saved)["attempts"] == []
    assert any(r["code"] == M3_MARKER for r in js_dom_of(m3_saved).get("revisions", {}).get("atlas.js-dom-selecting", []))

    # Selecting the already-selected first Module 2 item works and restores
    # its saved draft; the Module 3 draft stays in module3.
    assert jspage.input_value("#atlasJsActivity") == "atlas.js-variables-types"
    jspage.select_option("#atlasJsActivity", "atlas.js-variables-types")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(M2_CODE)}")
    restored_snap = curriculum_snapshot(jspage)
    assert restored_snap["activity"] == "atlas.js-variables-types"
    assert "Saved code draft restored" in restored_snap["notice"]
    restored_js = assert_scopes_clean("module3 -> first Module 2 item")
    assert restored_js["drafts"]["atlas.js-variables-types"]["code"] == M2_CODE
    assert js_dom_of(atlas_db_state(jspage))["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER

    # loadActivityStarter from Module 3 preserves only Module 2 material.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(M3_MARKER)}")
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('previous code was kept as a saved revision')")
    started = wait_scope_state(
        lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == variables["starterCode"],
        "module3 -> loadActivityStarter",
    )
    started_js = assert_scopes_clean("module3 -> loadActivityStarter")
    assert js_section(started)["drafts"]["atlas.js-variables-types"]["code"] == variables["starterCode"]
    assert any(r["kind"] == "start" and r["code"] == variables["starterCode"] for r in started_js["revisions"]["atlas.js-variables-types"])
    assert js_dom_of(started)["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER
    restore_code_v()

    # restoreRevision from Module 3 never uses Module 3 bytes as a manual
    # Module 2 revision.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    jspage.locator(f'[data-action="atlas-js-restore-revision:{rev_start}"]').first.click()
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(variables['starterCode'])}")
    restored_rev = wait_scope_state(
        lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == variables["starterCode"]
        and any(r["kind"] == "restore" and r["code"] == variables["starterCode"] for r in js_section(s)["revisions"]["atlas.js-variables-types"]),
        "module3 -> restoreRevision",
    )
    assert_scopes_clean("module3 -> restoreRevision")
    assert js_section(restored_rev)["drafts"]["atlas.js-variables-types"]["code"] == variables["starterCode"]
    assert js_dom_of(restored_rev)["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER
    restore_code_v()

    # runCurriculumTests from Module 3 restores and evaluates the real Module 2
    # draft, never the Module 3 editor bytes; Module 3 draft is preserved.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    assert jspage.input_value("#atlasJsCode") == M3_MARKER
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    jspage.click("#atlasJsCurriculumRunTests")
    state_after_m3_run = wait_scope_state(lambda s: len(js_section(s).get("attempts", [])) == 2, "module3 -> runCurriculumTests")
    m3_run_js = assert_scopes_clean("module3 -> runCurriculumTests")
    assert m3_run_js["drafts"]["atlas.js-variables-types"]["code"] == M2_CODE
    assert jspage.input_value("#atlasJsCode") == M2_CODE
    run_snap = curriculum_snapshot(jspage)
    assert run_snap["status"] == "passed" and run_snap["outcome"] == "independent"
    attempt2 = m3_run_js["attempts"][1]
    rev2 = next(r for r in m3_run_js["revisions"]["atlas.js-variables-types"] if r["id"] == attempt2["codeRevisionId"])
    assert rev2["code"] == M2_CODE and rev2["kind"] == "check"
    assert js_dom_of(state_after_m3_run)["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER
    assert js_dom_of(state_after_m3_run)["attempts"] == []

    # Pilot bytes never persist through loadActivityStarter, restoreRevision or
    # runCurriculumTests, and never enter either JS module section.
    select_pilot(jspage, "pilot-revenue")
    jspage.fill("#atlasJsCode", PILOT_MARKER)
    jspage.click("#atlasJsLoadActivityStarter")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('previous code was kept as a saved revision')")
    pilot_started = wait_scope_state(
        lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == variables["starterCode"],
        "pilot -> loadActivityStarter",
    )
    assert_scopes_clean("pilot -> loadActivityStarter")
    assert js_section(pilot_started)["drafts"]["atlas.js-variables-types"]["code"] == variables["starterCode"]
    assert js_dom_of(pilot_started)["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER
    restore_code_v()

    select_pilot(jspage, "pilot-cart-total")
    jspage.fill("#atlasJsCode", PILOT_MARKER)
    jspage.locator(f'[data-action="atlas-js-restore-revision:{rev_start}"]').first.click()
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(variables['starterCode'])}")
    wait_js_db(jspage, lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == variables["starterCode"])
    assert_scopes_clean("pilot -> restoreRevision")
    restore_code_v()

    select_pilot(jspage, "pilot-revenue")
    jspage.fill("#atlasJsCode", PILOT_MARKER)
    wait_until(jspage, "!document.getElementById('atlasJsCurriculumRunTests')?.disabled")
    jspage.click("#atlasJsCurriculumRunTests")
    state_after_pilot_run = wait_scope_state(lambda s: len(js_section(s).get("attempts", [])) == 3, "pilot -> runCurriculumTests")
    pilot_run_js = assert_scopes_clean("pilot -> runCurriculumTests")
    assert pilot_run_js["drafts"]["atlas.js-variables-types"]["code"] == M2_CODE
    assert jspage.input_value("#atlasJsCode") == M2_CODE
    pilot_snap = curriculum_snapshot(jspage)
    assert pilot_snap["status"] == "passed" and pilot_snap["outcome"] == "independent"
    attempt3 = pilot_run_js["attempts"][2]
    rev3 = next(r for r in pilot_run_js["revisions"]["atlas.js-variables-types"] if r["id"] == attempt3["codeRevisionId"])
    assert rev3["code"] == M2_CODE
    assert js_dom_of(state_after_pilot_run)["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER

    # Module 2 revisions and the original attempt evidence remain intact.
    final_js = assert_scopes_clean("final state")
    final_rev_ids = {r["id"] for r in final_js["revisions"]["atlas.js-variables-types"]}
    assert base_rev_ids <= final_rev_ids
    assert final_js["attempts"][0] == base_attempt
    assert [a["id"] for a in final_js["attempts"]] == [base_attempt["id"], attempt2["id"], attempt3["id"]]
    assert all(a["status"] == "passed" and a["outcome"] == "independent" for a in final_js["attempts"])
    assert final_js["module3"]["drafts"]["atlas.js-dom-selecting"]["code"] == M3_MARKER
    assert final_js["module3"]["attempts"] == []

    # Native ATLAS backup v2 carries both clean module sections: Module 2 has
    # no Module 3/pilot bytes; Module 3 has only its own experimental draft.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    with jspage.expect_download() as dl:
        act(jspage, "atlas-export")
    backup_path = tmp_path / "atlas-dom001-persistence-v2.json"
    dl.value.save_as(str(backup_path))
    backup = json.loads(backup_path.read_text(encoding="utf-8"))
    assert backup["format"] == "skilltrail.atlas.backup" and backup["version"] == 2
    assert backup["data"]["javascript"] == final_js
    raw_backup_m2 = module2_text(backup["data"]["javascript"])
    raw_backup_m3 = module3_text(backup["data"]["javascript"])
    assert M3_HEAD not in raw_backup_m2 and PILOT_HEAD not in raw_backup_m2
    assert "atlas.js-dom-" not in raw_backup_m2 and "atlas-js-module3" not in raw_backup_m2
    assert M3_HEAD in raw_backup_m3 and PILOT_HEAD not in raw_backup_m3
    assert M2_HEAD not in raw_backup_m3 and "atlas-js-module2" not in raw_backup_m3
    assert backup["data"]["javascript"]["drafts"]["atlas.js-variables-types"]["code"] == M2_CODE
    assert len(backup["data"]["javascript"]["attempts"]) == 3

    # The exported backup round-trips cleanly into a blank profile with the
    # Module 2 and Module 3 sections preserved separately.
    ctx = js_browser.new_context(accept_downloads=True)
    b = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_atlas(b)
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        b.set_input_files("#atlasImport", str(backup_path))
        b.wait_for_selector("#atlasImportBox")
        preview_text = b.inner_text("#atlasImportBox")
        assert "Module 3 local history" in preview_text
        assert "confirmed @5 attempts can credit local skills" in preview_text
        assert "@1/@2/@3 experimental never credited" in preview_text
        b.click('[data-action="atlas-import-confirm"]')
        wait_until(b, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(b, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        restored = wait_js_db(
            b,
            lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == M2_CODE
            and len(js_section(s).get("attempts", [])) == 3
            and js_dom_of(s).get("drafts", {}).get("atlas.js-dom-selecting", {}).get("code") == M3_MARKER,
        )
        assert js_section(restored) == final_js
        raw_restored_m2 = module2_text(js_section(restored))
        raw_restored_any = json.dumps(js_section(restored), ensure_ascii=False)
        assert M3_HEAD not in raw_restored_m2 and PILOT_HEAD not in raw_restored_any
        assert "atlas-js-module2" not in module3_text(js_section(restored))
    finally:
        ctx.close()
    assert not jspage.errors
    assert not b.errors


def test_dom_review01_dom003_summary_rejects_empty_truncated_plans_and_fixture_variants(jspage):
    """DOM-003 and DOM-002 host invariants exercised in the real browser module:
    empty/truncated plans never pass, canonical complete plans pass, Updating
    fixtures vary product name/stock while the explicit price stays 40 €, and
    hardcoded default name/stock cannot satisfy all fixtures."""
    open_js_workspace(jspage)
    result = jspage.evaluate("""async () => {
      const m = await import('/atlas/js-dom-curriculum.mjs');
      const items = {};
      for (const item of m.ATLAS_JS_DOM_WORK_ITEMS) items[item.id] = item;
      const updating = items['atlas.js-dom-updating'];
      const plan = m.getAtlasJsDomPlan(updating.id);
      const empty = m.summarizeAtlasJsDomEvaluation(updating, [], {
        expectedScenarios: [], seed: plan.seed, fixedScenarioCount: 0, generatedScenarioCount: 0,
      });
      const truncated = m.summarizeAtlasJsDomEvaluation(updating, [], {
        expectedScenarios: plan.scenarios.slice(0, 1), seed: plan.seed, fixedScenarioCount: 1, generatedScenarioCount: 0,
      });
      const fixtureNames = [...new Set(plan.scenarios.map((s) => s.fixtureData.productName))];
      const fixtureStocks = [...new Set(plan.scenarios.map((s) => s.fixtureData.stockStatus))];
      const prices = [...new Set(plan.scenarios.map((s) => s.expectedTexts['product-price']))];
      const hardcodedMatches = plan.scenarios.filter((s) =>
        s.expectedTexts['cart-title'] === 'Cart for Ash lounge chair'
        && s.expectedTexts['stock-status'] === 'Stock status: In stock').length;
      const docs = new Set(plan.scenarios.map((s) => JSON.stringify(s.document))).size;
      const classesPlan = m.getAtlasJsDomPlan('atlas.js-dom-classes');
      const classesGenerated = classesPlan.scenarios.filter((s) => s.generated);
      return {
        version: updating.version,
        evaluationRef: updating.evaluationRef,
        planVersion: plan.moduleVersion,
        policy: plan.policy,
        total: plan.scenarios.length,
        empty: { status: empty.status, outcome: empty.outcome, integrity: empty.integrity.ok, passed: empty.passedCount },
        truncated: { status: truncated.status, outcome: truncated.outcome, integrity: truncated.integrity.ok, passed: truncated.passedCount },
        fixtureNames, fixtureStocks, prices, hardcodedMatches, docs,
        referentialKeys: Object.keys(m.ATLAS_JS_DOM_REFERENTIALS).length,
        selectingDocs: new Set(m.getAtlasJsDomPlan('atlas.js-dom-selecting').scenarios.map((s) => JSON.stringify(s.document))).size,
        classesDistinctFixtures: new Set(classesGenerated.map((s) => s.fixtureLabel)).size,
        classesPreserveExtra: classesGenerated.every((s) =>
          s.expectedClasses.product.length === s.fixtureData.productClasses.length + 1
          && s.expectedClasses['stock-status'].length === s.fixtureData.stockClasses.length
          && s.expectedClasses['cart-note'].length === s.fixtureData.cartNoteClasses.length - 1),
      };
    }""")
    assert result["version"] == 5 and result["evaluationRef"] == "atlas:atlas.js-dom-updating@5"
    assert result["planVersion"] == "atlas-js-module3@5" and result["policy"] == "atlas-js-module3-durable@5"
    assert result["referentialKeys"] == 35
    assert result["total"] == 6
    assert result["empty"] == {"status": "not-evaluated", "outcome": "not-evaluated", "integrity": False, "passed": 0}
    assert result["truncated"] == {"status": "not-evaluated", "outcome": "not-evaluated", "integrity": False, "passed": 0}
    assert len(result["fixtureNames"]) >= 4 and len(result["fixtureStocks"]) >= 4
    assert result["prices"] == ["Unit price: 40 \u20ac"]
    assert result["hardcodedMatches"] < result["total"]
    assert result["docs"] == result["total"]
    assert result["selectingDocs"] == 6
    assert result["classesDistinctFixtures"] == 3
    assert result["classesPreserveExtra"] is True


def test_dom_review01_lotd_manual_host_remove_and_reset_controls_stay_free_execution(jspage):
    """LOT D + DOM PERSISTENCE 01: in the Module 3 mini-project, the host exposes
    manual Remove and Reset click targets through the existing Runner click
    event command. No learner script enters the preview, no extra browser API is
    needed, no evaluation result is produced and manual clicks never create a
    saved attempt or durable credit. The project draft itself is autosaved as
    experimental Module 3 history only."""
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_before = get_atlas_db_state(jspage)
    storage_before = storage_snapshot(jspage)
    act(jspage, "atlas-js-open")
    jspage.wait_for_selector("#atlasJsCode")
    wait_until(jspage, "!document.getElementById('atlasJsRun')?.disabled")

    # The free-click controls are not rendered for regular DOM activities.
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    assert jspage.locator("#atlasJsClickRemove").count() == 0
    assert jspage.locator("#atlasJsClickReset").count() == 0
    assert jspage.locator("#atlasJsDomFreeClickControls").count() == 0

    content = dom_content(jspage)
    project = content["items"]["atlas.js-dom-interactive-cart"]
    select_dom_activity(jspage, "atlas.js-dom-interactive-cart")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(project['starterCode'])}")
    assert jspage.locator("#atlasJsClickRemove").count() == 1
    assert jspage.locator("#atlasJsClickReset").count() == 1
    assert jspage.locator("#atlasJsDomSolutionNotice").count() == 0
    assert "never an evaluation result" in jspage.inner_text("#atlasJsDomFreeClickNotice")
    # Before a successful free Run the host controls are disabled, and the
    # project starter does not register listeners anyway.
    assert jspage.locator("#atlasJsClickRemove").is_disabled()
    assert jspage.locator("#atlasJsClickReset").is_disabled()

    def host_click(selector, timeout=15000):
        wait_until(jspage, f"!document.querySelector({json.dumps(selector)})?.disabled")
        jspage.click(selector)
        wait_until(
            jspage,
            "(() => { const running = document.getElementById('atlasJsRunning'); const run = document.getElementById('atlasJsRun'); return !running && run && !run.disabled; })()",
            timeout=timeout,
        )

    # Free Run the official project solution, then drive Add/Remove/Reset
    # manually through the trusted host controls.
    jspage.fill("#atlasJsCode", project["solutionCode"])
    jspage.click("#atlasJsRun")
    wait_run_done(jspage)
    wait_until(jspage, "!document.getElementById('atlasJsClickRemove')?.disabled && !document.getElementById('atlasJsClickReset')?.disabled")
    # The draft/preference are saved as experimental Module 3 history; capture
    # the confirmed state before manual free-Run clicks and verify those clicks
    # never write an evaluation attempt or any other storage fact.
    pre_manual = wait_js_db(
        jspage,
        lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-interactive-cart", {}).get("code") == project["solutionCode"]
        and js_dom_of(s).get("attempts", []) == []
        and js_section(s).get("preferences", {}).get("lastScope") == "module3",
    )
    pre_manual_storage = storage_snapshot(jspage)
    pre_manual_m2 = js_module2_core(pre_manual)
    assert not jspage.locator("#atlasJsClickRemove").is_disabled()
    assert not jspage.locator("#atlasJsClickReset").is_disabled()
    assert not jspage.locator("#atlasJsClickButton").is_disabled()

    # Two Adds via the existing Add trigger.
    host_click("#atlasJsClickButton")
    host_click("#atlasJsClickButton")
    _, after_two_adds = dom_preview_state(jspage)
    assert after_two_adds["quantity"] == "Quantity: 2"
    assert after_two_adds["total"] == "Total: 80 \u20ac"
    assert after_two_adds["status"] == "2 items in cart."
    assert after_two_adds["note"] == "Quantity discount available."
    assert after_two_adds["cartClass"].split() == ["cart", "filled", "discount"]
    assert after_two_adds["statusClass"].split() == ["status", "highlight"]
    assert after_two_adds["noteClass"].split() == ["note", "discount"]

    # Manual Remove decrements once and updates texts/classes.
    host_click("#atlasJsClickRemove")
    _, after_remove = dom_preview_state(jspage)
    assert after_remove["quantity"] == "Quantity: 1"
    assert after_remove["total"] == "Total: 40 \u20ac"
    assert after_remove["status"] == "1 item in cart."
    assert after_remove["note"] == "Add one more item for a discount."
    assert after_remove["cartClass"].split() == ["cart", "filled"]
    assert after_remove["statusClass"].split() == ["status", "highlight"]
    assert after_remove["noteClass"] == "note"

    # Manual Reset clears to the empty state, and Remove on empty stays at 0.
    host_click("#atlasJsClickReset")
    _, after_reset = dom_preview_state(jspage)
    assert after_reset["quantity"] == "Quantity: 0"
    assert after_reset["total"] == "Total: 0 \u20ac"
    assert after_reset["status"] == "Cart is empty."
    assert after_reset["note"] == "Add an item to start."
    assert after_reset["cartClass"].split() == ["cart", "empty"]
    assert after_reset["statusClass"].split() == ["status", "muted"]
    assert after_reset["noteClass"].split() == ["note", "muted"]
    host_click("#atlasJsClickRemove")
    _, after_remove_empty = dom_preview_state(jspage)
    assert after_remove_empty["quantity"] == "Quantity: 0" and after_remove_empty["total"] == "Total: 0 \u20ac"

    # The preview stays sandboxed and script-free; clicking the preview itself
    # never triggers learner code or changes the displayed snapshot.
    frame, preview = dom_preview_state(jspage)
    assert preview["scriptCount"] == 0 and preview["imgCount"] == 0 and preview["iframeCount"] == 0
    assert "script-src 'none'" in preview["csp"] and "default-src 'none'" in preview["csp"]
    assert jspage.locator("#atlasJsPreview").get_attribute("sandbox") == ""
    frame.locator("#remove-item").click()
    frame.locator("#add-item").click()
    time.sleep(0.25)
    _, after_preview_click = dom_preview_state(jspage)
    assert after_preview_click["quantity"] == "Quantity: 0"
    assert after_preview_click["total"] == "Total: 0 \u20ac"

    # Manual clicks are free execution only: no Module 3 evaluation result,
    # no new attempt, no durable credit, no storage change and no passport skill.
    free = dom_snapshot(jspage)
    assert free["status"] is None and free["rows"] == [] and free["empty"] is True
    assert free["durableCredit"] is None and free["persisted"] is None
    assert "click on #remove-item" in free["runSummary"] or "click on #reset-cart" in free["runSummary"]
    after_manual = get_atlas_db_state(jspage)
    assert after_manual == pre_manual, "LOT D Module 3 manual clicks must not write ATLAS storage"
    assert js_dom_of(after_manual)["attempts"] == []
    assert js_module2_core(after_manual) == pre_manual_m2
    assert storage_snapshot(jspage) == pre_manual_storage, "LOT D Module 3 manual clicks must not write web storage"
    post_credit = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      const m = await import('/atlas/content.mjs');
      const dom = await import('/atlas/js-dom-curriculum.mjs');
      return {
        noSkill: !Object.keys(dom.ATLAS_JS_DOM_SKILLS).some((skill) => Object.hasOwn(m.ATLAS_SKILLS, skill)),
        credited: c.creditedSkills(d),
        evidence: c.atlasEvidence(d),
      };
    }""", js_doc_of(after_manual))
    assert post_credit["noSkill"] is False, "current DOM skills are registered in the durable passport registry"
    assert post_credit["credited"] == {}
    assert post_credit["evidence"]["totals"]["skillsCredited"] == 0
    assert post_credit["evidence"]["totals"]["experimental"] == 0

    # Reset execution session disables the controls again; changing back to a
    # non-project Module 3 activity removes them.
    jspage.click("#atlasJsReset")
    wait_until(jspage, "!!document.getElementById('atlasJsClickRemove')?.disabled")
    assert jspage.locator("#atlasJsClickReset").is_disabled()
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    assert jspage.locator("#atlasJsClickRemove").count() == 0
    assert jspage.locator("#atlasJsClickReset").count() == 0
    assert not jspage.errors


def test_dom_persistence_01_native_and_global_backup_restore_revisions_conflicts_and_refusal(jspage, js_browser, js_origins, tmp_path):
    """ATLAS JS DOM PERSISTENCE 01: Module 3 drafts, revisions, evaluated
    attempts, individual results and assistance survive native and global v2
    backup restore in blank profiles; double/conflicting imports keep current
    data; incoherent backups are refused before write; passport remains
    uncredited and Module 2/3 drafts restore their own contexts."""
    open_js_workspace(jspage)
    dom_items = dom_content(jspage)["items"]
    updating = dom_items["atlas.js-dom-updating"]
    content = curriculum_content(jspage)
    variables = content["items"]["atlas.js-variables-types"]

    # Module 3: passing evaluated attempt with saved hints, solution and draft.
    select_dom_activity(jspage, "atlas.js-dom-updating")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating['starterCode'])}")
    jspage.fill("#atlasJsCode", updating["solutionCode"])
    jspage.click("#atlasJsShowDomHint")
    wait_until(jspage, "!!document.getElementById('atlasJsDomHint1')")
    jspage.click("#atlasJsDomToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsDomSolutionContent')?.hidden === false")
    wait_js_db(
        jspage,
        lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 2
        and js_dom_of(s).get("drafts", {}).get("atlas.js-dom-updating", {}).get("code") == updating["solutionCode"],
    )
    run = run_dom_tests(jspage, code=updating["solutionCode"], activity=None)
    assert run["status"] == "passed" and run["outcome"] == "with-help"
    assert run["durableCredit"] == "true" and run["persisted"] == "true"
    assert run["hintsUsed"] == "1" and run["overallSolutionConsultations"] == "1"
    saved = wait_js_db(
        jspage,
        lambda s: len(js_dom_of(s).get("attempts", [])) == 1
        and len(js_dom_of(s).get("assistanceEvents", [])) == 2
        and any(r["kind"] == "check" and r["code"] == updating["solutionCode"] for r in js_dom_of(s).get("revisions", {}).get("atlas.js-dom-updating", [])),
    )
    check_rev = next(r for r in js_dom_of(saved)["revisions"]["atlas.js-dom-updating"] if r["kind"] == "check" and r["code"] == updating["solutionCode"])

    # Module 3 UI revision restore saves a restore revision and preserves help.
    newer_draft = "// newer Module 3 draft overwritten by restore\n" + updating["solutionCode"]
    jspage.fill("#atlasJsCode", newer_draft)
    wait_js_db(jspage, lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-updating", {}).get("code") == newer_draft)
    jspage.locator(f'[data-action="atlas-js-dom-restore-revision:{check_rev["id"]}"]').first.click()
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating['solutionCode'])}")
    restored = wait_js_db(
        jspage,
        lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-updating", {}).get("code") == updating["solutionCode"]
        and any(r["kind"] == "restore" and r["code"] == updating["solutionCode"] for r in js_dom_of(s).get("revisions", {}).get("atlas.js-dom-updating", [])),
    )
    restored_snap = dom_snapshot(jspage)
    assert "Saved Module 3 revision check" in restored_snap["runSummary"] or "Saved Module 3 revision check" in restored_snap["domSavedState"] or "Saved Module 3 revision check" in jspage.inner_text("#atlasJsNotice")
    assert restored_snap["domAttempts"] and restored_snap["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
    assert restored_snap["domAssistanceSummary"]["hints"] == "1" and restored_snap["domAssistanceSummary"]["solutions"] == "1"

    # Module 2: separate draft (no evaluated attempt) in the same profile.
    select_activity(jspage, "atlas.js-variables-types")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(variables['starterCode'])}")
    m2_code = "// M2 draft saved before backup\n" + variables["starterCode"]
    jspage.fill("#atlasJsCode", m2_code)
    wait_js_db(
        jspage,
        lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == m2_code
        and js_section(s).get("preferences", {}).get("lastScope") == "module2",
    )
    source_state = atlas_db_state(jspage)
    source_js = js_section(source_state)
    assert len(js_dom_of(source_state)["attempts"]) == 1
    assert js_dom_of(source_state)["drafts"]["atlas.js-dom-updating"]["code"] == updating["solutionCode"]
    assert js_section(source_state)["drafts"]["atlas.js-variables-types"]["code"] == m2_code

    # Export native ATLAS backup v2 and global backup v2 from the same profile.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    with jspage.expect_download() as dl:
        act(jspage, "atlas-export")
    native_path = tmp_path / "dom-persistence-native-v2.json"
    dl.value.save_as(str(native_path))
    wait_until(jspage, "document.getElementById('atlasBackupStatus')?.innerText.includes('ATLAS backup complete')")
    native = json.loads(native_path.read_text(encoding="utf-8"))
    assert native["format"] == "skilltrail.atlas.backup" and native["version"] == 2
    assert native["data"]["javascript"] == source_js
    assert native["data"]["javascript"]["module3"]["attempts"][0]["evaluationRef"] == "atlas:atlas.js-dom-updating@5"
    assert native["data"]["javascript"]["module3"]["attempts"][0]["results"] and len(native["data"]["javascript"]["module3"]["attempts"][0]["results"]) == 6
    assert any(r["kind"] == "restore" for r in native["data"]["javascript"]["module3"]["revisions"]["atlas.js-dom-updating"])

    act(jspage, "backup")
    jspage.wait_for_selector("#exportPanel")
    with jspage.expect_download() as dl2:
        act(jspage, "global-export")
    global_path = tmp_path / "dom-persistence-global-v2.json"
    dl2.value.save_as(str(global_path))
    wait_until(jspage, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')")
    env = json.loads(global_path.read_text(encoding="utf-8"))
    assert env["format"] == "skilltrail.academy.global-backup" and env["version"] == 2
    assert env["sections"]["atlas"]["version"] == 2
    assert env["sections"]["atlas"]["data"]["javascript"] == source_js
    inv = {entry["section"]: entry for entry in env["inventory"]}
    m3 = source_js["module3"]
    assert inv["atlas"]["counts"]["javascript"]["module3"] == {
        "drafts": len(m3["drafts"]),
        "revisions": sum(len(v) for v in m3["revisions"].values()),
        "attempts": len(m3["attempts"]),
        "assistanceEvents": len(m3["assistanceEvents"]),
    }
    assert inv["atlas"]["counts"]["javascript"]["module3"]["attempts"] == 1
    assert inv["atlas"]["counts"]["javascript"]["drafts"] == 1

    # Blank profile A: restore native ATLAS backup v2.
    ctx_a = js_browser.new_context(accept_downloads=True)
    a = _make_page(ctx_a, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_atlas(a)
        wait_until(a, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        a.set_input_files("#atlasImport", str(native_path))
        a.wait_for_selector("#atlasImportBox")
        preview_text = a.inner_text("#atlasImportBox")
        assert "Module 3 local history" in preview_text
        assert "confirmed @5 attempts can credit local skills" in preview_text
        a.click('[data-action="atlas-import-confirm"]')
        wait_until(a, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(a, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        restored_a = wait_js_db(
            a,
            lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == m2_code
            and len(js_dom_of(s).get("attempts", [])) == 1,
        )
        assert js_section(restored_a) == source_js
        open_js_workspace(a)
        # Last scope was Module 2: the Module 2 draft and context are restored.
        wait_until(a, f"document.getElementById('atlasJsCode')?.value === {json.dumps(m2_code)}")
        assert a.input_value("#atlasJsActivity") == "atlas.js-variables-types"
        # Switching to Module 3 restores its saved draft, assistance and history.
        select_dom_activity(a, "atlas.js-dom-updating")
        wait_until(a, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating['solutionCode'])}")
        snap_a = dom_snapshot(a)
        assert snap_a["rows"] == [] and snap_a["status"] is None
        assert "Saved Module 3 code draft restored" in snap_a["notice"]
        assert snap_a["hintCount"] == "1" and snap_a["solutionWrapper"]["consulted"] == "true"
        assert snap_a["solutionWrapper"]["consultations"] == "1"
        assert len(snap_a["domAttempts"]) == 1 and snap_a["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
        assert snap_a["domAttempts"][0]["ref"] == "atlas:atlas.js-dom-updating@5"
        assert "autosaved on this device" in snap_a["domSavedState"]
        assert "restore" in snap_a["domRevisionKinds"]
        credit_a = a.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", js_doc_of(restored_a))
        assert credit_a["credited"] == {
            "web.js-dom-text.apply": {"independent": False, "withHelp": True, "attempts": 1},
        }
        assert credit_a["evidence"]["totals"]["skillsCredited"] == 1
        assert credit_a["evidence"]["totals"]["experimental"] == 0
        assert credit_a["evidence"]["experimental"] == []
        assert credit_a["evidence"]["attempts"][0]["module"] == "module3"
        assert credit_a["evidence"]["attempts"][0]["durable"] is True

        # A local divergent Module 3 draft is kept when re-importing the older
        # backup, and the conflict is reported without corrupting history.
        local_code = "// local Module 3 draft kept after conflict\n" + updating["solutionCode"]
        a.fill("#atlasJsCode", local_code)
        wait_js_db(a, lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-updating", {}).get("code") == local_code)
        a.locator('[data-action="atlas-home"]').first.click()
        wait_until(a, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        wait_until(a, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        before_conflict = atlas_db_state(a)
        a.set_input_files("#atlasImport", str(native_path))
        a.wait_for_selector("#atlasImportBox")
        conflict_text = a.inner_text("#atlasImportBox")
        assert "conflict" in conflict_text and "Module 3 local history" in conflict_text
        a.click('[data-action="atlas-import-confirm"]')
        wait_until(a, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        wait_until(a, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        assert "kept your current version" in a.inner_text("#atlasBackupStatus")
        after_conflict = atlas_db_state(a)
        assert js_dom_of(after_conflict)["drafts"]["atlas.js-dom-updating"]["code"] == local_code
        assert len(js_dom_of(after_conflict)["attempts"]) == 1
        assert js_dom_of(after_conflict)["attempts"] == js_dom_of(before_conflict)["attempts"]
        assert js_section(after_conflict)["drafts"]["atlas.js-variables-types"]["code"] == m2_code

        # An incoherent backup (mutated Module 3 scenario id/result) is refused
        # before any write; current local data is untouched.
        corrupt = json.loads(json.dumps(native))
        corrupt["data"]["javascript"]["module3"]["attempts"][0]["results"][0]["scenarioId"] = "invented-scenario"
        corrupt_path = tmp_path / "dom-persistence-corrupt.json"
        corrupt_path.write_text(json.dumps(corrupt, ensure_ascii=False), encoding="utf-8")
        before_corrupt = atlas_db_state(a)
        a.set_input_files("#atlasImport", str(corrupt_path))
        wait_until(a, "document.getElementById('atlasImportError')?.innerText.includes('scenarioId')")
        assert "Nothing imported" in a.inner_text("#atlasImportError")
        assert a.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(a) == before_corrupt

        # DOM-PERSIST-001: a passed attempt with a contradictory observation is
        # refused before any write, and current local data stays untouched.
        contradictory = json.loads(json.dumps(native))
        contradictory["data"]["javascript"]["module3"]["attempts"][0]["results"][0]["observedDisplay"] = "#shop-title=\"Contradictory observation\""
        contradictory_path = tmp_path / "dom-persistence-contradictory-observation.json"
        contradictory_path.write_text(json.dumps(contradictory, ensure_ascii=False), encoding="utf-8")
        before_contradictory = atlas_db_state(a)
        a.set_input_files("#atlasImport", str(contradictory_path))
        wait_until(a, "document.getElementById('atlasImportError')?.innerText.includes('observedDisplay')")
        assert "Nothing imported" in a.inner_text("#atlasImportError")
        assert a.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(a) == before_contradictory

        # DOM-PERSIST-002: a v1 section carrying module3 or invalid historical
        # preferences is refused before any write.
        unexpected_v1 = json.loads(json.dumps(native))
        unexpected_v1["data"]["javascript"]["version"] = 1
        unexpected_v1_path = tmp_path / "dom-persistence-v1-module3.json"
        unexpected_v1_path.write_text(json.dumps(unexpected_v1, ensure_ascii=False), encoding="utf-8")
        a.set_input_files("#atlasImport", str(unexpected_v1_path))
        wait_until(a, "document.getElementById('atlasImportError')?.innerText.includes('unexpected fields')")
        assert "Nothing imported" in a.inner_text("#atlasImportError")
        assert a.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(a) == before_contradictory

        invalid_v1_prefs = json.loads(json.dumps(native))
        invalid_js = invalid_v1_prefs["data"]["javascript"]
        invalid_js["version"] = 1
        invalid_js.pop("module3", None)
        invalid_js["preferences"] = {"lastActivityId": 42, "unexpected": True}
        invalid_v1_path = tmp_path / "dom-persistence-v1-preferences.json"
        invalid_v1_path.write_text(json.dumps(invalid_v1_prefs, ensure_ascii=False), encoding="utf-8")
        a.set_input_files("#atlasImport", str(invalid_v1_path))
        wait_until(a, "document.getElementById('atlasImportError')?.innerText.includes('preferences')")
        assert "Nothing imported" in a.inner_text("#atlasImportError")
        assert a.locator('[data-action="atlas-import-confirm"]').count() == 0
        assert atlas_db_state(a) == before_contradictory
        assert not a.errors
    finally:
        ctx_a.close()

    # Blank profile B: restore the complete global v2 backup.
    ctx_b = js_browser.new_context(accept_downloads=True)
    b = _make_page(ctx_b, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        act(b, "backup")
        b.wait_for_selector("#importPanel")
        b.set_input_files("#globalImportFile", str(global_path))
        wait_until(b, "document.getElementById('globalImportPreview')?.innerText.includes('global backup v2')")
        preview_b = b.inner_text("#globalImportPreview")
        assert "ATLAS" in preview_b and "JavaScript" in preview_b
        act(b, "global-import-confirm")
        wait_until(b, "document.getElementById('globalOutcome')?.innerText.includes('Global import complete.')")
        saved_b = wait_js_db(
            b,
            lambda s: js_section(s).get("drafts", {}).get("atlas.js-variables-types", {}).get("code") == m2_code
            and len(js_dom_of(s).get("attempts", [])) == 1,
        )
        assert js_section(saved_b) == source_js
        b.reload()
        b.wait_for_selector("#nav button")
        open_js_workspace(b)
        wait_until(b, f"document.getElementById('atlasJsCode')?.value === {json.dumps(m2_code)}")
        select_dom_activity(b, "atlas.js-dom-updating")
        wait_until(b, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating['solutionCode'])}")
        snap_b = dom_snapshot(b)
        assert snap_b["hintCount"] == "1" and snap_b["solutionWrapper"]["consultations"] == "1"
        assert len(snap_b["domAttempts"]) == 1
        assert snap_b["domAttempts"][0]["ref"] == "atlas:atlas.js-dom-updating@5"
        assert snap_b["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
        # The restored Module 3 @5 attempt is confirmed durable evidence in the
        # passport with guidance; the experimental history section stays empty.
        b.locator('[data-action="atlas-home"]').first.click()
        wait_until(b, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        act(b, "skill")
        b.wait_for_selector("#atlasPassport")
        wait_until(b, "document.querySelector('[data-atlas-skill=\"web.js-dom-text.apply\"]')?.dataset.atlasEvidence === 'with-help'")
        experimental_text = b.inner_text("#atlasPassportExperimentalHistory")
        assert "no saved attempts" in experimental_text
        assert "Module 3 @1/@2/@3" in experimental_text
        rows = b.locator("#atlasPassportHistory li")
        assert rows.count() == 1
        row = rows.first
        assert "atlas:atlas.js-dom-updating@5" in row.inner_text()
        assert "web.js-dom-text.apply" in row.inner_text()
        assert row.get_attribute("data-atlas-durable-credit") == "true"
        assert row.get_attribute("data-atlas-experimental-credit") is None
        text_row = b.locator('[data-atlas-skill="web.js-dom-text.apply"]')
        assert text_row.get_attribute("data-atlas-evidence") == "with-help"
        assert [c.strip() for c in text_row.locator("td").all_inner_texts()][1:5] == ["Solved with guidance", "0", "1", "0"]
        passport_credit = b.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", js_doc_of(saved_b))
        assert passport_credit["credited"] == {
            "web.js-dom-text.apply": {"independent": False, "withHelp": True, "attempts": 1},
        }
        assert passport_credit["evidence"]["totals"]["skillsCredited"] == 1
        assert passport_credit["evidence"]["totals"]["experimental"] == 0
        assert not b.errors
    finally:
        ctx_b.close()
    assert not jspage.errors


def test_atlas_js_dom_skill_passport_01_partial_project_failed_gate_assistance_and_reload(jspage):
    """ATLAS JS DOM SKILL PASSPORT 01: a confirmed @5 mini-project credits
    only its fully demonstrated mapped skills; a failed sync-subset gate and
    not-evaluated attempt credit no skill; later @5 help never rewrites an
    earlier autonomous proof, survives Reset/activity change/reload and makes
    subsequent attempts with-help; the 24-skill passport reflects all of it."""
    open_js_workspace(jspage)
    dom_items = dom_content(jspage)["items"]
    project_id = "atlas.js-dom-interactive-cart"
    project = dom_items[project_id]
    partial_code = project["solutionCode"].replace(
        "resetButton.addEventListener('click', function () {\n  quantity = 0;\n  renderCart();\n});",
        "resetButton.addEventListener('click', function () {\n  renderCart();\n});",
    )
    assert partial_code != project["solutionCode"]
    partial = run_dom_tests(jspage, code=partial_code, activity=project_id)
    assert partial["status"] == "failed" and partial["outcome"] == "partial", (partial["overall"], partial["evaluationExplanation"])
    assert partial["durableCredit"] == "true" and partial["persisted"] == "true"
    partial_checks = {row["id"]: row["status"] for row in partial["checks"]}
    assert partial_checks["sync-subset"] == "passed" and partial_checks["observations-valid"] == "passed"
    assert partial_checks["cart-reset"] == "failed"
    partial_skills = {row["id"]: row["status"] for row in partial["skills"]}
    assert partial_skills == {
        "web.js-dom-select.apply": "demonstrated",
        "web.js-dom-text.apply": "demonstrated",
        "web.js-dom-classes.apply": "demonstrated",
        "web.js-dom-events.apply": "not-demonstrated",
        "web.js-dom-state.apply": "not-demonstrated",
    }, partial_skills
    assert partial["domAttempts"] and partial["domAttempts"][0]["credit"] == "durable-local-when-confirmed"
    saved1 = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 1)
    project_attempt = js_dom_of(saved1)["attempts"][0]
    assert project_attempt["activityId"] == project_id and project_attempt["version"] == 5
    assert project_attempt["outcome"] == "partial" and project_attempt["status"] == "failed"
    credit1 = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", js_doc_of(saved1))
    assert credit1["credited"] == {
        "web.js-dom-select.apply": {"independent": True, "withHelp": False, "attempts": 1},
        "web.js-dom-text.apply": {"independent": True, "withHelp": False, "attempts": 1},
        "web.js-dom-classes.apply": {"independent": True, "withHelp": False, "attempts": 1},
    }
    for skill in ("web.js-dom-events.apply", "web.js-dom-state.apply"):
        assert credit1["evidence"]["skills"][skill]["status"] == "not-yet", skill

    # Failed sync-subset gate: persisted confirmed @5 not-evaluated attempt,
    # visible honestly, credits zero skills and never adds to existing credits.
    select_dom_activity(jspage, "atlas.js-dom-debugging")
    failed_gate = run_dom_tests(jspage, code="document.querySelectorAll('button');\n")
    assert failed_gate["status"] == "not-evaluated" and failed_gate["outcome"] == "not-evaluated", failed_gate["overall"]
    assert failed_gate["durableCredit"] == "true" and failed_gate["persisted"] == "true"
    assert failed_gate["checks"][0]["id"] == "sync-subset" and failed_gate["checks"][0]["status"] == "failed"
    assert all(skill["status"] == "not-evaluated" for skill in failed_gate["skills"])
    assert "Saved on this device as confirmed Module 3 @5 practice evidence" in failed_gate["saveNotice"]
    saved2 = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 2)
    gate_attempt = js_dom_of(saved2)["attempts"][1]
    assert gate_attempt["activityId"] == "atlas.js-dom-debugging" and gate_attempt["status"] == "not-evaluated"
    assert gate_attempt["gates"]["sync-subset"] == "failed"
    credit2 = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", js_doc_of(saved2))
    assert credit2["credited"] == credit1["credited"], "failed gate never changes durable skill credits"
    assert credit2["evidence"]["skills"]["web.js-dom-debugging.apply"]["status"] == "not-yet"
    assert credit2["evidence"]["skills"]["web.js-dom-debugging.apply"]["independent"] == 0
    assert credit2["evidence"]["skills"]["web.js-dom-debugging.apply"]["withHelp"] == 0
    assert credit2["evidence"]["totals"]["skillsCredited"] == 3
    assert credit2["evidence"]["totals"]["experimental"] == 0
    gate_row = next(row for row in credit2["evidence"]["attempts"] if row["activityId"] == "atlas.js-dom-debugging")
    assert gate_row["durable"] is True and gate_row["outcomeLabel"] == "Not evaluated"
    assert gate_row["creditedSkills"] == []

    # Independent @5 Updating proof recorded before any help.
    select_dom_activity(jspage, "atlas.js-dom-updating")
    updating_solution = dom_items["atlas.js-dom-updating"]["solutionCode"]
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(dom_items['atlas.js-dom-updating']['starterCode'])}")
    own = run_dom_tests(jspage, code=updating_solution, activity=None)
    assert own["status"] == "passed" and own["outcome"] == "independent", own["overall"]
    assert own["durableCredit"] == "true" and own["hintsUsed"] == "0"
    saved3 = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 3)
    own_attempt = js_dom_of(saved3)["attempts"][2]
    assert own_attempt["activityId"] == "atlas.js-dom-updating" and own_attempt["outcome"] == "independent"
    assert own_attempt["assistanceEventIds"] == []
    assert js_dom_of(saved3)["assistanceEvents"] == []
    own_snapshot = json.dumps(own_attempt, ensure_ascii=False, sort_keys=True)

    # Later solution consultation is saved as @5 assistance, never rewrites
    # the earlier autonomous proof, and survives Reset, activity change/reload.
    jspage.click("#atlasJsDomToggleSolution")
    wait_until(jspage, "document.getElementById('atlasJsDomSolutionContent')?.hidden === false")
    saved_help = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 1)
    help_event = js_dom_of(saved_help)["assistanceEvents"][0]
    assert help_event["kind"] == "solution-consulted" and help_event["itemId"] == "atlas.js-dom-updating"
    assert help_event["itemVersion"] == 5 and help_event["durable"] is True and help_event["persisted"] is True
    assert json.dumps(js_dom_of(saved_help)["attempts"][2], ensure_ascii=False, sort_keys=True) == own_snapshot, "later help never rewrites earlier autonomous attempt"
    jspage.click("#atlasJsReset")
    wait_until(jspage, "document.getElementById('atlasJsNotice')?.innerText.includes('Execution session reset')")
    select_dom_activity(jspage, "atlas.js-dom-selecting")
    select_dom_activity(jspage, "atlas.js-dom-updating")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating_solution)}")
    back = dom_snapshot(jspage)
    assert back["solutionWrapper"]["consulted"] == "true" and back["solutionWrapper"]["consultations"] == "1"
    assert back["domAssistanceSummary"]["solutions"] == "1"
    saved_still = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("assistanceEvents", [])) == 1 and len(js_dom_of(s).get("attempts", [])) == 3)
    assert json.dumps(js_dom_of(saved_still)["attempts"][2], ensure_ascii=False, sort_keys=True) == own_snapshot

    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    wait_until(jspage, f"document.getElementById('atlasJsActivity')?.value === 'atlas.js-dom-updating' || document.getElementById('atlasJsDomActivity')?.value === 'atlas.js-dom-updating'")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating_solution)}")
    wait_until(jspage, "document.getElementById('atlasJsDomSolution')?.dataset.solutionConsultations === '1'")
    after_reload = dom_snapshot(jspage)
    assert after_reload["solutionWrapper"]["consulted"] == "true" and after_reload["solutionWrapper"]["consultations"] == "1"
    assert after_reload["hintCount"] == "0" and after_reload["domAssistanceSummary"]["hints"] == "0"
    assert after_reload["status"] is None and after_reload["rows"] == []

    # A later @5 attempt uses the known solution consultation automatically
    # and is with-help; the earlier independent attempt stays independent.
    later = run_dom_tests(jspage, code=updating_solution, activity=None)
    assert later["status"] == "passed" and later["outcome"] == "with-help", later["overall"]
    assert later["overallSolutionConsulted"] == "true" and later["overallSolutionConsultations"] == "1"
    assert later["hintsUsed"] == "0" and "Solved with guidance" in later["overall"]
    saved4 = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 4)
    attempts = js_dom_of(saved4)["attempts"]
    assert json.dumps(attempts[2], ensure_ascii=False, sort_keys=True) == own_snapshot
    assert attempts[3]["activityId"] == "atlas.js-dom-updating" and attempts[3]["version"] == 5
    assert attempts[3]["outcome"] == "with-help" and attempts[3]["assistance"] == "with-help"
    assert attempts[3]["solutionConsulted"] is True and attempts[3]["solutionConsultations"] == 1 and attempts[3]["hintsUsed"] == 0
    assert attempts[3]["assistanceEventIds"] == [help_event["id"]]
    assert all(attempt["moduleVersion"] == "atlas-js-module3@5" and attempt["policy"] == "atlas-js-module3-durable@5" for attempt in attempts)

    credit4 = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", js_doc_of(saved4))
    assert credit4["credited"] == {
        "web.js-dom-select.apply": {"independent": True, "withHelp": False, "attempts": 1},
        "web.js-dom-text.apply": {"independent": True, "withHelp": True, "attempts": 3},
        "web.js-dom-classes.apply": {"independent": True, "withHelp": False, "attempts": 1},
    }, credit4["credited"]
    evidence4 = credit4["evidence"]
    assert evidence4["totals"]["skillsCredited"] == 3
    assert evidence4["totals"]["experimental"] == 0
    assert evidence4["skills"]["web.js-dom-text.apply"]["status"] == "independent"
    assert [evidence4["skills"]["web.js-dom-text.apply"][key] for key in ("independent", "withHelp", "notYet", "attempts")] == [2, 1, 0, 3]
    for skill in ("web.js-dom-events.apply", "web.js-dom-state.apply", "web.js-dom-debugging.apply"):
        assert evidence4["skills"][skill]["status"] == "not-yet", skill
        assert [evidence4["skills"][skill][key] for key in ("independent", "withHelp", "notYet", "attempts")] == [0, 0, 1, 1], skill

    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert jspage.locator("#atlasPassport [data-atlas-skill]").count() == 24
    expected_rows = {
        "web.js-dom-select.apply": ["Solved on your own", "1", "0", "0"],
        "web.js-dom-text.apply": ["Solved on your own", "2", "1", "0"],
        "web.js-dom-classes.apply": ["Solved on your own", "1", "0", "0"],
        "web.js-dom-events.apply": ["Not yet complete", "0", "0", "1"],
        "web.js-dom-state.apply": ["Not yet complete", "0", "0", "1"],
        "web.js-dom-debugging.apply": ["Not yet complete", "0", "0", "1"],
    }
    for skill, cells in expected_rows.items():
        row = jspage.locator(f'[data-atlas-skill="{skill}"]')
        assert [cell.strip() for cell in row.locator("td").all_inner_texts()][1:5] == cells, skill
    projects = jspage.locator("#atlasPassportProjectsTable tbody tr")
    assert projects.count() == 1
    project_text = projects.first.inner_text()
    assert "Harbor & Pine interactive cart" in project_text and "Not yet complete" in project_text
    for skill in ("web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply"):
        assert skill in project_text, skill
    assert "Not yet:" in project_text and "web.js-dom-events.apply" in project_text and "web.js-dom-state.apply" in project_text
    assert "web.js-dom-debugging.apply" not in project_text
    assert jspage.locator("#atlasPassportHistory li").count() == 4
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert "atlas-js-module3-durable@5" in jspage.inner_text("#atlasPassportJsPolicy")

    # Reload keeps the confirmed durable credits, partial project row and
    # with-help counts in the passport without needing to rerun anything.
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-dom-text.apply\"]')?.dataset.atlasEvidence === 'independent'")
    text_row = jspage.locator('[data-atlas-skill="web.js-dom-text.apply"]')
    assert [cell.strip() for cell in text_row.locator("td").all_inner_texts()][1:5] == ["Solved on your own", "2", "1", "0"]
    assert jspage.locator("#atlasPassportHistory li").count() == 4
    assert jspage.locator("#atlasPassportProjectsTable tbody tr").count() == 1
    assert jspage.errors == []


def test_atlas_js_dom_skill_passport_01_quota_failure_never_credits_optimistic_module3_attempt(jspage):
    """ATLAS JS DOM SKILL PASSPORT 01: a failed IndexedDB write for a Module 3
    @5 check never confirms the optimistic attempt, never credits a DOM skill
    in the passport, and the confirmed ATLAS document stays byte-identical."""
    open_js_workspace(jspage)
    dom_items = dom_content(jspage)["items"]
    updating = dom_items["atlas.js-dom-updating"]
    select_dom_activity(jspage, "atlas.js-dom-updating")
    wait_until(jspage, f"document.getElementById('atlasJsCode')?.value === {json.dumps(updating['starterCode'])}")
    jspage.fill("#atlasJsCode", updating["solutionCode"])
    before = wait_js_db(
        jspage,
        lambda s: js_dom_of(s).get("drafts", {}).get("atlas.js-dom-updating", {}).get("code") == updating["solutionCode"]
        and js_dom_of(s).get("attempts", []) == [],
    )
    assert js_module2_core(before) == js_module2_core(atlas_db_state(jspage))

    jspage.evaluate("""() => {
      const orig = IDBObjectStore.prototype.put;
      window.__origAtlasPut = orig;
      IDBObjectStore.prototype.put = function(value, key) {
        if (this.transaction.db.name === 'skilltrail-atlas' && key === 'state') throw new DOMException('Synthetic Module 3 quota', 'QuotaExceededError');
        return orig.call(this, value, key);
      };
    }""")
    snap = run_dom_tests(jspage, code=updating["solutionCode"], activity=None)
    assert snap["status"] == "passed" and snap["outcome"] == "independent", snap["overall"]
    wait_until(jspage, "document.getElementById('atlasJsDomSaveNotice')?.innerText.includes('Not saved')")
    notice = jspage.inner_text("#atlasJsDomSaveNotice")
    assert "live diagnostic only" in notice and "does not appear in saved Module 3 history" in notice and "credits no skill" in notice
    after_failure = atlas_db_state(jspage)
    assert after_failure == before, "failed Module 3 check persistence leaves state/meta byte-identical"
    assert js_dom_of(after_failure)["attempts"] == []
    assert jspage.locator("#atlasJsDomAttemptHistory li").count() == 0

    # The passport reads only the confirmed snapshot; no optimistic credit.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    skill_row = jspage.locator('[data-atlas-skill="web.js-dom-text.apply"]')
    assert skill_row.get_attribute("data-atlas-evidence") == "none"
    assert [cell.strip() for cell in skill_row.locator("td").all_inner_texts()][1:5] == ["Not practised yet", "0", "0", "0"]
    wait_until(jspage, "!!document.getElementById('atlasPassportStorageNotice')")
    assert "not credited here" in jspage.inner_text("#atlasPassportStorageNotice")
    assert jspage.locator("#atlasPassportNoProject").count() == 1
    assert jspage.locator("#atlasPassportNoHistory").count() == 1
    assert "no saved attempts" in jspage.inner_text("#atlasPassportExperimentalHistory")

    jspage.evaluate("() => { IDBObjectStore.prototype.put = window.__origAtlasPut; }")
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert jspage.locator('[data-atlas-skill="web.js-dom-text.apply"]').get_attribute("data-atlas-evidence") == "none"
    assert jspage.locator("#atlasPassportNoHistory").count() == 1
    confirmed = atlas_db_state(jspage)
    assert js_dom_of(confirmed)["attempts"] == []
    assert jspage.errors == []


def test_atlas_js_dom_skill_passport_01_authentic_v3_native_backup_stays_experimental_and_new_v4_credits(jspage, tmp_path):
    """ATLAS JS DOM SKILL PASSPORT 01: an authentic @3 native Module 3 backup
    restores as visible experimental practice history without retro-credit;
    a new @5 attempt in the same profile credits its demonstrated DOM skill,
    and both rows remain distinct in the passport across reload."""
    from conftest import act as _act
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "dom-v3-native-backup-v2.json"
    authentic = json.loads(fixture.read_text(encoding="utf-8"))
    open_atlas(jspage)
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    jspage.set_input_files("#atlasImport", str(fixture))
    jspage.wait_for_selector("#atlasImportBox")
    preview = jspage.inner_text("#atlasImportPreview")
    assert "ATLAS backup v2" in preview and "JavaScript:" in preview
    assert "Module 3 local history" in preview
    assert "confirmed @5 attempts can credit local skills" in preview
    jspage.click('[data-action="atlas-import-confirm"]')
    wait_until(jspage, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
    imported = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 1)
    historical = js_dom_of(imported)["attempts"][0]
    assert historical["version"] == 3 and historical["evaluationRef"] == "atlas:atlas.js-dom-updating@3"
    assert historical["moduleVersion"] == "atlas-js-module3@3" and historical["policy"] == "atlas-js-module3-experimental@3"
    assert historical == authentic["data"]["javascript"]["module3"]["attempts"][0]
    historical_snapshot = json.dumps(historical, ensure_ascii=False, sort_keys=True)
    imported_credit = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", js_doc_of(imported))
    assert imported_credit["credited"] == {}
    assert imported_credit["evidence"]["totals"]["skillsCredited"] == 0
    assert imported_credit["evidence"]["totals"]["experimental"] == 1
    assert imported_credit["evidence"]["experimental"][0]["evaluationRef"] == "atlas:atlas.js-dom-updating@3"
    assert imported_credit["evidence"]["experimental"][0]["durable"] is False

    open_js_workspace(jspage)
    wait_until(jspage, "document.getElementById('atlasJsDomActivity')?.value === 'atlas.js-dom-updating'")
    dom_items = dom_content(jspage)["items"]
    run = run_dom_tests(jspage, code=dom_items["atlas.js-dom-updating"]["solutionCode"], activity=None)
    assert run["status"] == "passed" and run["outcome"] == "independent", run["overall"]
    assert run["durableCredit"] == "true"
    assert any(attempt["ref"] == "atlas:atlas.js-dom-updating@5" and attempt["credit"] == "durable-local-when-confirmed" for attempt in run["domAttempts"])
    assert any(attempt["ref"] == "atlas:atlas.js-dom-updating@3" and attempt["credit"] == "experimental-not-credited" for attempt in run["domAttempts"])
    mixed = wait_js_db(jspage, lambda s: len(js_dom_of(s).get("attempts", [])) == 2)
    mixed_attempts = js_dom_of(mixed)["attempts"]
    assert json.dumps(next(a for a in mixed_attempts if a["version"] == 3), ensure_ascii=False, sort_keys=True) == historical_snapshot
    new_attempt = next(a for a in mixed_attempts if a["version"] == 5)
    assert new_attempt["evaluationRef"] == "atlas:atlas.js-dom-updating@5" and new_attempt["moduleVersion"] == "atlas-js-module3@5"
    assert new_attempt["policy"] == "atlas-js-module3-durable@5" and new_attempt["outcome"] == "independent"
    mixed_credit = jspage.evaluate("""async (d) => {
      const c = await import('/atlas/contract.mjs');
      return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
    }""", js_doc_of(mixed))
    assert mixed_credit["credited"] == {
        "web.js-dom-text.apply": {"independent": True, "withHelp": False, "attempts": 1},
    }
    assert mixed_credit["evidence"]["totals"]["skillsCredited"] == 1
    assert mixed_credit["evidence"]["totals"]["experimental"] == 1
    assert mixed_credit["evidence"]["experimental"][0]["evaluationRef"] == "atlas:atlas.js-dom-updating@3"
    assert mixed_credit["evidence"]["attempts"][0]["durable"] is False and mixed_credit["evidence"]["attempts"][0]["experimental"] is True
    assert mixed_credit["evidence"]["attempts"][1]["durable"] is True

    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    _act(jspage, "skill")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-dom-text.apply\"]')?.dataset.atlasEvidence === 'independent'")
    text_row = jspage.locator('[data-atlas-skill="web.js-dom-text.apply"]')
    assert [cell.strip() for cell in text_row.locator("td").all_inner_texts()][1:5] == ["Solved on your own", "1", "0", "0"]
    experimental = jspage.inner_text("#atlasPassportExperimentalHistory")
    assert "1 saved attempt" in experimental and "atlas:atlas.js-dom-updating@3" in experimental
    rows = jspage.locator("#atlasPassportHistory li")
    assert rows.count() == 2
    durable_row = jspage.locator('#atlasPassportHistory li[data-atlas-durable-credit="true"]')
    experimental_row = jspage.locator('#atlasPassportHistory li[data-atlas-experimental-credit="false"]')
    assert durable_row.count() == 1 and "atlas:atlas.js-dom-updating@5" in durable_row.inner_text()
    assert "Skills credited: web.js-dom-text.apply" in durable_row.inner_text()
    assert experimental_row.count() == 1 and "atlas:atlas.js-dom-updating@3" in experimental_row.inner_text()
    assert "Experimental referential (Module 3)" in experimental_row.inner_text()

    jspage.reload()
    jspage.wait_for_selector("#nav button")
    _act(jspage, "skill")
    wait_until(jspage, "document.querySelector('[data-atlas-skill=\"web.js-dom-text.apply\"]')?.dataset.atlasEvidence === 'independent'")
    assert jspage.locator("#atlasPassportHistory li").count() == 2
    assert "1 saved attempt" in jspage.inner_text("#atlasPassportExperimentalHistory")
    assert jspage.locator('#atlasPassportHistory li[data-atlas-durable-credit="true"]').count() == 1
    assert jspage.locator('#atlasPassportHistory li[data-atlas-experimental-credit="false"]').count() == 1
    assert jspage.errors == []


def test_dom_review01_jsdom_pass_001_real_runner_seed0_noop_and_authentic_v4_backup_reevaluation(jspage, js_browser, js_origins):
    """JSDOM-PASS-001: the real QuickJS -> Runner -> host corrector -> confirmed
    IndexedDB store -> passport path with seed 0 and `const unused = 1;` must
    not credit web.js-dom-select.apply in the current @5 project. An authentic
    @4 native backup keeps its stored facts intact but cannot project the old
    false credit; a new @5 evaluation is explicitly requested and then credits."""
    # 1) Real current @5 path with seed 0 and actual QuickJS Runner.
    runner_result = jspage.evaluate("""async ({ code }) => {
      const dom = await import('/atlas/js-dom-curriculum.mjs');
      const storage = await import('/atlas/js-storage.mjs');
      const contract = await import('/atlas/contract.mjs');
      const storeMod = await import('/atlas/storage.mjs');
      const clientMod = await import('/atlas/js-client.mjs');
      const item = dom.getAtlasJsDomItem('atlas.js-dom-interactive-cart');
      const plan = dom.getAtlasJsDomPlan(item.id, { seed: 0 });
      const client = clientMod.createAtlasJsClient();
      const info = await client.start();
      if (!info) throw Error('runner not ready');
      const results = [];
      for (const scenario of plan.scenarios) {
        const response = await client.evaluate({
          code, entry: null, args: [],
          clicks: [...scenario.clicks], observeIds: [...scenario.observeIds], document: scenario.document,
        });
        const graded = dom.evaluateAtlasJsDomScenario(item, scenario, response);
        results.push(graded);
        if (graded.status === 'not-evaluated') break;
      }
      client.reset();
      const summary = dom.summarizeAtlasJsDomEvaluation(item, results, {
        expectedScenarios: plan.scenarios, seed: plan.seed,
        fixedScenarioCount: plan.fixedScenarioCount, generatedScenarioCount: plan.generatedScenarioCount,
        hintsUsed: 0, solutionConsulted: false, solutionConsultations: 0,
      });
      const at = new Date().toISOString();
      const attempt = storage.createAtlasJsAttemptFromSummary(summary, {
        id: 'jsdom-pass-001-browser-v5-seed0', at,
        codeRevisionId: 'jsdom-pass-001-browser-v5-rev', assistanceEventIds: [],
      });
      const store = await storeMod.openAtlasStore({ writable: true });
      const saved = await store.saveJsCheck({ activityId: item.id, code, attempt, at });
      const snapshot = store.confirmedSnapshot();
      const evidence = contract.atlasEvidence(snapshot);
      const row = evidence.attempts.find((entry) => entry.id === 'jsdom-pass-001-browser-v5-seed0');
      const result = {
        servedSha: info.servedSha || null,
        edition: plan.moduleVersion, policy: plan.policy,
        summaryStatus: summary.status, summaryOutcome: summary.outcome,
        demonstratedSkills: [...summary.demonstratedSkills],
        savedOk: Boolean(saved?.ok),
        attemptVersion: attempt.version, attemptRef: attempt.evaluationRef,
        credited: contract.creditedSkills(snapshot),
        row: row ? {
          creditedSkills: row.creditedSkills,
          needsReevaluation: row.needsReevaluation || [],
          historicalIneligibleSkills: row.historicalIneligibleSkills || [],
        } : null,
        totals: evidence.totals,
      };
      store.close();
      return result;
    }""", {"code": "const unused = 1;\n"})
    assert runner_result["edition"] == "atlas-js-module3@5", runner_result
    assert runner_result["policy"] == "atlas-js-module3-durable@5", runner_result
    assert runner_result["summaryStatus"] == "failed" and runner_result["summaryOutcome"] == "partial", runner_result
    assert runner_result["demonstratedSkills"] == [], runner_result
    assert runner_result["savedOk"] is True, runner_result
    assert runner_result["attemptVersion"] == 5 and runner_result["attemptRef"] == "atlas:atlas.js-dom-interactive-cart@5", runner_result
    assert runner_result["credited"] == {}, runner_result
    assert runner_result["row"]["creditedSkills"] == [], runner_result
    assert runner_result["row"]["needsReevaluation"] == [], runner_result
    assert runner_result["totals"]["skillsCredited"] == 0, runner_result

    # Reload so the UI store opens the freshly confirmed IndexedDB snapshot.
    jspage.reload()
    jspage.wait_for_selector("#nav button")
    open_js_workspace(jspage)
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    act(jspage, "skill")
    wait_until(jspage, "document.querySelector('#atlasPassport [data-atlas-skill]') !== null")
    assert jspage.locator("#atlasPassport [data-atlas-skill]").count() == 24
    assert jspage.locator('[data-atlas-skill="web.js-dom-select.apply"]').get_attribute("data-atlas-evidence") == "not-yet"
    project_row = jspage.locator("#atlasPassportProjectsTable tbody tr").first
    assert "Harbor & Pine interactive cart" in project_row.inner_text()
    assert "No skill credited" in project_row.inner_text()
    assert jspage.locator("#atlasPassportProjectsTable [data-atlas-project-reevaluation]").count() == 0
    assert jspage.locator('#atlasPassportHistory li[data-atlas-attempt="jsdom-pass-001-browser-v5-seed0"]').get_attribute("data-atlas-reevaluation") == ""

    # 2) Authentic pre-fix @4 backup: readable and preserved, false credit not
    # projected, explicit new @5 evaluation required; a fresh @5 solution then
    # credits all five project skills without rewriting the stored @4 attempt.
    fixture = ACADEMY / "tests" / "fixtures" / "atlas-js" / "dom-v4-native-backup-v2.json"
    authentic = json.loads(fixture.read_text(encoding="utf-8"))
    old_attempt = authentic["data"]["javascript"]["module3"]["attempts"][0]
    old_snapshot = json.dumps(old_attempt, ensure_ascii=False, sort_keys=True)
    fresh_ctx = js_browser.new_context(accept_downloads=True)
    fresh = _make_page(fresh_ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    fresh_errors = fresh.errors
    try:
        open_atlas(fresh)
        wait_until(fresh, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        fresh.set_input_files("#atlasImport", str(fixture))
        fresh.wait_for_selector("#atlasImportBox")
        preview = fresh.inner_text("#atlasImportPreview")
        assert "ATLAS backup v2" in preview and "Module 3 local history" in preview
        fresh.click('[data-action="atlas-import-confirm"]')
        wait_until(fresh, "document.getElementById('atlasBackupStatus')?.innerText.startsWith('Imported:')")
        saved_old = wait_js_db(fresh, lambda s: len(js_dom_of(s).get("attempts", [])) == 1)
        imported_attempt = js_dom_of(saved_old)["attempts"][0]
        assert imported_attempt["version"] == 4 and imported_attempt["evaluationRef"] == "atlas:atlas.js-dom-interactive-cart@4"
        assert json.dumps(imported_attempt, ensure_ascii=False, sort_keys=True) == old_snapshot
        credit_before = fresh.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", js_doc_of(saved_old))
        assert credit_before["credited"] == {}
        assert credit_before["evidence"]["totals"]["skillsCredited"] == 0
        assert credit_before["evidence"]["attempts"][0]["needsReevaluation"] == ["web.js-dom-select.apply"]
        act(fresh, "skill")
        wait_until(fresh, "document.querySelector('[data-atlas-skill=\"web.js-dom-select.apply\"]') !== null")
        assert fresh.locator('[data-atlas-skill="web.js-dom-select.apply"]').get_attribute("data-atlas-evidence") == "not-yet"
        old_row = fresh.locator("#atlasPassportProjectsTable tbody tr").first
        old_text = old_row.inner_text()
        assert "Harbor & Pine interactive cart" in old_text and "No skill credited" in old_text
        assert "New @5 evaluation required:" in old_text and "web.js-dom-select.apply" in old_text
        history_old = fresh.locator('#atlasPassportHistory li[data-atlas-attempt="dom-v4-jsdom-pass-001-noop-seed0"]')
        assert history_old.count() == 1
        assert history_old.get_attribute("data-atlas-reevaluation") == "web.js-dom-select.apply"
        history_text = history_old.inner_text()
        assert "New @5 evaluation required for web.js-dom-select.apply" in history_text
        assert "JSDOM-PASS-001 historical @4 eligibility" in history_text
        assert "Skills credited:" not in history_text

        # New @5 official solution demonstrates the affected skill legitimately.
        open_js_workspace(fresh)
        dom_items = dom_content(fresh)["items"]
        run = run_dom_tests(fresh, code=dom_items["atlas.js-dom-interactive-cart"]["solutionCode"], activity="atlas.js-dom-interactive-cart")
        assert run["status"] == "passed" and run["outcome"] == "independent", run["overall"]
        saved_mixed = wait_js_db(fresh, lambda s: len(js_dom_of(s).get("attempts", [])) == 2)
        attempts = js_dom_of(saved_mixed)["attempts"]
        old_after = next(a for a in attempts if a["id"] == "dom-v4-jsdom-pass-001-noop-seed0")
        new_after = next(a for a in attempts if a["version"] == 5)
        assert json.dumps(old_after, ensure_ascii=False, sort_keys=True) == old_snapshot, "old @4 stored results/skills remain intact"
        assert new_after["evaluationRef"] == "atlas:atlas.js-dom-interactive-cart@5"
        mixed_credit = fresh.evaluate("""async (d) => {
          const c = await import('/atlas/contract.mjs');
          return { credited: c.creditedSkills(d), evidence: c.atlasEvidence(d) };
        }""", js_doc_of(saved_mixed))
        assert set(mixed_credit["credited"].keys()) == {
            "web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply", "web.js-dom-events.apply", "web.js-dom-state.apply",
        }
        old_row_data = next(row for row in mixed_credit["evidence"]["attempts"] if row["id"] == "dom-v4-jsdom-pass-001-noop-seed0")
        new_row_data = next(row for row in mixed_credit["evidence"]["attempts"] if row["version"] == 5)
        assert old_row_data["id"] == "dom-v4-jsdom-pass-001-noop-seed0"
        assert old_row_data["historicalIneligibleSkills"] == ["web.js-dom-select.apply"]
        assert old_row_data["version"] == 4 and old_row_data["needsReevaluation"] == ["web.js-dom-select.apply"]
        assert old_row_data["creditedSkills"] == []
        assert new_row_data["version"] == 5 and new_row_data["needsReevaluation"] == []
        assert set(new_row_data["creditedSkills"]) == {
            "web.js-dom-select.apply", "web.js-dom-text.apply", "web.js-dom-classes.apply", "web.js-dom-events.apply", "web.js-dom-state.apply",
        }
        fresh.locator('[data-action="atlas-home"]').first.click()
        wait_until(fresh, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
        act(fresh, "skill")
        wait_until(fresh, "document.querySelector('[data-atlas-skill=\"web.js-dom-select.apply\"]')?.dataset.atlasEvidence === 'independent'")
        assert fresh.locator("#atlasPassportProjectsTable tbody tr").count() == 2
        assert fresh.locator("#atlasPassportProjectsTable [data-atlas-project-reevaluation]").count() == 1
        assert fresh.locator("#atlasPassportHistory li").count() == 2
        assert fresh.locator('#atlasPassportHistory li[data-atlas-reevaluation="web.js-dom-select.apply"]').count() == 1
        fresh.reload()
        fresh.wait_for_selector("#nav button")
        act(fresh, "skill")
        wait_until(fresh, "document.querySelector('[data-atlas-skill=\"web.js-dom-select.apply\"]')?.dataset.atlasEvidence === 'independent'")
        assert fresh.locator("#atlasPassportProjectsTable tbody tr").count() == 2
        assert fresh.locator("#atlasPassportHistory li").count() == 2
        assert fresh.locator('#atlasPassportHistory li[data-atlas-reevaluation="web.js-dom-select.apply"]').count() == 1
        assert fresh.locator('[data-atlas-skill="web.js-dom-select.apply"]').get_attribute("data-atlas-evidence") == "independent"
        assert fresh_errors == []
    finally:
        fresh_ctx.close()
    assert jspage.errors == []
