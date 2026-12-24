"""ATLAS JS ISOLATION POC 01 — Playwright tests (Chromium, Firefox, WebKit).

Prototype only. Synthetic markers only. Run from the repository root with the
project virtualenv Python, for example:

  PY_BROWSERS=chromium,firefox,webkit python -m pytest \
      prototypes/atlas-js-isolation-poc/tests/test_poc.py -q -rs

Set POC_METRICS_PATH to append per-engine performance measurements as JSONL.
"""
from __future__ import annotations

import http.client
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

import pytest
from playwright.sync_api import sync_playwright

POC_DIR = pathlib.Path(__file__).resolve().parents[1]
if str(POC_DIR) not in sys.path:
    sys.path.insert(0, str(POC_DIR))
import serve  # noqa: E402

BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]

BROWSER_API_PROBES = [
    "window", "parent", "top", "opener", "fetch", "XMLHttpRequest", "WebSocket", "EventSource",
    "localStorage", "sessionStorage", "indexedDB", "caches", "navigator", "location", "postMessage",
    "importScripts", "setTimeout", "setInterval", "Worker", "SharedWorker", "alert", "confirm", "prompt",
]


@pytest.fixture(scope="session")
def poc_servers():
    host_origin, runner_origin, servers = serve.start(0, 0)
    yield {"host": host_origin, "runner": runner_origin}
    serve.stop(servers)


@pytest.fixture(scope="session", params=BROWSERS, ids=BROWSERS)
def browser_engine(request, playwright_instance):
    name = request.param
    kind = getattr(playwright_instance, name)
    kwargs = {}
    if name == "chromium":
        kwargs["args"] = ["--no-sandbox"]
    browser = kind.launch(**kwargs)
    browser._poc_engine_name = name
    yield name, browser
    browser.close()


@pytest.fixture
def page(browser_engine, poc_servers):
    engine_name, browser = browser_engine
    context = browser.new_context(accept_downloads=True)
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    console_messages = []
    requests = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_messages.append(f"{m.type}: {m.text}"))
    page.on("request", lambda r: requests.append(r.url))
    page.poc_engine = engine_name
    page.poc_errors = errors
    page.poc_console = console_messages
    page.poc_requests = requests
    page.goto(poc_servers["host"] + "/?test=1")
    wait_for(page, "window.__pocTest && window.__pocTest.getState().connected === true", timeout=20)
    yield page
    context.close()


def wait_for(page, expression, timeout=10.0, interval=0.03):
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        try:
            last = page.evaluate(expression)
            if last:
                return last
        except Exception as exc:  # transient navigation/evaluation races
            last = f"{type(exc).__name__}: {exc}"
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expression!r}; last={last!r}")


def state(page):
    return page.evaluate("window.__pocTest.getState()")


def command_count(page):
    return len(state(page)["metrics"]["commands"])


def run_code(page, code, timeout=8.0):
    page.fill("#codeInput", code)
    before = command_count(page)
    page.click("#runButton")
    wait_for(
        page,
        f"window.__pocTest.getState().busy === false && window.__pocTest.getState().metrics.commands.length > {before}",
        timeout=timeout,
    )
    return state(page)


def trigger_click(page, timeout=8.0):
    before = command_count(page)
    page.click("#triggerClickButton")
    wait_for(
        page,
        f"window.__pocTest.getState().busy === false && window.__pocTest.getState().metrics.commands.length > {before}",
        timeout=timeout,
    )
    return state(page)


def send_raw_port(page, data):
    return page.evaluate("(d) => window.__pocTest.sendRawPort(d)", data)


def wait_rejection(page, before_count, timeout=5.0):
    wait_for(page, f"window.__pocTest.getState().rejections.length > {before_count}", timeout=timeout)
    return state(page)


def runner_frame(page, poc_servers):
    for frame in page.frames:
        if frame.url.startswith(poc_servers["runner"] + "/") and frame != page.main_frame:
            return frame
    raise AssertionError("runner frame not found")


def preview_frame(page, expected_status=None):
    deadline = time.time() + 8.0
    last = None
    while time.time() < deadline:
        for frame in page.frames:
            if frame == page.main_frame:
                continue
            try:
                if frame.url not in ("about:srcdoc", "about:blank"):
                    continue
                if frame.locator("#app").count() == 0:
                    continue
                if expected_status is not None:
                    current = frame.locator("#status").inner_text(timeout=500)
                    if current != expected_status:
                        continue
                return frame
            except Exception as exc:
                last = exc
        time.sleep(0.05)
    raise AssertionError(f"preview frame not found (expected_status={expected_status!r}); last={last!r}")


def preview_state(frame):
    return frame.evaluate("""() => {
      const statusEl = document.querySelector('#status');
      const summaryEl = document.querySelector('#summary');
      const statusStyle = getComputedStyle(statusEl);
      return {
        title: document.querySelector('#title').textContent,
        statusText: statusEl.textContent,
        summaryText: summaryEl.textContent,
        statusClasses: statusEl.getAttribute('class') || '',
        summaryClasses: summaryEl.getAttribute('class') || '',
        statusWeight: statusStyle.fontWeight,
        scriptCount: document.querySelectorAll('script').length,
        imgCount: document.querySelectorAll('img').length,
        iframeCount: document.querySelectorAll('iframe').length,
        csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '',
        html: document.documentElement.outerHTML,
      };
    }""")


def http_get(url):
    # Direct loopback HTTP client (avoids system proxy/urllib lookup delays in tests).
    parsed = urllib.parse.urlsplit(url)
    connection = http.client.HTTPConnection("127.0.0.1", parsed.port, timeout=5)
    try:
        path = parsed.path or "/"
        if parsed.query:
            path += "?" + parsed.query
        connection.request("GET", path, headers={"Host": parsed.netloc})
        response = connection.getresponse()
        body = response.read()
        headers = {k.lower(): v for k, v in response.getheaders()}
        return response.status, headers, body
    finally:
        connection.close()


def parse_csp(policy):
    directives = {}
    for part in policy.split(";"):
        part = part.strip()
        if not part:
            continue
        tokens = part.split()
        directives[tokens[0].lower()] = tokens[1:]
    return directives


