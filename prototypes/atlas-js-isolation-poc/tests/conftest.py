"""Shared Playwright session for the prototype browser suites.

The prototype test modules keep their own server/browser fixtures but must
share ONE sync_playwright() instance when pytest collects several modules in
one process. Playwright's sync API cannot start a second session while the
first one's asyncio loop is still active.
"""
from __future__ import annotations

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture(scope="session")
def playwright_instance():
    with sync_playwright() as pw:
        yield pw
