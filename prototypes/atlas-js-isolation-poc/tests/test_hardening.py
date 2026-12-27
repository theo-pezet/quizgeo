"""ATLAS JS ISOLATION HARDENING 01 — deterministic hardening tests.

Covers JS-001 (falsy exceptions / Promise rejections), JS-002 (bounded error
diagnostics, no generic object traversal), JS-003 (replay / duplicate ids /
late results / reload / bounded histories) and a targeted bridge / virtual DOM
/ serialization robustness campaign. Prototype only, synthetic markers only.
"""
from __future__ import annotations

import json
import pathlib
import sys
import time

import pytest
from playwright.sync_api import sync_playwright

TESTS_DIR = pathlib.Path(__file__).resolve().parent
POC_DIR = TESTS_DIR.parent
for entry in (str(TESTS_DIR), str(POC_DIR)):
    if entry not in sys.path:
        sys.path.insert(0, entry)
import serve  # noqa: E402
import poc_support as S  # noqa: E402


@pytest.fixture(scope="session")
def poc_servers():
    host_origin, runner_origin, servers = serve.start(0, 0)
    yield {"host": host_origin, "runner": runner_origin}
    serve.stop(servers)


@pytest.fixture(scope="session", params=S.BROWSERS, ids=S.BROWSERS)
def browser_engine(request, playwright_instance):
    name = request.param
    kind = getattr(playwright_instance, name)
    kwargs = {}
    if name == "chromium":
        kwargs["args"] = ["--no-sandbox"]
    browser = kind.launch(**kwargs)
    yield name, browser
    browser.close()


@pytest.fixture
def page(browser_engine, poc_servers):
    engine_name, browser = browser_engine
    context = browser.new_context(accept_downloads=True)
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    requests = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.poc_engine = engine_name
    page.poc_errors = errors
    page.poc_requests = requests
    page.goto(poc_servers["host"] + "/?test=1")
    S.wait_for(page, "window.__pocTest && window.__pocTest.getState().connected === true", timeout=20)
    yield page
    context.close()


FALSY_CASES = [
    ("zero", "0", "number value: 0"),
    ("false", "false", "boolean value: false"),
    ("empty-string", "''", 'string value: ""'),
    ("undefined", "undefined", "undefined value"),
    ("null", "null", "null value"),
    ("nan", "NaN", "number value: NaN"),
]


def test_js001_falsy_exceptions_initial_and_event_callbacks(page):
    max_error_chars = S.state(page)["connectedInfo"]["limits"]["maxErrorChars"]
    # Initial execution: every falsy thrown value must be an error, never ok.
    for label, literal, fragment in FALSY_CASES:
        st = S.run_code(page, f"console.log('before-{label}'); throw {literal};")
        assert st["lastStatus"] == "error", (label, st["lastResult"])
        result = st["lastResult"]
        assert result["kind"] == "run" and result["status"] == "error"
        err = result["error"]
        assert err is not None and err["name"] == "UncaughtValueError", (label, err)
        assert fragment in err["message"], (label, err)
        assert len(err["message"]) <= max_error_chars, (label, len(err["message"]))
        assert st["sessionRunId"] is None
        # Console output emitted before the throw is preserved (proof execution got there).
        assert S.console_text(result)[0] == [("string", f"before-{label}")]
        assert "UncaughtValueError" in page.inner_text("#errorLine")
        assert "Execution error" in page.inner_text("#statusLine")
        # A fresh Run after the falsy throw succeeds in a clean runtime/DOM.
        rec = S.run_code(page, "console.log('sync-recovered', document.querySelector('#status').textContent);")
        assert rec["lastStatus"] == "ok", rec["lastResult"]
        assert S.console_text(rec["lastResult"])[0] == [("string", "sync-recovered"), ("string", "Cart: 0 items")]

    # Event callback: the same falsy exceptions thrown from a click listener.
    for label, literal, fragment in FALSY_CASES:
        installed = S.run_code(
            page,
            "const b = document.querySelector('#add-button'); "
            f"b.addEventListener('click', function () {{ throw {literal}; }}); "
            "console.log('listener-installed');",
        )
        assert installed["lastStatus"] == "ok", (label, installed["lastResult"])
        ev = S.trigger_click(page)
        assert ev["lastStatus"] == "error", (label, ev["lastResult"])
        result = ev["lastResult"]
        assert result["kind"] == "event" and result["status"] == "error"
        err = result["error"]
        assert err is not None and err["name"] == "UncaughtValueError", (label, err)
        assert fragment in err["message"], (label, err)
        assert len(err["message"]) <= max_error_chars
        assert ev["sessionRunId"] is None
        # After an event error the session is disposed; next Run is unaffected.
        rec = S.run_code(page, "console.log('event-recovered');")
        assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "event-recovered")]

    # Voluntarily caught exceptions remain successful (caught vs uncaught distinction).
    caught = S.run_code(
        page,
        """const out = [];
try { throw 0; } catch (e) { out.push('n', e); }
try { throw false; } catch (e) { out.push('b', e); }
try { throw ''; } catch (e) { out.push('s', e); }
try { throw undefined; } catch (e) { out.push('u', e); }
try { throw null; } catch (e) { out.push('l', e); }
try { throw NaN; } catch (e) { out.push('x', e); }
console.log.apply(null, out);""",
    )
    assert caught["lastStatus"] == "ok", caught["lastResult"]
    args = S.console_text(caught["lastResult"])[0]
    assert args == [
        ("string", "n"), ("number", 0), ("string", "b"), ("boolean", False), ("string", "s"), ("string", ""),
        ("string", "u"), ("undefined", None), ("string", "l"), ("null", None), ("string", "x"), ("number", "NaN"),
    ]
    assert page.poc_errors == []


