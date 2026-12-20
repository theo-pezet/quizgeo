"""ATLAS JS ISOLATION HARDENING 01 (JS-004) — bounded multi-tab concurrency trials.

Runs 1, 2 and 4 tabs in a fresh Playwright browser context (temporary isolated
profile, synthetic markers only, no personal data). Trials are intentionally
bounded: direct 8 MiB QuickJS allocation for memory pressure on every tab and
short infinite loops stopped manually; no sustained CPU/RAM saturation of the
host machine. Updates R13 with real evidence.
"""
from __future__ import annotations

import json
import os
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


def open_tab(context, host):
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    requests = []
    page.poc_errors = errors
    page.poc_requests = requests
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    page.goto(host + "/?test=1")
    S.wait_for(page, "window.__pocTest && window.__pocTest.getState().connected === true", timeout=20)
    return page


def click_host_button(page, element_id):
    result = page.evaluate(
        "(id) => { const button = document.getElementById(id); if (!button || button.disabled) return false; button.click(); return true; }",
        element_id,
    )
    assert result is True, f"host button {element_id} was missing or disabled"


def state_all(pages):
    return [S.state(page) for page in pages]


def wait_results(pages, befores, timeout=10.0):
    for page, before in zip(pages, befores):
        S.wait_for(
            page,
            f"window.__pocTest.getState().busy === false && window.__pocTest.getState().pendingId === null && window.__pocTest.getState().totalResults > {before}",
            timeout=timeout,
        )


def start_concurrent(pages, button_id, codes=None):
    befores = []
    for index, page in enumerate(pages):
        if codes is not None:
            page.fill("#codeInput", codes[index])
        befores.append(S.state(page)["totalResults"])
    for page in pages:
        click_host_button(page, button_id)
    return befores


def ui_timer_lag_ms(page):
    # Measures how long a 0 ms timer waits in the host document while a Worker is busy.
    return page.evaluate(
        "() => new Promise((resolve) => { const t = performance.now(); setTimeout(() => resolve(performance.now() - t), 0); })"
    )


def active_workers(pages, servers):
    snapshots = [S.runner_metrics(page, servers) for page in pages]
    return sum(1 for snap in snapshots if snap["workerPresent"]), snapshots


def start_loops(pages):
    for page in pages:
        page.fill("#codeInput", "while (true) {}")
    for page in pages:
        click_host_button(page, "runButton")
    for page in pages:
        S.wait_for(page, "window.__pocTest.getState().busy === true", timeout=3)
    # Each tab's own Worker has received the run (the trusted Runner reports it).
    return pages


def stop_loops_and_measure(pages, servers):
    clicks = {}
    for page in pages:
        clicks[id(page)] = time.perf_counter()
        click_host_button(page, "stopButton")
    latencies = {}
    for page in pages:
        S.wait_for(
            page,
            "window.__pocTest.getState().busy === false && window.__pocTest.getState().lastStatus === 'stopped' && window.__pocTest.getState().pendingId === null",
            timeout=5,
        )
        latencies[id(page)] = round((time.perf_counter() - clicks[id(page)]) * 1000, 1)
    return latencies