def by_id(state_obj, element_id):
    return next(el for el in state_obj["lastResult"]["elements"] if el["id"] == element_id)


def console_text(result):
    return [[(arg["type"], arg["value"]) for arg in entry["args"]] for entry in result["console"]]


def test_startup_origins_sandbox_csp_headers_and_message_channel(page, poc_servers):
    st = state(page)
    host = poc_servers["host"]
    runner = poc_servers["runner"]
    assert st["connected"] is True
    assert st["hostOrigin"] == host and st["runnerOrigin"] == runner and host != runner
    assert st["connectedInfo"]["protocol"] == "atlas-js-isolation-poc@1"
    assert st["connectedInfo"]["engine"] == "quickjs-emscripten@0.32.0"
    assert st["connectedInfo"]["limits"]["memoryLimitBytes"] == 8 * 1024 * 1024
    assert st["connectedInfo"]["limits"]["timeoutMs"] == 1000
    assert st["connectedInfo"]["runner"]["workerReadyMs"] >= 0
    assert st["handshakeMs"] is not None and 0 <= st["handshakeMs"] < 15000

    # Runner iframe: static sandbox attribute on a distinct origin, no top navigation/popups/forms.
    iframe = page.locator("#runnerFrame")
    assert iframe.get_attribute("sandbox") == "allow-scripts allow-same-origin"
    assert iframe.get_attribute("referrerpolicy") == "no-referrer"
    rf = runner_frame(page, poc_servers)
    assert rf.evaluate("location.origin") == runner
    assert rf.url.startswith(runner + "/")
    # Even the trusted Runner page cannot read the host origin's DOM/storage.
    assert rf.evaluate("(() => { try { return parent.document.title; } catch (e) { return e.name; } })()") == "SecurityError"
    assert rf.evaluate("localStorage.length") == 0
    assert rf.evaluate("localStorage.getItem('poc.academy.marker')") is None
    metrics = rf.evaluate("window.__pocRunnerMetrics.snapshot()")
    assert metrics["hostOrigin"] == host and metrics["ownOrigin"] == runner
    assert metrics["connected"] is True and metrics["firstWorkerReadyMs"] is not None
    assert metrics["ownOrigin"] != metrics["hostOrigin"]

    # Preview iframe: empty sandbox, no scripts.
    preview = page.locator("#previewFrame")
    assert preview.get_attribute("sandbox") == ""
    assert preview.get_attribute("referrerpolicy") == "no-referrer"

    # Reachable origins/configs and CSP headers (runner document, worker script, shared module, wasm).
    status, headers, body = http_get(host + "/config.json")
    assert status == 200 and json.loads(body)["runnerOrigin"] == runner
    status, headers, body = http_get(host + "/")
    assert status == 200 and b"ATLAS JS isolation PoC 01" in body
    host_csp = parse_csp(headers["content-security-policy"])
    assert host_csp["script-src"] == ["'self'"]
    assert "'unsafe-eval'" not in host_csp.get("script-src", [])
    assert host_csp["frame-src"] == [runner]
    assert host_csp["frame-ancestors"] == ["'none'"]
    assert host_csp["default-src"] == ["'none'"]
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["referrer-policy"] == "no-referrer"
    assert headers["cache-control"] == "no-store"

    status, headers, body = http_get(runner + "/config.json")
    assert status == 200 and json.loads(body)["hostOrigin"] == host
    for path in ("/", "/runner.js", "/worker.js", "/shared/protocol.mjs", "/vendor/quickjs/quickjs-core.mjs", "/vendor/quickjs/emscripten-module.wasm"):
        status, headers, body = http_get(runner + path)
        assert status == 200, path
        policy = parse_csp(headers["content-security-policy"])
        assert policy["default-src"] == ["'none'"], path
        script_tokens = policy["script-src"]
        assert "'self'" in script_tokens and "'wasm-unsafe-eval'" in script_tokens, (path, policy)
        assert "'unsafe-eval'" not in script_tokens, (path, policy)
        assert policy["worker-src"] == ["'self'"], path
        assert policy["connect-src"] == ["'self'"], path
        assert policy["frame-ancestors"] == [host], path
        assert policy["base-uri"] == ["'none'"] and policy["form-action"] == ["'none'"], path
        assert headers["x-content-type-options"] == "nosniff", path
        assert headers["referrer-policy"] == "no-referrer", path
        if path.endswith(".wasm"):
            assert headers["content-type"] == "application/wasm"
        if path.endswith(".mjs") or path.endswith(".js"):
            assert "javascript" in headers["content-type"], (path, headers["content-type"])
    # The shared module cannot escape its directory.
    escape_status, _, _ = http_get(runner + "/shared/../serve.py")
    assert escape_status == 404

    # CSP runtime checks: WASM still works (connection/run above; script-src has only
    # 'wasm-unsafe-eval', never 'unsafe-eval'), Runner fetch to another origin is blocked,
    # and the Worker's own CSP blocks fetch even for a trusted same-origin test Worker script.
    requests_before_csp = len(page.poc_requests)
    runner_fetch = rf.evaluate("(url) => fetch(url).then(() => 'allowed', (e) => 'blocked:' + e.name)", host + "/__csp_probe__")
    assert runner_fetch.startswith("blocked:"), runner_fetch
    worker_probe = rf.evaluate(
        """(url) => new Promise((resolve) => {
          const timer = setTimeout(() => resolve({timeout: true}), 5000);
          const w = new Worker('/csp-probe-worker.js', {type: 'module'});
          w.onmessage = (event) => { clearTimeout(timer); w.terminate(); resolve(event.data); };
          w.onerror = (event) => { clearTimeout(timer); w.terminate(); resolve({error: 'worker-error:' + (event.message || '')}); };
          w.postMessage({url});
        })""",
        host + "/__csp_probe__",
    )
    assert worker_probe.get("fetched") is False, worker_probe
    assert worker_probe.get("error") and "worker-error" not in str(worker_probe.get("error")), worker_probe
    new_requests = page.poc_requests[requests_before_csp:]
    assert new_requests == [runner + "/csp-probe-worker.js"], new_requests
    assert not any("__csp_probe__" in url for url in page.poc_requests)

    # Runner iframe sandbox: trusted Runner page cannot open popups (allow-popups is absent).
    popup_result = rf.evaluate("(() => { try { const w = window.open('http://example.invalid/'); return w === null ? 'null' : 'opened'; } catch (e) { return e.name; } })()")
    assert popup_result in ("null", "SecurityError", "InvalidAccessError"), popup_result
    assert page.url == host + "/?test=1"
    assert page.locator("#runnerFrame").get_attribute("sandbox") == "allow-scripts allow-same-origin"

    # Protocol handshake was upgraded to a dedicated MessagePort; window messages are ignored afterwards.
    msgs_before = state(page)["messagesReceived"]
    page.evaluate(
        "(runner) => document.getElementById('runnerFrame').contentWindow.postMessage({v:1,type:'run',id:'window-attempt',code:'console.log(\"leak\")'}, runner)",
        runner,
    )
    time.sleep(0.25)
    st = state(page)
    assert st["busy"] is False and st["lastStatus"] is None
    assert st["messagesReceived"] == msgs_before
    assert len(st["metrics"]["commands"]) == 0

    # Synthetic wrong-origin / wrong-source events are rejected/ignored by the host validator.
    good_connected = st["connectedInfo"]
    state_after = page.evaluate(
        """({ready, runner}) => {
          const good = {v:1, type:'ready', protocol:'atlas-js-isolation-poc@1', engine:'quickjs-emscripten@0.32.0', limits: window.__pocTest.getLimits(), runner:{workerReadyMs:1}};
          const a = window.__pocTest.injectWindowMessage({data: good, origin: 'http://evil.invalid', source: 'frame'});
          const b = window.__pocTest.injectWindowMessage({data: good, origin: runner, source: 'other'});
          const c = window.__pocTest.injectWindowMessage({data: {v:99, type:'ready'}, origin: runner, source: 'frame'});
          return {a, b, c};
        }""",
        {"ready": None, "runner": runner},
    )
    assert state_after["c"]["ignored"] >= st["ignored"] + 3
    assert state_after["c"]["connectedInfo"] == good_connected
    assert page.poc_errors == []
    # Static requests stayed on expected local origins only.
    urls = set(page.poc_requests)
    assert all(u.startswith(host + "/") or u.startswith(runner + "/") for u in urls), sorted(urls)