def test_js001_promise_rejections_handled_unhandled_and_caught(page):
    max_error_chars = S.state(page)["connectedInfo"]["limits"]["maxErrorChars"]
    unhandled_cases = [
        ("reject-0", "Promise.reject(0);", "number value: 0"),
        ("reject-false", "Promise.reject(false);", "boolean value: false"),
        ("reject-empty", "Promise.reject('');", 'string value: ""'),
        ("reject-undefined", "Promise.reject(undefined);", "undefined value"),
        ("reject-null", "Promise.reject(null);", "null value"),
        ("reject-nan", "Promise.reject(NaN);", "number value: NaN"),
        ("reject-error", "Promise.reject(new Error('async boom'));", "Error: async boom"),
        ("then-throw-false", "Promise.resolve().then(function () { throw false; });", "boolean value: false"),
        ("executor-reject-0", "new Promise(function (resolve, reject) { reject(0); });", "number value: 0"),
        ("chained-derived-unhandled", "var p = Promise.resolve().then(function () { throw 0; }); p.then(function () {});", "number value: 0"),
        ("async-then-derived", "(async function () { throw 0; })().then(function () {});", "number value: 0"),
    ]
    for label, code, fragment in unhandled_cases:
        st = S.run_code(page, code)
        assert st["lastStatus"] == "error", (label, st["lastResult"])
        result = st["lastResult"]
        assert result["kind"] == "run" and result["status"] == "error", label
        err = result["error"]
        assert err is not None and err["name"] == "UnhandledRejectionError", (label, err)
        assert "Unhandled promise rejection" in err["message"], (label, err)
        assert fragment in err["message"], (label, err)
        assert len(err["message"]) <= max_error_chars
        assert st["sessionRunId"] is None
        rec = S.run_code(page, "console.log('async-recovery-ok');")
        assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "async-recovery-ok")]

    # Handled rejections must stay successful, without false "unhandled" errors.
    caught_cases = [
        ("catch-0", "Promise.reject(0).catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("number", 0)]),
        ("then-reject-false", "Promise.reject(false).then(null, function (e) { console.log('caught', e); });",
         [("string", "caught"), ("boolean", False)]),
        ("then-throw-caught", "Promise.resolve().then(function () { throw 0; }).catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("number", 0)]),
        ("executor-caught-null", "new Promise(function (resolve, reject) { reject(null); }).catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("null", None)]),
        ("all-caught", "Promise.all([Promise.reject(0)]).catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("number", 0)]),
        ("race-caught", "Promise.race([Promise.reject(false), new Promise(function () {})]).catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("boolean", False)]),
        ("late-catch-same-session", "var p = Promise.reject(0); p.catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("number", 0)]),
        ("await-caught", "(async function () { try { await Promise.reject(0); } catch (e) { console.log('caught', e); } })();",
         [("string", "caught"), ("number", 0)]),
        ("async-fn-catch", "(async function () { throw false; })().catch(function (e) { console.log('caught', e); });",
         [("string", "caught"), ("boolean", False)]),
    ]
    for label, code, expected in caught_cases:
        st = S.run_code(page, code)
        assert st["lastStatus"] == "ok", (label, st["lastResult"])
        assert st["lastResult"]["error"] is None
        entries = S.console_text(st["lastResult"])
        assert entries == [expected], (label, entries)

    # Promise facade sanity: standard Promise semantics still work.
    sanity = S.run_code(
        page,
        "console.log(Promise.resolve(7) instanceof Promise, new Promise(function (r) { r(3); }) instanceof Promise); "
        "var p1 = Promise.resolve(1); console.log('identity', Promise.resolve(p1) === p1); "
        "p1.then(function (v) { console.log('v', v); }); "
        "Promise.all([Promise.resolve(1), Promise.resolve(2)]).then(function (v) { console.log('all', v[0], v[1]); });",
    )
    assert sanity["lastStatus"] == "ok", sanity["lastResult"]
    assert S.console_text(sanity["lastResult"]) == [
        [("boolean", True), ("boolean", True)],
        [("string", "identity"), ("boolean", True)],
        [("string", "v"), ("number", 1)],
        [("string", "all"), ("number", 1), ("number", 2)],
    ]

    # Rejections created inside a click callback follow the same rules.
    ok_handler = S.run_code(
        page,
        "const b = document.querySelector('#add-button'); "
        "b.addEventListener('click', function () { Promise.reject(0).catch(function (e) { console.log('caught', e); }); }); "
        "console.log('handler-installed');",
    )
    assert ok_handler["lastStatus"] == "ok"
    ok_click = S.trigger_click(page)
    assert ok_click["lastStatus"] == "ok", ok_click["lastResult"]
    assert S.console_text(ok_click["lastResult"]) == [[("string", "caught"), ("number", 0)]]

    bad_handler = S.run_code(
        page,
        "const b = document.querySelector('#add-button'); "
        "b.addEventListener('click', function () { Promise.reject(false); }); "
        "console.log('handler-installed');",
    )
    assert bad_handler["lastStatus"] == "ok"
    bad_click = S.trigger_click(page)
    assert bad_click["lastStatus"] == "error", bad_click["lastResult"]
    err = bad_click["lastResult"]["error"]
    assert bad_click["lastResult"]["kind"] == "event"
    assert err["name"] == "UnhandledRejectionError" and "boolean value: false" in err["message"]
    assert bad_click["sessionRunId"] is None
    rec = S.run_code(page, "console.log('post-async-event-recovery');")
    assert rec["lastStatus"] == "ok"
    assert page.poc_errors == []


def test_js002_diagnostics_bounded_and_no_generic_object_traversal(page):
    limits = S.state(page)["connectedInfo"]["limits"]
    max_error_chars = limits["maxErrorChars"]

    # Getters on all diagnostic keys: never invoked, generic bounded fallback.
    getter = S.run_code(
        page,
        """const e = new Error('orig');
Object.defineProperty(e, 'name', { get: function () { console.log('getter-ran'); return 'Evil'; } });
Object.defineProperty(e, 'message', { get: function () { console.log('getter-ran'); return 'EVIL'; } });
Object.defineProperty(e, 'stack', { get: function () { console.log('getter-ran'); return 'learner.js:99:99'; } });
throw e;""",
    )
    assert getter["lastStatus"] == "error" and getter["lastResult"]["kind"] == "run"
    assert getter["lastResult"]["console"] == [], getter["lastResult"]["console"]
    err = getter["lastResult"]["error"]
    assert err["name"] == "UncaughtValueError" and "EVIL" not in err["message"] and err["line"] is None
    assert len(err["message"]) <= max_error_chars

    # A single accessor on message with normal own stack/name from Error prototype.
    partial_getter = S.run_code(
        page,
        "const e = new Error('orig'); Object.defineProperty(e, 'message', { get: function () { console.log('getter-ran'); return 'EVIL'; } }); throw e;",
    )
    assert partial_getter["lastStatus"] == "error"
    assert partial_getter["lastResult"]["console"] == []
    assert partial_getter["lastResult"]["error"]["name"] == "Error"
    assert "EVIL" not in partial_getter["lastResult"]["error"]["message"]

    # Custom toJSON / toString / valueOf must not be called by diagnostics.
    custom_methods = S.run_code(
        page,
        """const e = new Error('orig');
e.toJSON = function () { console.log('tojson-ran'); return { name: 'JSON', message: 'evil' }; };
e.toString = function () { console.log('toString-ran'); return 'evil'; };
e.valueOf = function () { console.log('valueOf-ran'); return 'evil'; };
throw e;""",
    )
    assert custom_methods["lastStatus"] == "error"
    assert custom_methods["lastResult"]["console"] == []
    err = custom_methods["lastResult"]["error"]
    assert err["name"] == "Error" and "orig" in err["message"] and "evil" not in err["message"]

    # Proxy: only the three fixed descriptor probes may run; no get/ownKeys traps.
    proxy = S.run_code(
        page,
        """const p = new Proxy({}, {
  get: function () { console.log('trap-get'); return 'G'; },
  ownKeys: function () { console.log('trap-ownKeys'); return ['name', 'message', 'stack']; },
  getOwnPropertyDescriptor: function () { console.log('trap-gopd'); return { value: 'V', enumerable: true, configurable: true }; }
});
throw p;""",
    )
    assert proxy["lastStatus"] == "error"
    proxy_entries = S.console_text(proxy["lastResult"])
    assert len(proxy_entries) <= 3, proxy_entries
    assert all(entry == [("string", "trap-gopd")] for entry in proxy_entries), proxy_entries
    assert proxy["lastResult"]["error"]["name"] == "V"

    # Proxy whose descriptor trap loops: inspection is aborted by its bounded budget,
    # never a success and never an uncontrolled host wait.
    t0 = time.time()
    looping_proxy = S.run_code(
        page,
        "const p = new Proxy({}, { getOwnPropertyDescriptor: function () { console.log('loop-trap'); while (true) {} } }); throw p;",
        timeout=4.0,
    )
    looping_elapsed = time.time() - t0
    assert looping_proxy["lastStatus"] == "error", looping_proxy["lastResult"]
    err = looping_proxy["lastResult"]["error"]
    assert err["name"] == "UncaughtValueError" and "diagnostic budget" in err["message"]
    assert len(err["message"]) <= max_error_chars
    assert looping_elapsed < 2.0, looping_elapsed

    # Proxy whose descriptor trap throws a falsy value must still be a non-success error.
    proxy_throws_falsy = S.run_code(
        page,
        "const p = new Proxy({}, { getOwnPropertyDescriptor: function () { throw 0; } }); throw p;",
    )
    assert proxy_throws_falsy["lastStatus"] == "error", proxy_throws_falsy["lastResult"]
    assert proxy_throws_falsy["lastResult"]["error"]["name"] == "UncaughtValueError"

    # Circular and large objects: own fixed fields only, never graph traversal.
    circular = S.run_code(
        page,
        "const e = { name: 'Circ', message: 'm', stack: 'learner.js:1:1' }; e.self = e; throw e;",
    )
    assert circular["lastStatus"] == "error"
    assert circular["lastResult"]["error"]["name"] == "Circ" and circular["lastResult"]["error"]["line"] == 1

    large = S.run_code(
        page,
        "const a = []; for (let i = 0; i < 15000; i++) a.push({ i: i, s: 'x'.repeat(50) }); a.self = a; throw a;",
    )
    assert large["lastStatus"] == "error"
    err = large["lastResult"]["error"]
    assert err["name"] == "UncaughtValueError" and len(err["message"]) <= max_error_chars
    assert large["lastResult"]["timings"]["executeMs"] < 1000, large["lastResult"]["timings"]

    # Huge Unicode strings (primitive and Error message/name) stay bounded.
    unicode_primitive = S.run_code(page, "throw '\u00e9\U0001F600'.repeat(100000);")
    assert unicode_primitive["lastStatus"] == "error"
    err = unicode_primitive["lastResult"]["error"]
    assert err["name"] == "UncaughtValueError" and len(err["message"]) <= max_error_chars
    unicode_error = S.run_code(
        page,
        "const e = new Error('\u00e9\U0001F600'.repeat(100000)); e.name = '\U0001F600'.repeat(5000); throw e;",
    )
    assert unicode_error["lastStatus"] == "error"
    err = unicode_error["lastResult"]["error"]
    assert len(err["name"]) <= 80 and len(err["message"]) <= max_error_chars

    # Polluted prototypes: inherited spoofed fields are ignored (own data only).
    polluted = S.run_code(
        page,
        "Object.prototype.name = 'ProtoName'; Object.prototype.message = 'proto msg'; Object.prototype.stack = 'learner.js:9:9'; throw {};",
    )
    assert polluted["lastStatus"] == "error"
    err = polluted["lastResult"]["error"]
    assert err["name"] == "UncaughtValueError" and "ProtoName" not in err["message"] and err["line"] is None
    error_proto = S.run_code(page, "Error.prototype.name = 'FakeError'; throw new Error('real');")
    assert error_proto["lastStatus"] == "error"
    assert error_proto["lastResult"]["error"]["name"] == "Error" and "real" in error_proto["lastResult"]["error"]["message"]

    # Memory-pressure exceptions remain bounded and never become successes.
    oom = S.run_code(page, "new Array(5000000).fill(1); throw 0;")
    assert oom["lastStatus"] == "memory" and oom["lastResult"]["error"]["name"] == "MemoryLimitError"
    rec = S.run_code(page, "console.log('after-js002');")
    assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "after-js002")]
    assert page.poc_errors == []


def test_js002_handle_disposal_and_worker_restart_boundaries(page, poc_servers):
    before = S.runner_metrics(page, poc_servers)
    categories = [
        ("success", "console.log('ok');", "ok"),
        ("falsy-throw", "throw 0;", "error"),
        ("error-object", "const e = new Error('m'); e.toJSON = function () { return {}; }; throw e;", "error"),
        ("unhandled-rejection", "Promise.reject(false);", "error"),
        ("then-throw", "Promise.resolve().then(function () { throw null; });", "error"),
        ("getter-error", "const e = new Error('orig'); Object.defineProperty(e, 'message', { get: function () { return 'x'; } }); throw e;", "error"),
        ("proxy-error", "throw new Proxy({}, { getOwnPropertyDescriptor: function () { throw 0; } });", "error"),
        ("looping-proxy-inspection", "const p = new Proxy({}, { getOwnPropertyDescriptor: function () { while (true) {} } }); throw p;", "error"),
        ("listener-install", "const b = document.querySelector('#add-button'); b.addEventListener('click', function () { console.log('ev'); }); console.log('installed');", "ok"),
    ]
    # Two full cycles exercise success/error/inspection cleanup in a fresh runtime each time.
    for cycle in range(2):
        for label, code, expected in categories:
            st = S.run_code(page, code, timeout=6.0)
            assert st["lastStatus"] == expected, (cycle, label, st["lastResult"])
    after = S.runner_metrics(page, poc_servers)
    assert after["workerPresent"] is True
    assert after["workerRestartCount"] == before["workerRestartCount"], (before, after)
    assert after["workerGeneration"] == before["workerGeneration"], (before, after)
    # Cleanup after an event-callback error as well (session disposal path).
    installed = S.run_code(
        page,
        "const b = document.querySelector('#add-button'); b.addEventListener('click', function () { throw 0; }); console.log('installed');",
    )
    assert installed["lastStatus"] == "ok"
    ev = S.trigger_click(page)
    assert ev["lastStatus"] == "error" and ev["lastResult"]["error"]["name"] == "UncaughtValueError"
    after_event = S.runner_metrics(page, poc_servers)
    assert after_event["workerRestartCount"] == before["workerRestartCount"]
    assert after_event["workerPresent"] is True
    rec = S.run_code(page, "console.log('after-disposal-cycle');")
    assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "after-disposal-cycle")]
    assert page.poc_errors == []


def test_js003_replay_duplicate_events_and_late_results(page, poc_servers):
    limits = S.state(page)["connectedInfo"]["limits"]
    installed = S.run_code(
        page,
        "const b = document.querySelector('#add-button'); const s = document.querySelector('#status'); let n = 0; "
        "b.addEventListener('click', function () { n += 1; s.textContent = 'N=' + n; }); console.log('installed');",
    )
    assert installed["lastStatus"] == "ok"
    run_id = installed["lastResult"]["id"]

    # First accepted event id.
    first = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-dup-1", "eventType": "click", "targetId": "add-button"}
    )
    assert first["lastStatus"] == "ok" and S.by_id(first, "status")["text"] == "N=1"
    # Replaying the same event id is rejected and must not mutate the virtual DOM a second time.
    dup = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-dup-1", "eventType": "click", "targetId": "add-button"},
        expect="rejected",
    )
    assert dup["rejections"][-1] == {"id": "ev-dup-1", "reason": "duplicate-event-id"}
    assert dup["lastResult"]["id"] == "ev-dup-1" and S.by_id(dup, "status")["text"] == "N=1"
    assert dup["sessionRunId"] == run_id, "duplicate event rejection must not corrupt the active session"
    # A new event id advances the counter by exactly one (proof the duplicate did not run).
    second = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-dup-2", "eventType": "click", "targetId": "add-button"}
    )
    assert second["lastStatus"] == "ok" and S.by_id(second, "status")["text"] == "N=2"
    # Replaying the run id is rejected; the active session still works with a fresh event id.
    dup_run = S.send_raw_command(page, {"v": 1, "type": "run", "id": run_id, "code": "1"}, expect="rejected")
    assert dup_run["rejections"][-1]["reason"] == "duplicate-run-id"
    third = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-dup-3", "eventType": "click", "targetId": "add-button"}
    )
    assert third["lastStatus"] == "ok" and S.by_id(third, "status")["text"] == "N=3"

    # New session: stale event from old session rejected; id history is global per Runner document.
    next_run = S.run_code(page, "console.log('second-session');")
    assert next_run["lastStatus"] == "ok"
    new_run_id = next_run["lastResult"]["id"]
    assert new_run_id != run_id
    stale = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-stale-new-id", "eventType": "click", "targetId": "add-button"},
        expect="rejected",
    )
    assert stale["rejections"][-1]["reason"] == "stale-run"
    dup_old = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": run_id, "id": "ev-dup-1", "eventType": "click", "targetId": "add-button"},
        expect="rejected",
    )
    assert dup_old["rejections"][-1]["reason"] == "duplicate-event-id"
    dup_cross_session = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": new_run_id, "id": "ev-dup-1", "eventType": "click", "targetId": "add-button"},
        expect="rejected",
    )
    assert dup_cross_session["rejections"][-1]["reason"] == "duplicate-event-id"

    # Late / stale worker results after Stop:
    ok_send = page.evaluate(
        "() => window.__pocTest.sendRawCommand({v:1, type:'run', id:'run-stop-late', code:'while (true) {}'})"
    )
    assert ok_send is True
    S.wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    deadline = time.time() + 3.0
    while time.time() < deadline:
        if S.runner_metrics(page, poc_servers)["activeCommandId"] == "run-stop-late":
            break
        time.sleep(0.02)
    pre_stop_metrics = S.runner_metrics(page, poc_servers)
    assert pre_stop_metrics["activeCommandId"] == "run-stop-late"
    old_generation = pre_stop_metrics["workerGeneration"]
    page.click("#stopButton")
    S.wait_for(
        page,
        "window.__pocTest.getState().busy === false && window.__pocTest.getState().lastStatus === 'stopped' && window.__pocTest.getState().sessionRunId === null",
        timeout=5,
    )
    stopped = S.state(page)
    assert stopped["lastResult"]["id"] == "run-stop-late" and stopped["lastResult"]["error"]["name"] == "StoppedError"
    post_stop_metrics = S.runner_metrics(page, poc_servers)
    assert post_stop_metrics["workerGeneration"] > old_generation
    assert post_stop_metrics["workerRestartCount"] >= pre_stop_metrics["workerRestartCount"] + 1
    stale_generation = old_generation
    current_generation = post_stop_metrics["workerGeneration"]
    messages_after_stop = stopped["messagesReceived"]
    results_after_stop = stopped["totalResults"]

    # Host ignores a late result for the stopped command.
    late_payload = {
        "v": 1, "type": "result", "id": "run-stop-late", "kind": "run", "status": "ok", "console": [],
        "snapshotHtml": None, "elements": None, "error": None, "timings": {"executeMs": 0, "totalMs": 0},
    }
    injected_host = page.evaluate("(d) => window.__pocTest.injectPortMessage(d)", late_payload)
    assert injected_host["lastResult"]["status"] == "stopped"
    assert injected_host["totalResults"] == results_after_stop
    assert injected_host["messagesReceived"] == messages_after_stop + 1
    assert injected_host["busy"] is False and injected_host["pendingId"] is None
    messages_after_host_inject = injected_host["messagesReceived"]

    # Runner rejects results claiming to come from an old Worker generation, and
    # ignores unsolicited results from the current generation when no command is active.
    hook_result = S.runner_frame(page, poc_servers).evaluate(
        "([data, oldGen, currentGen]) => { window.__pocRunnerTest.injectWorkerResult(data, oldGen); "
        "window.__pocRunnerTest.injectWorkerResult(data, currentGen); return window.__pocRunnerMetrics.snapshot(); }",
        [late_payload, stale_generation, current_generation],
    )
    time.sleep(0.25)
    after_inject = S.state(page)
    assert after_inject["totalResults"] == results_after_stop
    assert after_inject["messagesReceived"] == messages_after_host_inject
    assert after_inject["lastResult"]["status"] == "stopped"
    assert after_inject["busy"] is False
    assert hook_result["workerGeneration"] == current_generation
    assert S.state(page)["runnerReloadCount"] == 0
    assert limits["maxRunIdHistory"] == 128 and limits["maxEventIdHistory"] == 128

    # Recovery after Stop and stale-result injection.
    rec = S.run_code(page, "console.log('after-stop-late'); document.querySelector('#status').textContent = 'recovered';")
    assert rec["lastStatus"] == "ok" and S.by_id(rec, "status")["text"] == "recovered"
    assert page.poc_errors == []