@pytest.mark.parametrize("tabs", [1, 2, 4])
def test_js004_concurrency_tabs_workers_stops_and_recovery(browser_engine, poc_servers, tabs):
    engine_name, browser = browser_engine
    server = poc_servers
    host = server["host"]
    metrics_out = {"engine": engine_name, "tabs": tabs}
    context = browser.new_context()  # fresh temporary profile: no personal data
    pages = []
    try:
        pages = [open_tab(context, host) for _ in range(tabs)]
        host_metrics_before = [S.runner_metrics(page, server) for page in pages]
        metrics_out["initialWorkers"] = sum(1 for snap in host_metrics_before if snap["workerPresent"])
        assert metrics_out["initialWorkers"] == tabs
        assert all(S.state(page)["connected"] and S.state(page)["hostOrigin"] == host for page in pages)

        # 1) Normal runs and virtual-DOM clicks: independent sessions in every tab.
        normal_codes = [
            "const b = document.querySelector('#add-button'); const s = document.querySelector('#status'); let n = 0; "
            "b.addEventListener('click', function () { n += 1; s.textContent = 'Tab " + str(i) + ":' + n; }); "
            "console.log('tab-" + str(i) + "');"
            for i in range(tabs)
        ]
        normal_befores = start_concurrent(pages, "runButton", normal_codes)
        wait_results(pages, normal_befores, timeout=10.0)
        states = state_all(pages)
        for i, st in enumerate(states):
            assert st["lastStatus"] == "ok", (i, st["lastResult"])
            assert S.console_text(st["lastResult"]) == [[("string", f"tab-{i}")]]
            assert st["sessionRunId"] == st["lastResult"]["id"]
        metrics_out["normalRunRoundtripMs"] = [st["metrics"]["commands"][-1]["roundtripMs"] for st in states]
        metrics_out["normalRunExecuteMs"] = [st["metrics"]["commands"][-1]["executeMs"] for st in states]
        assert all(0 <= value < 3000 for value in metrics_out["normalRunRoundtripMs"]), metrics_out["normalRunRoundtripMs"]
        click_befores = start_concurrent(pages, "triggerClickButton")
        wait_results(pages, click_befores, timeout=10.0)
        states = state_all(pages)
        for i, st in enumerate(states):
            assert st["lastStatus"] == "ok", (i, st["lastResult"])
            assert S.by_id(st, "status")["text"] == f"Tab {i}:1", (i, st["lastResult"])
        metrics_out["normalClickRoundtripMs"] = [st["metrics"]["commands"][-1]["roundtripMs"] for st in states]
        metrics_out["normalClickExecuteMs"] = [st["metrics"]["commands"][-1]["executeMs"] for st in states]
        assert all(0 <= value < 3000 for value in metrics_out["normalClickRoundtripMs"]), metrics_out["normalClickRoundtripMs"]

        # 2) Infinite loops in all tabs: UI responsiveness, active Workers, simultaneous stops.
        start_loops(pages)
        for index, page in enumerate(pages):
            deadline = time.time() + 2.0
            while time.time() < deadline:
                if S.runner_metrics(page, server)["activeCommandKind"] == "run":
                    break
                time.sleep(0.01)
        lag_ms = [round(ui_timer_lag_ms(page), 2) for page in pages]
        metrics_out["uiLagMsDuringLoops"] = lag_ms
        assert all(value < 1000 for value in lag_ms), lag_ms
        workers_while_busy, busy_snapshots = active_workers(pages, server)
        assert workers_while_busy == tabs, busy_snapshots
        assert all(snap["activeCommandKind"] == "run" for snap in busy_snapshots)
        metrics_out["workersWhileBusy"] = workers_while_busy
        generations_before_stop = [snap["workerGeneration"] for snap in busy_snapshots]
        restarts_before_stop = [snap["workerRestartCount"] for snap in busy_snapshots]
        stop_latencies = stop_loops_and_measure(pages, server)
        assert all(value < 3000 for value in stop_latencies.values()), stop_latencies
        metrics_out["stopLatencyMs"] = [stop_latencies[id(page)] for page in pages]
        after_stop_states = state_all(pages)
        for st in after_stop_states:
            assert st["lastStatus"] == "stopped" and st["lastResult"]["error"]["name"] == "StoppedError"
            assert st["sessionRunId"] is None and st["busy"] is False
        after_stop_snapshots = [S.runner_metrics(page, server) for page in pages]
        for index, snap in enumerate(after_stop_snapshots):
            assert snap["workerPresent"] is True
            assert snap["workerGeneration"] > generations_before_stop[index]
            assert snap["workerRestartCount"] >= restarts_before_stop[index] + 1
            assert snap["activeCommandKind"] is None and snap["sessionActive"] is False
        metrics_out["workersAfterStop"] = sum(1 for snap in after_stop_snapshots if snap["workerPresent"])
        assert metrics_out["workersAfterStop"] == tabs

        # 3) Recovery runs after stop/restart in every tab.
        recovery_codes = [
            "console.log('recovered-" + str(i) + "'); document.querySelector('#status').textContent = 'Recovered " + str(i) + "';"
            for i in range(tabs)
        ]
        recovery_befores = start_concurrent(pages, "runButton", recovery_codes)
        wait_results(pages, recovery_befores, timeout=10.0)
        for i, st in enumerate(state_all(pages)):
            assert st["lastStatus"] == "ok", (i, st["lastResult"])
            assert S.console_text(st["lastResult"]) == [[("string", f"recovered-{i}")]]
            assert S.by_id(st, "status")["text"] == f"Recovered {i}"

        # 4) Bounded memory pressure on all tabs: direct QuickJS 8 MiB allocation failure.
        t_mem = time.perf_counter()
        memory_befores = start_concurrent(pages, "runButton", ["new Array(5000000).fill(1);"] * tabs)
        wait_results(pages, memory_befores, timeout=10.0)
        memory_elapsed = round((time.perf_counter() - t_mem) * 1000, 1)
        memory_states = state_all(pages)
        for st in memory_states:
            assert st["lastStatus"] == "memory", st["lastResult"]
            assert st["lastResult"]["error"]["name"] == "MemoryLimitError"
            assert st["sessionRunId"] is None
        memory_snapshots = [S.runner_metrics(page, server) for page in pages]
        for index, snap in enumerate(memory_snapshots):
            assert snap["workerRestartCount"] == after_stop_snapshots[index]["workerRestartCount"], (index, snap)
        metrics_out["memoryPressureElapsedMs"] = memory_elapsed
        metrics_out["memoryStatuses"] = [st["lastStatus"] for st in memory_states]
        post_memory_befores = start_concurrent(
            pages, "runButton", [f"console.log('post-memory-{i}');" for i in range(tabs)]
        )
        wait_results(pages, post_memory_befores, timeout=10.0)
        for i, st in enumerate(state_all(pages)):
            assert st["lastStatus"] == "ok" and S.console_text(st["lastResult"]) == [[("string", f"post-memory-{i}")]]

        # 5) Abruptly close the first tab while all tabs run loops; others stay independent.
        start_loops(pages)
        before_close_workers, _ = active_workers(pages, server)
        assert before_close_workers == tabs
        closed_page = pages[0]
        closed_page.close()
        assert closed_page.is_closed() is True
        remaining = pages[1:]
        if remaining:
            # Remaining tabs must still be running independently after the abrupt close.
            still_busy = [S.state(page)["busy"] for page in remaining]
            assert all(still_busy), still_busy
            stop_latencies_after_close = stop_loops_and_measure(remaining, server)
            assert all(value < 3000 for value in stop_latencies_after_close.values())
            metrics_out["remainingTabsStopLatencyMs"] = [stop_latencies_after_close[id(page)] for page in remaining]
            recovery_after_close = start_concurrent(
                remaining, "runButton", [f"console.log('after-close-{i}');" for i in range(1, tabs)]
            )
            wait_results(remaining, recovery_after_close, timeout=10.0)
            for i, st in enumerate(state_all(remaining), start=1):
                assert st["lastStatus"] == "ok" and S.console_text(st["lastResult"]) == [[("string", f"after-close-{i}")]]
        workers_after_close, _ = active_workers(remaining, server)
        metrics_out["workersAfterClose"] = workers_after_close
        assert workers_after_close == len(remaining)

        # 6) Recovery after closing tabs: a new tab in the same isolated context works.
        fresh = open_tab(context, host)
        pages = remaining + [fresh]
        fresh_metrics = S.runner_metrics(fresh, server)
        assert fresh_metrics["connected"] is True and fresh_metrics["runIdHistorySize"] == 0
        assert fresh_metrics["workerPresent"] is True and fresh_metrics["workerGeneration"] == 1
        fresh_st = S.run_code(fresh, "console.log('fresh-tab-ok'); document.querySelector('#status').textContent = 'Fresh';")
        assert fresh_st["lastStatus"] == "ok" and S.by_id(fresh_st, "status")["text"] == "Fresh"
        markers = fresh.evaluate("window.__pocTest.getMarkers()")
        assert markers["local"]["academy"] == "SYNTHETIC_ACADEMY_MARKER_DO_NOT_USE_REAL_DATA"
        assert markers["local"]["python"] == "SYNTHETIC_PYTHON_MARKER_DO_NOT_USE_REAL_DATA"
        assert markers["session"]["value"] == "SYNTHETIC_SESSION_MARKER_DO_NOT_USE_REAL_DATA"
        final_workers, _ = active_workers(pages, server)
        metrics_out["finalWorkers"] = final_workers
        assert final_workers == len(pages) == (tabs if tabs > 1 else 1)
        for page in pages:
            assert page.poc_errors == [], (page.poc_errors,)
            for url in page.poc_requests:
                assert url.startswith(server["host"] + "/") or url.startswith(server["runner"] + "/"), url

        S.append_jsonl(os.environ.get("POC_CONCURRENCY_LOG"), metrics_out)
        print("HARDENING_CONCURRENCY " + json.dumps(metrics_out, sort_keys=True))
    finally:
        context.close()