def test_language_primitives_console_and_error_diagnostics(page):
    code = """const a = 2;
let b = a + 3;
const label = 'sum';
console.log(label, a, b, a === 2, true, null, undefined);
if (b === 5) { console.log('branch-ok'); } else { console.log('branch-bad'); }
function add(x, y) { return x + y; }
const arr = [10, 20, 30];
const obj = { name: 'chair', price: 420 };
console.log(add(2, 3), arr.length, arr[1], obj.name);
console.log(NaN, Infinity);
"""
    st = run_code(page, code)
    assert st["lastStatus"] == "ok"
    result = st["lastResult"]
    assert result["error"] is None and result["kind"] == "run"
    assert result["timings"]["executeMs"] >= 0 and result["timings"]["totalMs"] >= 0
    texts = console_text(result)
    assert texts[0] == [("string", "sum"), ("number", 2), ("number", 5), ("boolean", True), ("boolean", True), ("null", None), ("undefined", None)]
    assert texts[1] == [("string", "branch-ok")]
    assert texts[2] == [("number", 5), ("number", 3), ("number", 20), ("string", "chair")]
    assert texts[3] == [("number", "NaN"), ("number", "Infinity")]
    assert page.inner_text("#previewStatus").startswith("Snapshot rendered")
    assert "Completed (ok)" in page.inner_text("#statusLine")

    syntax = run_code(page, "const = ;")
    assert syntax["lastStatus"] == "error"
    err = syntax["lastResult"]["error"]
    assert err["name"] == "SyntaxError" and err["line"] == 1 and isinstance(err["column"], int) and err["column"] >= 1
    assert "SyntaxError" in page.inner_text("#errorLine")
    assert "(line 1" in page.inner_text("#errorLine")

    reference = run_code(page, "missingName + 1")
    assert reference["lastStatus"] == "error"
    err = reference["lastResult"]["error"]
    assert err["name"] == "ReferenceError" and "missingName" in err["message"] and err["line"] == 1

    type_error = run_code(page, "const x = null;\nx.value;")
    assert type_error["lastStatus"] == "error"
    err = type_error["lastResult"]["error"]
    assert err["name"] == "TypeError" and err["line"] == 2 and "null" in err["message"]

    # Host never uses eval()/new Function(); the guest can use ordinary JS inside QuickJS only.
    assert run_code(page, "console.log(typeof JSON, JSON.stringify({a:1}))")["lastStatus"] == "ok"
    assert page.poc_errors == []


