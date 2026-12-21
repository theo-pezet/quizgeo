"""Shared helpers for the hardening / concurrency Playwright suites.

Prototype only. These helpers complement tests/test_poc.py without modifying
its existing assertions. All network activity stays on the two local origins
started by serve.py; markers are synthetic.
"""
from __future__ import annotations

import http.client
import json
import os
import time
import urllib.parse

BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]

BROWSER_API_PROBES = [
    "window", "parent", "top", "opener", "fetch", "XMLHttpRequest", "WebSocket", "EventSource",
    "localStorage", "sessionStorage", "indexedDB", "caches", "navigator", "location", "postMessage",
    "importScripts", "setTimeout", "setInterval", "Worker", "SharedWorker", "alert", "confirm", "prompt",
]


def wait_for(page, expression, timeout=10.0, interval=0.03):
    deadline = time.time() + timeout
    last = None
    while time.time() < deadline:
        try:
            last = page.evaluate(expression)
            if last:
                return last
        except Exception as exc:  # transient evaluation races during navigation
            last = f"{type(exc).__name__}: {exc}"
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expression!r}; last={last!r}")


def state(page):
    return page.evaluate("window.__pocTest.getState()")


def command_count(page):
    return len(state(page)["metrics"]["commands"])


def wait_until_idle(page, timeout=8.0):
    wait_for(page, "window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null", timeout=timeout)


def run_code(page, code, timeout=8.0):
    page.fill("#codeInput", code)
    before = state(page)["totalResults"]
    page.click("#runButton")
    wait_for(
        page,
        f"window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null && window.__pocTest.getState().totalResults > {before}",
        timeout=timeout,
    )
    return state(page)


def trigger_click(page, timeout=8.0):
    before = state(page)["totalResults"]
    page.click("#triggerClickButton")
    wait_for(
        page,
        f"window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null && window.__pocTest.getState().totalResults > {before}",
        timeout=timeout,
    )
    return state(page)


def send_raw_port(page, data):
    return page.evaluate("(d) => window.__pocTest.sendRawPort(d)", data)


def send_raw_command(page, message, timeout=8.0, expect="result"):
    before_results = state(page)["totalResults"]
    before_rejections = state(page)["totalRejections"]
    ok = page.evaluate("(m) => window.__pocTest.sendRawCommand(m)", message)
    assert ok is True, "test host hook sendRawCommand returned false"
    if expect == "result":
        wait_for(
            page,
            f"window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null && window.__pocTest.getState().totalResults > {before_results}",
            timeout=timeout,
        )
    elif expect == "rejected":
        wait_for(
            page,
            f"window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null && window.__pocTest.getState().totalRejections > {before_rejections}",
            timeout=timeout,
        )
    else:
        raise ValueError(expect)
    return state(page)


def wait_rejection(page, before_total, timeout=5.0):
    wait_for(page, f"window.__pocTest.getState().totalRejections > {before_total}", timeout=timeout)
    return state(page)


def runner_frame(page, poc_servers):
    for frame in page.frames:
        if frame.url.startswith(poc_servers["runner"] + "/") and frame != page.main_frame:
            try:
                if frame.evaluate("typeof window.__pocRunnerMetrics === 'object'"):
                    return frame
            except Exception:
                continue
    raise AssertionError("runner frame not found")


def runner_metrics(page, poc_servers):
    return runner_frame(page, poc_servers).evaluate("window.__pocRunnerMetrics.snapshot()")


def runner_test(page, poc_servers, expression, arg=None):
    frame = runner_frame(page, poc_servers)
    if arg is None:
        return frame.evaluate(expression)
    return frame.evaluate(expression, arg)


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
        svgCount: document.querySelectorAll('svg').length,
        csp: document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute('content') || '',
        html: document.documentElement.outerHTML,
      };
    }""")


def by_id(state_obj, element_id):
    return next(el for el in state_obj["lastResult"]["elements"] if el["id"] == element_id)


def console_text(result):
    return [[(arg["type"], arg["value"]) for arg in entry["args"]] for entry in result["console"]]


def http_get(url):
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


def append_jsonl(path, record):
    if not path:
        return
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, sort_keys=True, ensure_ascii=True) + "\n")
