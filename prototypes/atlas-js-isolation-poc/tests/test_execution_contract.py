"""ATLAS JS EXECUTION CONTRACT 01 — JS-005 overflow regressions and contract checks.

Permanent regression tests for unhandled Promise rejection tracking capacity
(five rejections, four records), synchronous capabilities, supported events and
served-commit visibility. Prototype only; synthetic markers only.
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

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


def test_js005_five_rejections_four_handled_fifth_overflow_is_explicit_error(page):
    """Independent review reproduction: 5 rejections exceed 4 records; the 5th
    unhandled rejection must not disappear behind present=false / count=0+."""
    st = S.run_code(
        page,
        """const ps = Array.from({ length: 5 }, (_, i) => Promise.reject(i));
Promise.resolve().then(() => {
  for (let i = 0; i < 4; i++) {
    ps[i].catch(() => {});
  }
});""",
    )
    assert st["lastStatus"] != "ok", st["lastResult"]
    assert st["lastStatus"] == "error", st["lastResult"]
    result = st["lastResult"]
    assert result["kind"] == "run" and result["status"] == "error"
    err = result["error"]
    assert err is not None
    assert err["name"] == "UnhandledRejectionError", err
    message = err["message"]
    assert len(message) <= 1000
    assert "Unhandled promise rejection" in message
    # The overflowed rejection is reported explicitly (never a misleading success).
    lowered = message.lower()
    assert any(token in lowered for token in ("overflow", "capacity", "limit", "tracking")), message
    assert "not inspected" in lowered or "not reported" in lowered or "record" in lowered or "uninspected" in lowered, message
    assert st["sessionRunId"] is None
    # Next Run recovers in a fresh Worker/runtime.
    rec = S.run_code(page, "console.log('after-js005-overflow');")
    assert rec["lastStatus"] == "ok" and S.console_text(rec["lastResult"]) == [[("string", "after-js005-overflow")]]


def test_js005_five_rejections_all_handled_later_is_success(page):
    st = S.run_code(
        page,
        """const ps = Array.from({ length: 5 }, (_, i) => Promise.reject(i));
Promise.resolve().then(() => {
  for (let i = 0; i < 5; i++) {
    ps[i].catch(() => { console.log('handled', i); });
  }
});""",
    )
    assert st["lastStatus"] == "ok", st["lastResult"]
    result = st["lastResult"]
    assert result["error"] is None
    console = S.console_text(result)
    assert console == [[("string", "handled"), ("number", i)] for i in range(5)], console
    assert st["sessionRunId"] == result["id"]


def test_js005_more_than_four_unhandled_rejections_are_reported_with_overflow_notice(page):
    st = S.run_code(
        page,
        """const ps = Array.from({ length: 6 }, (_, i) => Promise.reject(i));
Promise.resolve().then(() => {
  for (let i = 0; i < 4; i++) {
    ps[i].catch(() => {});
  }
});""",
    )
    assert st["lastStatus"] == "error", st["lastResult"]
    err = st["lastResult"]["error"]
    assert err is not None and err["name"] == "UnhandledRejectionError", err
    lowered = err["message"].lower()
    assert "Unhandled promise rejection" in err["message"]
    assert any(token in lowered for token in ("overflow", "capacity", "limit", "tracking")), err["message"]
    rec = S.run_code(page, "console.log('after-js005-two-overflow');")
    assert rec["lastStatus"] == "ok"


def test_js005_six_rejections_all_handled_later_is_success(page):
    st = S.run_code(
        page,
        """const ps = Array.from({ length: 6 }, (_, i) => Promise.reject(i));
Promise.resolve().then(() => {
  for (let i = 0; i < 6; i++) {
    ps[i].catch(() => {});
  }
});""",
    )
    assert st["lastStatus"] == "ok", st["lastResult"]
    assert st["lastResult"]["error"] is None


def test_js005_five_unhandled_no_catches_reports_count_and_overflow_notice(page):
    st = S.run_code(page, "const ps = Array.from({ length: 5 }, (_, i) => Promise.reject(i));")
    assert st["lastStatus"] == "error", st["lastResult"]
    err = st["lastResult"]["error"]
    assert err is not None and err["name"] == "UnhandledRejectionError", err
    message = err["message"]
    assert "Unhandled promise rejection (5)" in message, message
    assert "number value: 0" in message, message
    assert "tracking capacity exceeded: 1 additional unhandled rejection(s) were not inspected" in message, message
    assert len(message) <= 1000


def test_contract_sync_capabilities_and_controlled_click_are_evaluable_surface(page):
    st = S.run_code(
        page,
        """const items = [10, 20, 30];