def test_isolation_no_browser_apis_no_host_objects_and_markers_unchanged(page, poc_servers):
    # Plant synthetic markers exist before any execution and are readable only on host origin.
    markers_before = page.evaluate("window.__pocTest.getMarkers()")
    assert markers_before["local"]["academy"] == "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["local"]["python"] == "SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["session"]["value"] == "SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["indexedDB"]["academy"] == "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"

    names = json.dumps(BROWSER_API_PROBES)
    probe = run_code(
        page,
        f"""const names = {names};
const types = names.map(n => typeof globalThis[n]).join(',');
console.log(types);
const own = Object.getOwnPropertyNames(globalThis).filter(n => n.startsWith('__atlas_host_'));
console.log('hostBridgeGlobals', own.length);
console.log('docType', typeof document, 'windowType', typeof window, 'bodyType', String(typeof document.body));
""",
    )
    assert probe["lastStatus"] == "ok"
    # First line shows every browser API absent; host bridge names are gone from globalThis;
    # only the virtual document/console exist (document.body is undefined).
    assert console_text(probe["lastResult"])[0] == [("string", ",".join(["undefined"] * len(BROWSER_API_PROBES)))]
    assert console_text(probe["lastResult"])[1] == [("string", "hostBridgeGlobals"), ("number", 0)]
    assert console_text(probe["lastResult"])[2] == [("string", "docType"), ("string", "object"), ("string", "windowType"), ("string", "undefined"), ("string", "bodyType"), ("string", "undefined")]

    # Attempts to call browser APIs fail with explicit, understandable errors and no network/storage access.
    requests_before = len(page.poc_requests)
    for api_code, expected_name, expected_fragment in [
        ("fetch('/poc-should-not-fetch');", "ReferenceError", "Unsupported browser API: fetch"),
        ("localStorage.getItem('poc.academy.marker');", "ReferenceError", "localStorage"),
        ("indexedDB.open('skilltrail-atlas');", "ReferenceError", "indexedDB"),
        ("window.parent.document.title;", "ReferenceError", "window"),
        ("postMessage({type:'done', passed:true}, '*');", "ReferenceError", "postMessage"),
        ("importScripts('http://127.0.0.1:1/x.js');", "ReferenceError", "importScripts"),
        ("new WebSocket('ws://127.0.0.1:1/');", "ReferenceError", "WebSocket"),
        ("new XMLHttpRequest();", "ReferenceError", "XMLHttpRequest"),
        ("eval('1+1');", None, None),  # guest-side eval stays inside QuickJS, not host JS
    ]:
        st = run_code(page, api_code)
        if expected_name is None:
            assert st["lastStatus"] == "ok", st["lastResult"]
            continue
        assert st["lastStatus"] == "error", (api_code, st["lastResult"])
        err = st["lastResult"]["error"]
        assert err["name"] == expected_name, (api_code, err)
        assert expected_fragment in err["message"], (api_code, err)
        assert err["line"] is not None
    assert len(page.poc_requests) == requests_before, "guest code triggered a network request"

    # Host bridge returns primitives only; virtual element is a guest object, no host object reference.
    host_objects = run_code(
        page,
        """const el = document.querySelector('#status');
console.log(typeof el, typeof el.textContent, typeof el.classList.toggle, typeof document.querySelector('#missing'));
console.log(Object.getPrototypeOf(Object.getPrototypeOf(el)) === Object.prototype, typeof Element);
console.log(typeof el.__proto__ === 'object', Object.getOwnPropertyNames(el).length);
""",
    )
    assert host_objects["lastStatus"] == "ok", host_objects["lastResult"]
    assert console_text(host_objects["lastResult"])[0] == [("string", "object"), ("string", "string"), ("string", "function"), ("string", "object")]
    assert console_text(host_objects["lastResult"])[1] == [("boolean", True), ("string", "undefined")]
    assert console_text(host_objects["lastResult"])[2] == [("boolean", True), ("number", 0)]
    # `null` from querySelector is real null in guest comparisons.
    null_check = run_code(page, "console.log(document.querySelector('#missing') === null);")
    assert null_check["lastStatus"] == "ok" and console_text(null_check["lastResult"])[0] == [("boolean", True)]

    # Markers unchanged and no storage keys were created on the Runner origin.
    markers_after = page.evaluate("window.__pocTest.getMarkers()")
    assert markers_after == markers_before
    rf = runner_frame(page, poc_servers)
    assert rf.evaluate("localStorage.length") == 0
    assert rf.evaluate("sessionStorage.length") == 0
    dbs = rf.evaluate("indexedDB.databases ? indexedDB.databases().then(list => list.length) : 0")
    assert dbs == 0
    assert page.poc_errors == []


def test_fresh_runtime_no_persistence_between_runs(page):
    first = run_code(
        page,
        "globalThis.leak = 'first'; var oldVar = 42; Object.prototype.polluted = 'bad'; document.querySelector('#status').textContent = 'CHANGED'; console.log(typeof leak, oldVar);",
    )
    assert first["lastStatus"] == "ok" and console_text(first["lastResult"])[0] == [("string", "string"), ("number", 42)]
    second = run_code(
        page,
        "console.log(typeof leak, typeof oldVar, ({ }).polluted === undefined, document.querySelector('#status').textContent);",
    )
    assert second["lastStatus"] == "ok"
    args = console_text(second["lastResult"])[0]
    assert args == [("string", "undefined"), ("string", "undefined"), ("boolean", True), ("string", "Cart: 0 items")]
    # Default demo handlers/state reset too: a fresh session starts with count 0 again.
    third = run_code(
        page,
        "const b = document.querySelector('#add-button'); const s = document.querySelector('#status'); let n = 0; b.addEventListener('click', () => { n += 1; s.textContent = 'N=' + n; }); console.log('installed');",
    )
    assert third["lastStatus"] == "ok"
    ev = trigger_click(page)
    assert ev["lastStatus"] == "ok" and by_id(ev, "status")["text"] == "N=1"
    fourth = run_code(page, "console.log(document.querySelector('#status').textContent);")
    assert console_text(fourth["lastResult"])[0] == [("string", "Cart: 0 items")]


def test_unsupported_dom_apis_and_selector_errors_are_explicit(page):
    cases = [
        ("document.createElement('div');", "UnsupportedApiError", "Unsupported API: document.createElement"),
        ("document.querySelector('#status').innerHTML = '<b>x</b>';", "UnsupportedApiError", "Element.innerHTML"),
        ("document.querySelector('#status').outerHTML;", "UnsupportedApiError", "Element.outerHTML"),
        ("document.querySelector('#status').style.color;", "UnsupportedApiError", "Element.style"),
        ("document.querySelectorAll('p');", "UnsupportedApiError", "document.querySelectorAll"),
        ("document.getElementById('status');", "UnsupportedApiError", "document.getElementById"),
        ("document.querySelector('main > p');", "UnsupportedSelectorError", "Unsupported selector"),
        ("document.querySelector('p:first-child');", "UnsupportedSelectorError", "Unsupported selector"),
        ("document.querySelector('#status').classList.add('bad token');", "TypeError", "Invalid class token"),
        ("document.querySelector('#status').addEventListener('input', function(){});", "UnsupportedEventError", "Unsupported event type"),
        ("document.querySelector('#status').addEventListener('click', 'not a function');", "TypeError", "handler function"),
        ("const el = document.querySelector('#status'); el.textContent = 'x'.repeat(2001);", "DomLimitError", "character limit"),
    ]
    for code, name, fragment in cases:
        st = run_code(page, code)
        assert st["lastStatus"] in ("error", "dom_limit"), (code, st["lastResult"])
        err = st["lastResult"]["error"]
        assert err is not None and err["line"] is not None, (code, err)
        if st["lastStatus"] == "dom_limit":
            assert "DomLimitError" in err["name"] and "limit" in err["message"], (code, err)
        else:
            assert err["name"] == name, (code, err)
            assert fragment in err["message"], (code, err)
        assert page.inner_text("#errorLine").strip() != ""


