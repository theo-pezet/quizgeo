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
    # Demo code is in-memory only; explicit labels distinguish saved/executed/result.
    assert "Saved code:" in jspage.inner_text("#atlasJsSavedState") and "none" in jspage.inner_text("#atlasJsSavedState")
    assert "not saved" in jspage.inner_text("#atlasJsEditorPanel").lower()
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
    # No JavaScript skill or credited JS item exists in the rendered passport.
    assert "JavaScript" not in jspage.inner_text("#atlasPassport")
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
    assert "JavaScript" not in passport_after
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
    assert "Version 2" in initial["meta"]
    assert "atlas:atlas.js-variables-types@2" in initial["meta"]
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
    assert "atlas-js-module2@2" in initial["version"]
    assert "20261220" in initial["version"]
    assert "no durable javascript credit" in initial["version"].lower()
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
        assert "no durable javascript credit" in snap["evaluationExplanation"].lower()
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
    discards Module 2 results. Passing Module 2 runs, including with hints,
    never changes ATLAS IndexedDB, local/session storage or the passport."""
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
    # No durable credit, database, storage or passport change after Module 2.
    jspage.locator('[data-action="atlas-home"]').first.click()
    wait_until(jspage, "!!document.querySelector('[data-action^=\"atlas-open-\"]')")
    wait_until(jspage, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    db_after = atlas_db_state(jspage)
    storage_after = storage_snapshot(jspage)
    assert db_after == db_before, "Module 2 evaluation must not write ATLAS IndexedDB attempts, drafts, help or revisions"
    assert storage_after == storage_before, "Module 2 evaluation must not add local/session storage keys"
    db_json = json.dumps(db_after)
    assert "productPriceLabel" not in db_json and "orderStatus" not in db_json and "PASS" not in db_json
    act(jspage, "skill")
    jspage.wait_for_selector("#atlasPassport")
    passport_after = jspage.inner_text("#atlasPassport")
    assert passport_after == passport_before, "Module 2 must not modify passport evidence"
    assert "JavaScript" not in passport_after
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
    an activity change; no persistence is involved."""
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
    assert "atlas-js-module2@2" in snap["version"]
    assert "atlas:atlas.js-order-engine@2" in snap["version"]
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