let total = 0;
for (let i = 0; i < items.length; i++) { total += items[i]; }
function describe(value) { return { label: 'sum', value: value, ok: value === 60 }; }
const info = describe(total);
const button = document.querySelector('#add-button');
const status = document.querySelector('#status');
const summary = document.querySelector('#summary');
let clicks = 0;
button.addEventListener('click', function () {
  clicks += 1;
  status.textContent = 'Clicks: ' + clicks;
  status.classList.add('highlight');
  summary.classList.remove('muted');
  summary.classList.toggle('discount', clicks >= 1);
  console.log('clicked', clicks);
});
if (info.ok) { console.log(info.label, info.value, items.length); } else { console.log('bad'); }
console.log(document.querySelector('#missing') === null);""",
    )
    assert st["lastStatus"] == "ok", st["lastResult"]
    assert st["lastResult"]["error"] is None
    assert S.console_text(st["lastResult"]) == [
        [("string", "sum"), ("number", 60), ("number", 3)],
        [("boolean", True)],
    ]
    click = S.trigger_click(page)
    assert click["lastStatus"] == "ok" and click["lastResult"]["kind"] == "event", click["lastResult"]
    assert S.by_id(click, "status")["text"] == "Clicks: 1"
    assert "highlight" in S.by_id(click, "status")["classes"]
    assert "muted" not in S.by_id(click, "summary")["classes"]
    assert "discount" in S.by_id(click, "summary")["classes"]
    assert S.console_text(click["lastResult"]) == [[("string", "clicked"), ("number", 1)]]
    assert page.poc_errors == []


def test_a_click_goes_up_and_each_element_is_one_object(page):
    st = S.run_code(
        page,
        """const button = document.querySelector('#add-button');
const app = document.querySelector('main');
function say(event) { console.log(event.currentTarget === app, event.target === button, event.target === app); }
button.addEventListener('click', say);
button.addEventListener('click', say);
app.addEventListener('click', say);
document.querySelector('#title').addEventListener('click', function () { console.log('never'); });
document.querySelector('#summary').textContent = null;
console.log(button === document.querySelector('.btn'));""",
    )
    assert st["lastStatus"] == "ok", st["lastResult"]
    assert S.console_text(st["lastResult"]) == [[("boolean", True)]]
    assert S.by_id(st, "summary")["text"] == ""
    click = S.trigger_click(page)
    assert S.console_text(click["lastResult"]) == [
        [("boolean", False), ("boolean", True), ("boolean", False)],
        [("boolean", True), ("boolean", True), ("boolean", False)],
    ]
    assert page.poc_errors == []


@pytest.mark.parametrize("stop", ["event.stopPropagation();", "event.cancelBubble = true;"])
def test_a_stopped_click_does_not_reach_the_parents(page, stop):
    S.run_code(
        page,
        """const button = document.querySelector('#add-button');
button.addEventListener('click', function (event) { %s console.log('one'); });
button.addEventListener('click', function () { console.log('two'); });
document.querySelector('#app').addEventListener('click', function () { console.log('parent'); });""" % stop,
    )
    click = S.trigger_click(page)
    assert click["lastStatus"] == "ok", click["lastResult"]
    assert S.console_text(click["lastResult"]) == [[("string", "one")], [("string", "two")]]


def test_learner_code_cannot_replace_what_the_host_reads_after_a_click(page):
    S.run_code(
        page,
        """document.querySelector('#add-button').addEventListener('click', function (event) {
  try { Object.defineProperty(event, 'cancelBubble', { get: function () { while (true) {} } }); console.log('replaced'); }
  catch (error) { console.log(error.name); }
});""",
    )
    click = S.trigger_click(page)
    assert click["lastStatus"] == "ok", click["lastResult"]
    assert S.console_text(click["lastResult"]) == [[("string", "TypeError")]]


def test_served_commit_displayed_and_consistent_across_origins(page, poc_servers):
    import os

    expected = os.environ.get("ATLAS_JS_SERVED_SHA", "").strip()
    if not expected:
        expected = subprocess.check_output(
            ["git", "-C", str(POC_DIR), "rev-parse", "HEAD"], text=True, timeout=5
        ).strip()
    status, _, body = S.http_get(poc_servers["host"] + "/config.json")
    assert status == 200
    host_config = json.loads(body)
    status, _, body = S.http_get(poc_servers["runner"] + "/config.json")
    assert status == 200
    runner_config = json.loads(body)
    assert host_config["servedSha"] == runner_config["servedSha"] == expected
    st = S.state(page)
    assert st["servedSha"] == expected
    assert page.inner_text("#servedSha").strip() == expected
    assert S.runner_metrics(page, poc_servers)["servedSha"] == expected
    assert st["hostOrigin"] == poc_servers["host"] and st["runnerOrigin"] == poc_servers["runner"]
    assert poc_servers["host"].startswith("http://127.0.0.1:") and poc_servers["runner"].startswith("http://localhost:")
    assert page.locator("#servedSha").count() == 1