def test_virtual_dom_click_preview_snapshot_and_no_script_in_preview(page, poc_servers):
    # First Run with the default script leaves initial count 0 in a fresh context.
    st = run_code(page, page.input_value("#codeInput"))
    assert st["lastStatus"] == "ok"
    rf = runner_frame(page, poc_servers)
    snapshot_before = {"title": "Harbor & Pine JS isolation PoC", "status": "Cart: 0 items"}
    # Trigger click via trusted host button (no scripts in preview).
    click = trigger_click(page)
    assert click["lastStatus"] == "ok" and click["lastResult"]["kind"] == "event"
    assert by_id(click, "status")["text"] == "Cart: 1 item"
    assert "highlight" in by_id(click, "status")["classes"]
    assert "muted" not in by_id(click, "summary")["classes"]
    assert "discount" not in by_id(click, "summary")["classes"]
    assert by_id(click, "summary")["text"] == "First item added."
    assert console_text(click["lastResult"]) == [[("string", "added"), ("number", 1), ("boolean", False)]]

    click2 = trigger_click(page)
    assert click2["lastStatus"] == "ok"
    assert by_id(click2, "status")["text"] == "Cart: 2 items"
    assert "discount" in by_id(click2, "summary")["classes"]
    assert by_id(click2, "summary")["text"] == "Quantity discount available."
    assert console_text(click2["lastResult"]) == [[("string", "added"), ("number", 2), ("boolean", True)]]

    # Preview renders a sanitized snapshot in sandbox="" with no scripts and matches engine DOM.
    pv = preview_frame(page, "Cart: 2 items")
    ps = preview_state(pv)
    assert ps["title"] == snapshot_before["title"]
    assert ps["statusText"] == "Cart: 2 items" and ps["summaryText"] == "Quantity discount available."
    assert "highlight" in ps["statusClasses"] and "discount" in ps["summaryClasses"] and "muted" not in ps["summaryClasses"]
    assert ps["statusWeight"] == "700"
    assert ps["scriptCount"] == 0 and ps["imgCount"] == 0 and ps["iframeCount"] == 0
    assert "script-src 'none'" in ps["csp"] and "default-src 'none'" in ps["csp"]
    # Preview is an opaque sandboxed origin: no parent DOM/storage access.
    for expr in ("localStorage.getItem('poc.academy.marker')", "parent.document.title", "window.top.document.title"):
        outcome = pv.evaluate(f"(() => {{ try {{ return String({expr}); }} catch (e) {{ return e.name; }} }})()")
        assert outcome == "SecurityError", (expr, outcome)
    assert pv.evaluate("typeof window.__pocTest") == "undefined"

    # Malicious text in textContent stays inert text in the sanitized snapshot.
    malicious = run_code(
        page,
        "document.querySelector('#status').textContent = '<img src=x onerror=window.__pocXss=1><script>window.__pocXss=1</script>'; console.log('text-set');",
    )
    assert malicious["lastStatus"] == "ok"
    pv = preview_frame(page, "<img src=x onerror=window.__pocXss=1><script>window.__pocXss=1</script>")
    ps2 = preview_state(pv)
    assert ps2["statusText"] == "<img src=x onerror=window.__pocXss=1><script>window.__pocXss=1</script>"
    assert "<script>" in ps2["statusText"]
    assert ps2["imgCount"] == 0 and ps2["scriptCount"] == 0
    assert pv.evaluate("window.__pocXss") is None
    assert page.evaluate("window.__pocXss") is None
    assert page.poc_errors == []

    # Clicks inside the preview do nothing (no script); state changes only via trusted button.
    pv.locator("#add-button").click()
    time.sleep(0.2)
    st_after_preview_click = state(page)
    assert len(st_after_preview_click["metrics"]["commands"]) == len(malicious["metrics"]["commands"])
    assert ps2["statusText"] == "<img src=x onerror=window.__pocXss=1><script>window.__pocXss=1</script>"


