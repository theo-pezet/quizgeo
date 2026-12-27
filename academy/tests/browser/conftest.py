"""Shared fixtures for the Academy browser tests.

Serves the academy/ folder over HTTP on a free local port and opens a fresh
Chromium context per test, so no test sees another test's localStorage.
Set CHROME_PATH to use a system Chrome/Chromium; otherwise Playwright's own
Chromium is used (install it with `python -m playwright install chromium`).
"""
import functools
import http.server
import os
import pathlib
import threading

import pytest
from playwright.sync_api import sync_playwright

ACADEMY = pathlib.Path(__file__).resolve().parents[2]


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope="session")
def base_url():
    handler = functools.partial(_Quiet, directory=str(ACADEMY))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()


@pytest.fixture(scope="session")
def pw():
    # One Playwright instance for the whole session (the sync API allows one).
    with sync_playwright() as p:
        yield p


@pytest.fixture(scope="session")
def browser(pw):
    # PY_BROWSERS=webkit runs the same tests in the engine of Safari; Chromium
    # stays the one used when several are named, or none.
    named = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
    name = named[0] if len(named) == 1 else "chromium"
    kwargs = {}
    if name == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    b = getattr(pw, name).launch(**kwargs)
    yield b
    b.close()


@pytest.fixture
def context(browser):
    ctx = browser.new_context(accept_downloads=True)
    yield ctx
    ctx.close()


@pytest.fixture
def page(context, base_url):
    p = context.new_page()
    p.set_default_timeout(5000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.failed = []
    p.on("response", lambda r: p.failed.append(r.url) if r.status >= 400 else None)
    p.goto(base_url)
    p.wait_for_selector("#nav button")
    return p


def act(p, action):
    p.locator(f'[data-action="{action}"]:visible').first.click()


def open_mode(p, mode):
    """Open the CAC workspace (Acquisition Economics) in a mode."""
    act(p, "lab")
    act(p, "lab-0")
    act(p, "l-chapter-acquisition")
    act(p, "l-lesson-acq.cac")
    act(p, f"mode-{mode}")


def r2(x):
    from decimal import Decimal, ROUND_HALF_UP
    return float(Decimal(repr(x)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def cac_answer(p):
    """Correct CAC for the Training case open now, from the figures shown."""
    d = saved(p)["pending"]["train"]["snapshot"]
    return f'{r2(d["adSpend"] / d["newCustomers"]):.2f}'


def pro_answers(p):
    d = saved(p)["pending"]["pro"]["snapshot"]
    gp = d["revenue"] - d["cogs"]
    return {
        "grossProfit": f"{r2(gp):.2f}",
        "grossMarginRate": f"{r2(gp / d['revenue'] * 100):.2f}",
        "paidMediaCAC": f"{r2(d['adSpend'] / d['newCustomers']):.2f}",
        "roas": f"{r2(d['attributedRevenue'] / d['adSpend']):.2f}",
        "grossProfitLessAds": f"{r2(gp - d['adSpend']):.2f}",
    }


def saved(p):
    return p.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3'))")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_makereport(item, call):
    """When a browser test fails, the report also says what the page showed about saving."""
    outcome = yield
    report = outcome.get_result()
    if report.when != "call" or not report.failed:
        return
    for name, value in item.funcargs.items():
        if not hasattr(value, "evaluate") or not hasattr(value, "url"):
            continue
        try:
            shown = value.evaluate("""() => ['#saveIndicator', '#atlasSaveStatus', '#warning', '#atlasJsPersistenceNotice'].map((s) => {
              const el = document.querySelector(s); return el && `${s}: ${el.getAttribute('aria-label') ?? ''} ${el.innerText}`.slice(0, 400); }).filter(Boolean).join('\\n')""")
        except Exception as error:  # the page may be closed
            shown = f"not available: {error}"
        report.sections.append((f"page state ({name})", shown))