def test_js003_history_saturation_expiry_and_diagnostic_bounds(page, poc_servers):
    limits = S.state(page)["connectedInfo"]["limits"]
    run_limit = limits["maxRunIdHistory"]
    event_limit = limits["maxEventIdHistory"]
    reject_limit = limits["maxRejectionsHistory"]
    assert 1 <= run_limit <= 512 and 1 <= event_limit <= 512 and 1 <= reject_limit <= 100

    # Saturate the run-id history with real accepted runs (deterministic raw commands).
    run_ids = [f"hrun-{i}" for i in range(run_limit)]
    t0 = time.time()
    for run_id in run_ids:
        st = S.send_raw_command(page, {"v": 1, "type": "run", "id": run_id, "code": "1"}, timeout=8.0)
        assert st["lastStatus"] == "ok" and st["lastResult"]["id"] == run_id, (run_id, st["lastResult"])
    metrics = S.runner_metrics(page, poc_servers)
    assert metrics["runIdHistorySize"] == run_limit
    # The most recent and oldest (still present at exact saturation) ids are rejected.
    for probe_id in (run_ids[-1], run_ids[0]):
        st = S.send_raw_command(page, {"v": 1, "type": "run", "id": probe_id, "code": "1"}, expect="rejected")
        assert st["rejections"][-1] == {"id": probe_id, "reason": "duplicate-run-id"}
    # A new accepted run evicts the oldest id; reusing it is then accepted (bounded window).
    extra = S.send_raw_command(page, {"v": 1, "type": "run", "id": "hrun-extra", "code": "1"})
    assert extra["lastStatus"] == "ok" and extra["lastResult"]["id"] == "hrun-extra"
    assert S.runner_metrics(page, poc_servers)["runIdHistorySize"] == run_limit
    expired = S.send_raw_command(page, {"v": 1, "type": "run", "id": run_ids[0], "code": "1"})
    assert expired["lastStatus"] == "ok" and expired["lastResult"]["id"] == run_ids[0]
    assert S.runner_metrics(page, poc_servers)["runIdHistorySize"] == run_limit
    runs_elapsed = time.time() - t0

    # Saturate the event-id history on a session with a real listener.
    installed = S.run_code(
        page,
        "const b = document.querySelector('#add-button'); const s = document.querySelector('#status'); let n = 0; "
        "b.addEventListener('click', function () { n += 1; s.textContent = 'N=' + n; }); console.log('installed');",
    )
    assert installed["lastStatus"] == "ok"
    session_run_id = installed["lastResult"]["id"]
    t1 = time.time()
    event_ids = [f"hev-{i}" for i in range(event_limit)]
    for index, event_id in enumerate(event_ids):
        st = S.send_raw_command(
            page, {"v": 1, "type": "event", "runId": session_run_id, "id": event_id, "eventType": "click", "targetId": "add-button"},
            timeout=8.0,
        )
        assert st["lastStatus"] == "ok" and S.by_id(st, "status")["text"] == f"N={index + 1}", (event_id, st["lastResult"])
    metrics = S.runner_metrics(page, poc_servers)
    assert metrics["eventIdHistorySize"] == event_limit
    dup_event = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": session_run_id, "id": event_ids[0], "eventType": "click", "targetId": "add-button"},
        expect="rejected",
    )
    assert dup_event["rejections"][-1] == {"id": event_ids[0], "reason": "duplicate-event-id"}
    # DOM must still show N=128 (the rejected replay produced no mutation).
    assert S.by_id(dup_event, "status")["text"] == f"N={event_limit}"
    extra_event = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": session_run_id, "id": "hev-extra", "eventType": "click", "targetId": "add-button"},
    )
    assert S.by_id(extra_event, "status")["text"] == f"N={event_limit + 1}"
    assert S.runner_metrics(page, poc_servers)["eventIdHistorySize"] == event_limit
    expired_event = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": session_run_id, "id": event_ids[0], "eventType": "click", "targetId": "add-button"},
    )
    assert expired_event["lastStatus"] == "ok" and S.by_id(expired_event, "status")["text"] == f"N={event_limit + 2}"
    assert S.runner_metrics(page, poc_servers)["eventIdHistorySize"] == event_limit
    events_elapsed = time.time() - t1

    # Diagnostic histories and message handling stay bounded under a burst of invalid messages.
    before = S.state(page)
    page.evaluate("() => { for (let i = 0; i < 80; i++) window.__pocTest.sendRawPort('malformed-' + i); }")
    S.wait_for(page, "window.__pocTest.getState().busy === false && window.__pocTest.getState().totalRejections >= " + str(before["totalRejections"] + 80), timeout=8)
    burst = S.state(page)
    assert len(burst["rejections"]) == reject_limit
    assert burst["totalRejections"] >= before["totalRejections"] + 80
    assert len(burst["protocolEvents"]) <= 50
    assert len(burst["metrics"]["commands"]) <= 100
    assert burst["messagesReceived"] >= before["messagesReceived"] + 80
    runner_after_burst = S.runner_metrics(page, poc_servers)
    assert runner_after_burst["totalRejections"] >= 80
    assert runner_after_burst["lastRejectReason"] == "malformed-message"
    assert runner_after_burst["runIdHistorySize"] <= run_limit and runner_after_burst["eventIdHistorySize"] <= event_limit
    # Runner and host still healthy after saturation bursts.
    rec = S.run_code(page, "console.log('after-history-burst');")
    assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "after-history-burst")]
    print(
        "HARDENING_HISTORY "
        + json.dumps({"limit": run_limit, "runs": len(run_ids), "runsElapsedSec": round(runs_elapsed, 2), "events": len(event_ids), "eventsElapsedSec": round(events_elapsed, 2)}, sort_keys=True)
    )
    assert page.poc_errors == []