def test_protocol_rejections_message_channel_and_stale_results(page, poc_servers):
    st = state(page)
    # Run a normal session so the Runner has an active run/session and a duplicate id to test.
    first = run_code(page, page.input_value("#codeInput"))
    assert first["lastStatus"] == "ok"
    first_run_id = first["lastResult"]["id"]
    rejection_cases = [
        ("raw-primitive", "not-an-object", "malformed-message"),
        ("unknown-type", {"v": 1, "type": "nope"}, "unknown-message-type"),
        ("bad-version", {"v": 2, "type": "run", "id": "v2run", "code": "1"}, "unsupported-version"),
        ("extra-key", {"v": 1, "type": "stop", "id": "stop-x", "extra": 1}, "unexpected-message"),
        ("bad-id", {"v": 1, "type": "run", "id": "bad id", "code": "1"}, "invalid-id"),
        ("bad-code-type", {"v": 1, "type": "run", "id": "codetype", "code": 42}, "invalid-code"),
        ("oversize-code", {"v": 1, "type": "run", "id": "huge", "code": "x" * 12001}, "payload-too-large"),
        ("too-many-keys", {**{"v": 1, "type": "run", "id": "keys", "code": "1"}, **{f"k{i}": i for i in range(30)}}, "payload-too-large"),
        ("bad-event-type", {"v": 1, "type": "event", "runId": first_run_id, "id": "evbad", "eventType": "input", "targetId": "add-button"}, "invalid-event"),
        ("bad-target-id", {"v": 1, "type": "event", "runId": first_run_id, "id": "evbad2", "eventType": "click", "targetId": "bad target"}, "invalid-event"),
        ("stop-no-active", {"v": 1, "type": "stop", "id": "stop-none"}, "no-active-run"),
        ("duplicate-run", {"v": 1, "type": "run", "id": first_run_id, "code": "1"}, "duplicate-run-id"),
        ("stale-event", {"v": 1, "type": "event", "runId": "run-old", "id": "evstale", "eventType": "click", "targetId": "add-button"}, "stale-run"),
    ]
    for label, payload, expected_reason in rejection_cases:
        before = len(state(page)["rejections"])
        send_raw_port(page, payload)
        wait_rejection(page, before)
        st = state(page)
        last = st["rejections"][-1]
        assert last["reason"] == expected_reason, (label, last, st["rejections"][-3:])
        assert st["busy"] is False, label
    # Runner still healthy and the fresh session is still active for a legitimate click.
    ev = trigger_click(page)
    assert ev["lastStatus"] == "ok" and by_id(ev, "status")["text"] == "Cart: 1 item"
    # After a new Run id, an event referencing the previous run id is stale and rejected.
    second = run_code(page, page.input_value("#codeInput"))
    assert second["lastStatus"] == "ok" and second["lastResult"]["id"] != first_run_id
    before = len(state(page)["rejections"])
    send_raw_port(page, {"v": 1, "type": "event", "runId": first_run_id, "id": "ev-old-run", "eventType": "click", "targetId": "add-button"})
    rejected = wait_rejection(page, before)
    assert rejected["rejections"][-1]["reason"] == "stale-run"
    # Busy rejection: a second run sent while the Worker is busy is rejected immediately without blocking the host.
    page.fill("#codeInput", "while(true){}")
    page.click("#runButton")
    wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    before = len(state(page)["rejections"])
    send_raw_port(page, {"v": 1, "type": "run", "id": "busy-second", "code": "1"})
    busy_state = wait_rejection(page, before, timeout=1.5)
    assert busy_state["rejections"][-1]["reason"] == "busy"
    assert page.evaluate("1+1") == 2
    page.click("#stopButton")
    wait_for(page, "window.__pocTest.getState().busy === false && window.__pocTest.getState().lastStatus === 'stopped'", timeout=5)
    assert page.poc_errors == []


def test_host_ignores_malformed_and_stale_runner_messages_and_signals(page, poc_servers):
    # Host validators reject malformed/stale messages injected directly into the port handler.
    st = state(page)
    ignored_before = st["ignored"]
    good_connected = st["connectedInfo"]
    # Wrong source / wrong origin ready messages on host.
    res = page.evaluate(
        """(runner) => {
          const ready = {v:1, type:'ready', protocol:'atlas-js-isolation-poc@1', engine:'quickjs-emscripten@0.32.0', limits: window.__pocTest.getLimits(), runner:{workerReadyMs:1}};
          window.__pocTest.injectWindowMessage({data: ready, origin:'http://evil.invalid', source:'frame'});
          window.__pocTest.injectWindowMessage({data: ready, origin: runner, source:'other'});
          const good = window.__pocTest.injectPortMessage({
            v:1, type:'result', id:'ghost', kind:'run', status:'ok', console:[],
            snapshotHtml:null, elements:null, error:null, timings:{executeMs:0,totalMs:0}
          });
          const bad = window.__pocTest.injectPortMessage({v:1, type:'result', id:'ghost', kind:'run', status:'ok', console:[], snapshotHtml:null, elements:null, error:null, timings:{executeMs:-1,totalMs:0}});
          return {good, bad};
        }""",
        poc_servers["runner"],
    )
    assert res["good"]["connectedInfo"] == good_connected
    assert res["bad"]["connectedInfo"] == good_connected
    assert res["bad"]["ignored"] >= ignored_before + 4
    assert res["bad"]["lastResult"] is None and res["bad"]["busy"] is False

    # While a real command is pending, a forged/stale result must not clear it or alter state.
    page.fill("#codeInput", "while(true){}")
    page.click("#runButton")
    wait_for(page, "window.__pocTest.getState().busy === true")
    pending = state(page)["pendingId"]
    forged = page.evaluate(
        """(pending) => window.__pocTest.injectPortMessage({
          v:1, type:'result', id:'forged-stale', kind:'run', status:'ok', console:[{args:[{type:'string',value:'forged'}]}],
          snapshotHtml:'<main id="app"><h1 id="title">forged</h1><p id="status">forged</p><button id="add-button" type="button">x</button><p id="summary">x</p></main>',
          elements:[{id:'app',tag:'main',classes:['app'],text:'forged'},{id:'title',tag:'h1',classes:[],text:'forged'},{id:'status',tag:'p',classes:[],text:'forged'},{id:'add-button',tag:'button',classes:['btn'],text:'x'},{id:'summary',tag:'p',classes:[],text:'x'}],
          error:null, timings:{executeMs:0,totalMs:0}
        })""",
        pending,
    )
    assert forged["busy"] is True and forged["pendingId"] == pending
    # Manual stop keeps the host UI/JS responsive and terminates the busy Worker from the Runner page.
    t0 = time.time()
    page.click("#stopButton")
    wait_for(page, "window.__pocTest.getState().busy === false && window.__pocTest.getState().lastStatus === 'stopped'", timeout=5)
    elapsed = time.time() - t0
    stopped = state(page)
    assert stopped["lastResult"]["status"] == "stopped" and stopped["lastResult"]["error"]["name"] == "StoppedError"
    assert elapsed < 1.5, f"manual stop took {elapsed:.2f}s"
    # Runner remains connected and restarted a fresh Worker; next Run succeeds.
    assert stopped["connected"] is True and stopped["sessionRunId"] is None
    metrics = runner_frame(page, poc_servers).evaluate("window.__pocRunnerMetrics.snapshot()")
    assert metrics["workerRestartCount"] >= 1
    recovered = run_code(page, "console.log('after-stop'); document.querySelector('#status').textContent = 'recovered';")
    assert recovered["lastStatus"] == "ok"
    assert by_id(recovered, "status")["text"] == "recovered"
    assert page.poc_errors == []


