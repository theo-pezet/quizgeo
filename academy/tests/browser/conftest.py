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
def browser():
    with sync_playwright() as pw:
        kwargs = {"args": ["--no-sandbox"]}
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
        b = pw.chromium.launch(**kwargs)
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
    act(p, "lab")
    act(p, "lab-0")
    act(p, f"mode-{mode}")


def saved(p):
    return p.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3'))")