def test_js003_runner_reload_reconnect_and_replay_history_reset(page, poc_servers, browser_engine):
    # Use an id before reload to prove the replay history is in-memory per Runner document.
    before = S.send_raw_command(page, {"v": 1, "type": "run", "id": "reload-old-run", "code": "console.log('pre-reload');"})
    assert before["lastStatus"] == "ok"
    assert S.runner_metrics(page, poc_servers)["runIdHistorySize"] >= 1

    page.fill("#codeInput", "while(true){}")
    page.click("#runButton")
    S.wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    deadline = time.time() + 3.0
    while time.time() < deadline:
        if S.runner_metrics(page, poc_servers)["activeCommandKind"] == "run":
            break
        time.sleep(0.02)
    reload_count_before = S.state(page)["runnerReloadCount"]
    t0 = time.time()
    page.evaluate("(() => { const frame = document.getElementById('runnerFrame'); frame.src = frame.src; })()")
    S.wait_for(
        page,
        f"window.__pocTest.getState().runnerReloadCount > {reload_count_before} && window.__pocTest.getState().connected === true && window.__pocTest.getState().portConnecting === false",
        timeout=20,
    )
    reload_elapsed = time.time() - t0
    st = S.state(page)
    assert st["busy"] is False and st["pendingId"] is None and st["sessionRunId"] is None
    assert st["lastStatus"] == "runner_error", st
    assert st["connectionError"] is None
    assert st["connected"] is True and st["connectedInfo"]["protocol"] == "atlas-js-isolation-poc@1"
    new_metrics = S.runner_metrics(page, poc_servers)
    assert new_metrics["connected"] is True and new_metrics["ownOrigin"] == poc_servers["runner"]
    assert new_metrics["hostOrigin"] == poc_servers["host"]
    # Fresh Runner document: history is reset in memory, synthetic storage stays empty.
    assert new_metrics["runIdHistorySize"] == 0 and new_metrics["eventIdHistorySize"] == 0
    rf = S.runner_frame(page, poc_servers)
    assert rf.evaluate("localStorage.length") == 0 and rf.evaluate("sessionStorage.length") == 0
    # Old id can be reused after reload because the history expired with the old document.
    reused = S.send_raw_command(page, {"v": 1, "type": "run", "id": "reload-old-run", "code": "console.log('post-reload');"})
    assert reused["lastStatus"] == "ok" and reused["lastResult"]["id"] == "reload-old-run"
    rec = S.run_code(page, "console.log('after-reload');")
    assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "after-reload")]
    print(
        "HARDENING_RELOAD "
        + json.dumps({"engine": browser_engine[0], "reloadElapsedMs": round(reload_elapsed * 1000, 1), "runnerReloadCount": st["runnerReloadCount"]}, sort_keys=True)
    )
    assert page.poc_errors == []