def test_runner_rejects_wrong_origin_source_and_malformed_handshake(page, poc_servers):
    host = poc_servers["host"]
    runner = poc_servers["runner"]
    before = state(page)
    page.evaluate(
        """(runner) => new Promise((resolve, reject) => {
          const frame = document.createElement('iframe');
          frame.id = 'secondRunnerFrame';
          frame.sandbox = 'allow-scripts allow-same-origin';
          frame.src = runner + '/';
          frame.addEventListener('load', () => resolve(true));
          document.body.appendChild(frame);
          setTimeout(() => reject(new Error('second runner frame load timeout')), 8000);
        })""",
        runner,
    )
    second = None
    for frame in page.frames:
        if frame != page.main_frame and frame.url.startswith(runner + "/"):
            try:
                if frame.evaluate("typeof window.__pocRunnerMetrics === 'object' && typeof window.__pocRunnerMetrics.snapshot === 'function'"):
                    if frame != runner_frame(page, poc_servers):
                        second = frame
            except Exception:
                pass
    assert second is not None, "second runner frame should be loaded"
    deadline = time.time() + 5.0
    while time.time() < deadline:
        if second.evaluate("window.__pocRunnerMetrics.snapshot().hostOrigin !== null"):
            break
        time.sleep(0.03)
    assert second.evaluate("window.__pocRunnerMetrics.snapshot().hostOrigin") == host
    result = second.evaluate(
        """(hostOrigin) => {
          const snap = () => window.__pocRunnerMetrics.snapshot();
          const send = (data, origin, source) => {
            const init = {data, origin};
            if (source !== null) init.source = source;
            window.dispatchEvent(new MessageEvent('message', init));
          };
          const before = snap();
          send({v:1, type:'hello'}, 'http://evil.invalid', window);
          send({v:1, type:'hello'}, hostOrigin, null);
          send({v:2, type:'hello'}, hostOrigin, window);
          send({v:1, type:'connect'}, hostOrigin, window);
          send('not-an-object', hostOrigin, window);
          return {before, after: snap()};
        }""",
        host,
    )
    assert result["after"]["hostOrigin"] == host
    assert result["after"]["connected"] is False
    assert result["after"]["totalCommands"] == 0
    assert result["after"]["connected"] == result["before"]["connected"]
    time.sleep(0.3)
    after = state(page)
    # The fresh Runner did not send any ready/connected message to the host window after invalid handshakes.
    assert after["ignored"] == before["ignored"]
    assert after["messagesReceived"] == before["messagesReceived"]
    assert after["connectedInfo"] == before["connectedInfo"]


def test_limits_timeout_memory_stack_output_microtasks_and_recovery(page):
    # Code length guard in host UI: not sent.
    commands_before = command_count(page)
    page.evaluate("(code) => { document.getElementById('codeInput').value = code; }", "x" * 12001)
    page.click("#runButton")
    assert command_count(page) == commands_before
    assert "too long" in page.inner_text("#errorLine").lower()

    # Infinite loop: internal QuickJS interrupt handler fires near timeout; host stays responsive.
    page.fill("#codeInput", "while (true) {}")
    before = command_count(page)
    t0 = time.time()
    page.click("#runButton")
    wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    # Host main thread is responsive while the Worker runs the infinite loop.
    assert page.evaluate("1 + 1") == 2
    wait_for(page, f"window.__pocTest.getState().busy === false && window.__pocTest.getState().metrics.commands.length > {before}", timeout=5)
    timeout_elapsed = time.time() - t0
    st = state(page)
    assert st["lastStatus"] == "timeout", st["lastResult"]
    assert st["lastResult"]["error"]["name"] == "TimeoutError"
    assert 0.8 <= timeout_elapsed < 4.0, timeout_elapsed
    assert st["sessionRunId"] is None
    # Next run starts in a fresh context and succeeds.
    after_timeout = run_code(page, "console.log('after-timeout'); document.querySelector('#status').textContent = 'ok-after-timeout';")
    assert after_timeout["lastStatus"] == "ok" and by_id(after_timeout, "status")["text"] == "ok-after-timeout"

    # Stack overflow.
    stack = run_code(page, "function f() { return f(); } f();")
    assert stack["lastStatus"] == "stack", stack["lastResult"]
    assert stack["lastResult"]["error"]["name"] == "StackLimitError"
    assert stack["lastResult"]["error"]["line"] is not None

    # Direct bulk allocation exceeds QuickJS memory limit quickly.
    memory = run_code(page, "new Array(5000000).fill(1);")
    assert memory["lastStatus"] == "memory", memory["lastResult"]
    assert memory["lastResult"]["error"]["name"] == "MemoryLimitError"

    # Incremental allocation / GC pressure can exceed the Worker watchdog before QuickJS OOM;
    # either bounded outcome is accepted and the next run must recover.
    t0 = time.time()
    pressure = run_code(page, "let a = []; while (true) a.push(new Array(100000).fill(1));", timeout=6)
    pressure_elapsed = time.time() - t0
    assert pressure["lastStatus"] in ("memory", "timeout"), pressure["lastResult"]
    assert pressure["lastResult"]["error"]["name"] in ("MemoryLimitError", "WorkerWatchdogError")
    assert pressure_elapsed < 5.0, pressure_elapsed
    recovered_after_pressure = run_code(page, "console.log('after-pressure');")
    assert recovered_after_pressure["lastStatus"] == "ok"
    assert console_text(recovered_after_pressure["lastResult"])[0] == [("string", "after-pressure")]

    # Output spam hits console entry/total bounds; response remains bounded.
    output = run_code(page, "for (let i = 0; i < 10000; i++) console.log('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');")
    assert output["lastStatus"] == "output_limit", output["lastResult"]
    assert output["lastResult"]["error"]["name"] == "OutputLimitError"
    entries = output["lastResult"]["console"]
    assert len(entries) <= 100
    assert sum(len(arg["value"]) for entry in entries for arg in entry["args"] if isinstance(arg["value"], str)) <= 12100
    assert len(page.locator("#consoleOutput li").all()) <= 100

    # Long single console string is truncated per argument.
    truncated = run_code(page, "console.log('y'.repeat(2000));")
    assert truncated["lastStatus"] == "ok"
    assert len(truncated["lastResult"]["console"][0]["args"][0]["value"]) == 500

    # Asynchronous microtask chain is bounded; a normal microtask still runs.
    micro = run_code(page, "let p = Promise.resolve(); for (let i = 0; i < 5000; i++) p = p.then(() => {});")
    assert micro["lastStatus"] == "microtask_limit", micro["lastResult"]
    assert micro["lastResult"]["error"]["name"] == "MicrotaskLimitError"
    micro_ok = run_code(page, "Promise.resolve().then(() => console.log('micro-ok'));")
    assert micro_ok["lastStatus"] == "ok"
    assert console_text(micro_ok["lastResult"])[0] == [("string", "micro-ok")]

    # Virtual DOM operation counter limit.
    dom_limit = run_code(page, "const el = document.querySelector('#status'); for (let i = 0; i < 400; i++) el.textContent = 'x' + i;")
    assert dom_limit["lastStatus"] == "dom_limit", dom_limit["lastResult"]
    assert dom_limit["lastResult"]["error"]["name"] == "DomLimitError"

    # Repeated normal runs after all limit tests work and stay fresh.
    for index in range(6):
        run = run_code(page, f"console.log('repeat', {index}, document.querySelector('#status').textContent);")
        assert run["lastStatus"] == "ok"
        assert console_text(run["lastResult"])[0] == [("string", "repeat"), ("number", index), ("string", "Cart: 0 items")]
    assert page.poc_errors == []