def test_robustness_bridge_virtual_dom_serialization_and_recovery(page, poc_servers):
    # 1) Console description never inspects object getters/toJSON.
    console_obj = S.run_code(
        page,
        "console.log({ get x() { console.log('arg-getter'); return 1; }, toJSON: function () { console.log('arg-tojson'); return 1; } });",
    )
    assert console_obj["lastStatus"] == "ok", console_obj["lastResult"]
    assert S.console_text(console_obj["lastResult"]) == [[("object", "[object]")]]

    typed = S.run_code(page, "console.log(Symbol('s'), 10n, function () {}, { a: 1 }, null, undefined);")
    assert typed["lastStatus"] == "ok", typed["lastResult"]
    assert S.console_text(typed["lastResult"]) == [[
        ("symbol", "[symbol]"), ("bigint", "[bigint]"), ("function", "[function]"), ("object", "[object]"),
        ("null", None), ("undefined", None),
    ]]

    # 2) Bridge globals stay absent; conversion errors with falsy thrown values are never successes.
    bridge_absent = S.run_code(
        page,
        "const names = ['log','query','get_text','set_text','class_op','add_listener']; "
        "console.log(names.every(function (n) { return typeof globalThis['__atlas_host_' + n] === 'undefined'; }), "
        "Object.getOwnPropertyNames(globalThis).filter(function (n) { return n.indexOf('__atlas_host_') === 0; }).length);",
    )
    assert bridge_absent["lastStatus"] == "ok"
    assert S.console_text(bridge_absent["lastResult"]) == [[("boolean", True), ("number", 0)]]

    bridge_errors = [
        ("text-obj-toString-throws-0", "document.querySelector('#status').textContent = { toString: function () { throw 0; } };",
         {"error"}, "UncaughtValueError", "number value: 0"),
        ("query-obj-toString-throws-false", "document.querySelector({ toString: function () { throw false; } });",
         {"error"}, "UncaughtValueError", "boolean value: false"),
        ("listener-non-function", "document.querySelector('#status').addEventListener('click', { apply: function () { throw 0; } });",
         {"error"}, "TypeError", "handler function"),
        ("selector-too-long", "document.querySelector('p'.repeat(121));",
         {"error"}, "UnsupportedSelectorError", "Unsupported selector"),
        ("class-token-too-long", "document.querySelector('#status').classList.add('a'.repeat(65));",
         {"error"}, "TypeError", "Invalid class token"),
        ("class-limit-21", "const el = document.querySelector('#status'); for (let i = 0; i < 21; i++) el.classList.add('c' + 'a'.repeat(i));",
         {"error", "dom_limit"}, "DomLimitError", "classes"),
        ("listener-limit-21", "const b = document.querySelector('#add-button'); for (let i = 0; i < 21; i++) b.addEventListener('click', function () {});",
         {"error", "dom_limit"}, "DomLimitError", "limit"),
        ("text-limit-2001", "document.querySelector('#status').textContent = 'x'.repeat(2001);",
         {"error", "dom_limit"}, "DomLimitError", "character limit"),
    ]
    for label, code, allowed_statuses, expected_name, fragment in bridge_errors:
        st = S.run_code(page, code)
        assert st["lastStatus"] in allowed_statuses, (label, st["lastResult"])
        err = st["lastResult"]["error"]
        assert err is not None and err["name"] == expected_name, (label, err)
        assert fragment in err["message"], (label, err)
        assert len(err["message"]) <= 1000
        rec = S.run_code(page, "console.log('recovered', document.querySelector('#status').textContent);")
        assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"])[0] == [("string", "recovered"), ("string", "Cart: 0 items")], label

    # 3) Callable Proxy listener: apply trap throwing a falsy value is an error, never success.
    proxy_listener = S.run_code(
        page,
        "const h = new Proxy(function () {}, { apply: function () { throw false; } }); "
        "const b = document.querySelector('#add-button'); b.addEventListener('click', h); console.log('proxy-listener-installed');",
    )
    assert proxy_listener["lastStatus"] == "ok"
    proxy_click = S.trigger_click(page)
    assert proxy_click["lastStatus"] == "error" and proxy_click["lastResult"]["kind"] == "event"
    assert proxy_click["lastResult"]["error"]["name"] == "UncaughtValueError"
    assert "boolean value: false" in proxy_click["lastResult"]["error"]["message"]
    assert proxy_click["sessionRunId"] is None
    assert S.run_code(page, "console.log('proxy-listener-recovered');")["lastStatus"] == "ok"

    # 4) Valid target without listener is a harmless click; unknown virtual target is an error.
    S.run_code(
        page,
        "const b = document.querySelector('#add-button'); b.addEventListener('click', function () { console.log('clicked'); }); console.log('ready');",
    )
    active_id = S.state(page)["lastResult"]["id"]
    no_listener = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": active_id, "id": "ev-no-listener", "eventType": "click", "targetId": "status"}
    )
    assert no_listener["lastStatus"] == "ok" and S.by_id(no_listener, "status")["text"] == "Cart: 0 items"
    unknown_target = S.send_raw_command(
        page, {"v": 1, "type": "event", "runId": active_id, "id": "ev-unknown-target", "eventType": "click", "targetId": "missing"},
        timeout=8.0,
    )
    assert unknown_target["lastStatus"] == "error" and unknown_target["lastResult"]["kind"] == "event"
    assert unknown_target["lastResult"]["error"]["name"] == "UnknownElementError"
    assert unknown_target["sessionRunId"] is None
    assert S.run_code(page, "console.log('unknown-target-recovered');")["lastStatus"] == "ok"

    # 5) Text boundary 2000 accepted; escaped markup stays inert in the sandboxed preview.
    max_text = S.state(page)["connectedInfo"]["limits"]["maxTextChars"]
    boundary = S.run_code(page, "document.querySelector('#status').textContent = 'a'.repeat(2000); console.log('len', document.querySelector('#status').textContent.length);")
    assert boundary["lastStatus"] == "ok"
    assert S.console_text(boundary["lastResult"])[0] == [("string", "len"), ("number", max_text)]
    payload = "</p><img src=x onerror=window.__pocXss=1><svg onload=window.__pocXss=1><script>window.__pocXss=1</script>&\"'"
    xss = S.run_code(page, "document.querySelector('#status').textContent = " + json.dumps(payload) + "; console.log('xss-text-set');")
    assert xss["lastStatus"] == "ok"
    pv = S.preview_frame(page, payload)
    ps = S.preview_state(pv)
    assert ps["scriptCount"] == 0 and ps["imgCount"] == 0 and ps["svgCount"] == 0 and ps["iframeCount"] == 0
    assert "script-src 'none'" in ps["csp"] and "default-src 'none'" in ps["csp"]
    assert pv.evaluate("window.__pocXss") is None and page.evaluate("window.__pocXss") is None
    # Clicking inside the preview never executes learner JS.
    before_results = S.state(page)["totalResults"]
    pv.locator("#add-button").click()
    time.sleep(0.2)
    assert S.state(page)["totalResults"] == before_results
    assert page.poc_errors == []