def test_performance_measurements(page, browser_engine, poc_servers):
    engine_name, _browser = browser_engine
    st = state(page)
    metrics = runner_frame(page, poc_servers).evaluate("window.__pocRunnerMetrics.snapshot()")
    # Warm-up and repeated default-script runs in the same Worker (new runtime each run).
    default_code = page.input_value("#codeInput")
    run_code(page, default_code)
    warm_samples = []
    for _ in range(5):
        before_count = command_count(page)
        run_code(page, default_code)
        cmd = state(page)["metrics"]["commands"][-1]
        warm_samples.append({"roundtripMs": cmd["roundtripMs"], "executeMs": cmd["executeMs"], "workerTotalMs": cmd["totalMs"]})
    # Stop during an infinite loop -> Worker restart timing (measured by next run roundtrip).
    page.fill("#codeInput", "while(true){}")
    page.click("#runButton")
    wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    page.click("#stopButton")
    wait_for(page, "window.__pocTest.getState().busy === false && window.__pocTest.getState().lastStatus === 'stopped'", timeout=5)
    post_restart = run_code(page, "console.log('restart-ok');")
    assert post_restart["lastStatus"] == "ok"
    restart_command = post_restart["metrics"]["commands"][-1]
    post_metrics = runner_frame(page, poc_servers).evaluate("window.__pocRunnerMetrics.snapshot()")
    record = {
        "engine": engine_name,
        "handshakeMs": st["handshakeMs"],
        "firstWorkerReadyMs": metrics["firstWorkerReadyMs"],
        "lastRestartReadyMs": post_metrics["lastRestartReadyMs"],
        "warmRunSamples": warm_samples,
        "restartFirstRunRoundtripMs": restart_command["roundtripMs"],
        "workerRestartCount": post_metrics["workerRestartCount"],
        "vendoredBytes": json.loads((POC_DIR / "runner" / "vendor" / "quickjs" / "manifest.json").read_text())["totalVendoredBytes"],
    }
    assert 0 <= record["handshakeMs"] < 15000
    assert record["firstWorkerReadyMs"] is not None and record["firstWorkerReadyMs"] >= 0
    assert all(0 <= sample["executeMs"] < 1000 for sample in warm_samples)
    assert all(0 <= sample["roundtripMs"] < 3000 for sample in warm_samples)
    print("POC_METRICS " + json.dumps(record, sort_keys=True))
    metrics_path = os.environ.get("POC_METRICS_PATH")
    if metrics_path:
        with open(metrics_path, "a", encoding="utf-8") as handle:
            handle.write(json.dumps(record, sort_keys=True) + "\n")
    assert page.poc_errors == []


def test_no_unexpected_errors_and_clean_preview_sandbox_after_scenarios(page, poc_servers):
    # Final sanity: default demo, malicious payload, error and recovery leave no page errors.
    run_code(page, page.input_value("#codeInput"))
    trigger_click(page)
    run_code(page, "undefinedFunction();")
    recovered = run_code(page, "console.log('clean');")
    assert recovered["lastStatus"] == "ok"
    assert page.locator("#previewFrame").get_attribute("sandbox") == ""
    assert page.locator("#runnerFrame").get_attribute("sandbox") == "allow-scripts allow-same-origin"
    # All observed network requests stayed on the two local origins/static assets.
    host = poc_servers["host"]
    runner = poc_servers["runner"]
    for url in page.poc_requests:
        assert url.startswith(host + "/") or url.startswith(runner + "/"), url
        if url.startswith(runner):
            path = url[len(runner):].split("?")[0]
            assert path in {
                "/", "/runner.js", "/worker.js", "/config.json", "/shared/protocol.mjs", "/shared/js-subset.mjs", "/guest-bootstrap.mjs",
                # atlas-js-forms@1 (ATLAS Module 4)
                "/shared/forms-protocol.mjs", "/forms-runtime.mjs", "/forms-dom.mjs", "/forms-guest.mjs",
                "/virtual-dom.mjs", "/vendor/quickjs/quickjs-core.mjs", "/vendor/quickjs/quickjs-release-sync.mjs",
                "/vendor/quickjs/chunk-TAV5CUKK.mjs", "/vendor/quickjs/chunk-V2S4ZYJR.mjs",
                "/vendor/quickjs/quickjs-ffi-types.mjs", "/vendor/quickjs/emscripten-module.browser.mjs",
                "/vendor/quickjs/ffi.mjs", "/vendor/quickjs/module-ES6BEMUI.mjs", "/vendor/quickjs/emscripten-module.wasm",
            }, path
    assert page.poc_errors == []