def test_robustness_error_categories_recover_without_worker_restart(page, poc_servers):
    limits = S.state(page)["connectedInfo"]["limits"]
    before = S.runner_metrics(page, poc_servers)
    categories = [
        ("syntax", "const = ;", "error", "SyntaxError"),
        ("reference", "missingName + 1;", "error", "ReferenceError"),
        ("type", "const x = null; x.value;", "error", "TypeError"),
        ("falsy-throw", "throw 0;", "error", "UncaughtValueError"),
        ("unhandled-rejection", "Promise.reject(false);", "error", "UnhandledRejectionError"),
        ("timeout", "while (true) {}", "timeout", "TimeoutError"),
        ("stack", "function f() { return f(); } f();", "stack", "StackLimitError"),
        ("memory", "new Array(5000000).fill(1);", "memory", "MemoryLimitError"),
        ("output-limit", "for (let i = 0; i < 10000; i++) console.log('xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');", "output_limit", "OutputLimitError"),
        ("microtask-limit", "let p = Promise.resolve(); for (let i = 0; i < 5000; i++) p = p.then(function () {});", "microtask_limit", "MicrotaskLimitError"),
        ("dom-limit", "const el = document.querySelector('#status'); for (let i = 0; i < 400; i++) el.textContent = 'x' + i;", "dom_limit", "DomLimitError"),
    ]
    for label, code, expected_status, expected_name in categories:
        st = S.run_code(page, code, timeout=8.0)
        assert st["lastStatus"] == expected_status, (label, st["lastResult"])
        err = st["lastResult"]["error"]
        assert err is not None and err["name"] == expected_name, (label, err)
        assert len(err["message"]) <= limits["maxErrorChars"], label
        assert st["sessionRunId"] is None, label
        # Recovery: fresh runtime/DOM, guest cannot read prior state, next Run succeeds.
        rec = S.run_code(
            page,
            "console.log('recovered', document.querySelector('#status').textContent, typeof globalThis.leak); document.querySelector('#status').textContent = 'recovered';",
        )
        assert rec["lastStatus"] == "ok", (label, rec["lastResult"])
        assert S.console_text(rec["lastResult"])[0] == [("string", "recovered"), ("string", "Cart: 0 items"), ("string", "undefined")], label
        assert S.by_id(rec, "status")["text"] == "recovered"
    after = S.runner_metrics(page, poc_servers)
    # None of these bounded errors should crash or restart the dedicated Worker.
    assert after["workerRestartCount"] == before["workerRestartCount"], (before, after)
    assert after["workerGeneration"] == before["workerGeneration"], (before, after)
    assert after["workerPresent"] is True
    assert page.poc_errors == []


def test_robustness_markers_network_preview_and_browser_api_absence(page, poc_servers):
    markers_before = page.evaluate("window.__pocTest.getMarkers()")
    assert markers_before["local"]["academy"] == "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["local"]["python"] == "SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["session"]["value"] == "SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA"
    assert markers_before["indexedDB"]["academy"] == "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"
    requests_before = len(page.poc_requests)
    names = json.dumps(S.BROWSER_API_PROBES)
    probe = S.run_code(
        page,
        f"const names = {names}; console.log(names.every(function (n) {{ return typeof globalThis[n] === 'undefined'; }})); "
        "try { fetch('/__should-not-fetch__'); } catch (e) { console.log(e.name); }",
    )
    assert probe["lastStatus"] == "ok"
    assert S.console_text(probe["lastResult"]) == [[("boolean", True)], [("string", "ReferenceError")]]
    assert len(page.poc_requests) == requests_before, "guest code triggered a network request"
    # Hostile bridge/serialization attempts leave synthetic markers and runner storage untouched.
    for code in (
        "localStorage.getItem('poc.academy.marker');",
        "indexedDB.open('poc-academy-python-saves');",
        "window.parent.document.title;",
        "throw new Proxy({}, { get: function () { console.log('x'); return 'x'; }, getOwnPropertyDescriptor: function () { return { value: 'V', enumerable: true, configurable: true }; } });",
        "const e = new Error('x'); Object.defineProperty(e, 'message', { get: function () { console.log('getter'); return 'y'; } }); throw e;",
        "Object.prototype.name = 'p'; Object.prototype.message = 'q'; throw {};",
    ):
        st = S.run_code(page, code)
        assert st["lastStatus"] == "error", (code, st["lastResult"])
    markers_after = page.evaluate("window.__pocTest.getMarkers()")
    assert markers_after == markers_before
    rf = S.runner_frame(page, poc_servers)
    assert rf.evaluate("localStorage.length") == 0 and rf.evaluate("sessionStorage.length") == 0
    for url in page.poc_requests:
        assert url.startswith(poc_servers["host"] + "/") or url.startswith(poc_servers["runner"] + "/"), url
    assert page.locator("#previewFrame").get_attribute("sandbox") == ""
    assert page.locator("#runnerFrame").get_attribute("sandbox") == "allow-scripts allow-same-origin"
    assert page.poc_errors == []


def test_names_that_a_browser_knows_are_refused_and_never_undefined(page):
    for name in ("innerText", "className", "tagName", "dataset", "closest", "children", "value", "onclick"):
        for code in (f"console.log(document.querySelector('#status').{name});", f"document.querySelector('#status').{name} = 'x';"):
            state = S.run_code(page, code)
            error = state["lastResult"]["error"]
            assert error["name"] == "UnsupportedApiError" and f"Element.{name} is not available" in error["message"], code
