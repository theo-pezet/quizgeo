"""QA13 LOAD ON DEMAND: first load, import() on lab opening, failure retry,
and shell features still working while the laboratories stay deferred.
"""
import json
import time

import pytest

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401


def requested(page, suffix):
    return any(path.split("?")[0].endswith(suffix) for path in page.requests)


def test_first_load_loads_no_lab_and_labs_load_with_import_when_opened(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'")
        for suffix in ("/python/ui.mjs", "/python/content/index.mjs", "/atlas/ui.mjs", "/atlas/forms-curriculum.mjs", "/atlas/reference.mjs", "/global-backup.mjs"):
            assert not requested(page, suffix), suffix
        assert page.get_attribute("#today", "data-today-state") == "first"
        assert page.errors == []

        # Finance opens from Learn (the Finance shell is already in the page).
        act(page, "lab")
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector("#pyWorkspace, [data-action='py-open-py0.ctr']")
        assert requested(page, "/python/ui.mjs")
        assert page.errors == []

        act(page, "lab")
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        page.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')
        assert requested(page, "/atlas/ui.mjs")
        assert requested(page, "/atlas/forms-curriculum.mjs")
        assert page.errors == []
    finally:
        ctx.close()


@pytest.mark.parametrize("lab,label,ready", [
    ("python", "Python Workspace", "[data-action='py-open-py0.ctr']"),
    ("atlas", "ATLAS", '[data-action="atlas-open-atlas.html-document"]'),
])
def test_lab_file_failure_shows_a_message_and_a_retry_button(js_browser, js_origins, lab, label, ready):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        page.route(f"**/{lab}/ui.mjs", lambda route: route.abort())
        act(page, "lab")
        page.wait_for_selector("#learn")
        page.locator('[data-action^="lab-"]', has_text=label).first.click()
        page.wait_for_selector("#labLoadError")
        error = page.inner_text("#labLoadError")
        assert "could not be loaded" in error.lower()
        retry = page.locator("#labLoadError [data-action='retry-load-lab-" + lab + "']")
        assert retry.count() == 1 and "Try again" in retry.inner_text()
        page.unroute(f"**/{lab}/ui.mjs")
        retry.click()
        page.wait_for_selector(ready)
        assert page.errors == []
    finally:
        ctx.close()


def test_today_reads_saved_python_without_loading_its_ui(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1")
        page.evaluate("""async () => {
          const doc = {
            schema: 'skilltrail.python', version: 2,
            exercises: { 'py0.ctr': { head: 'rev-1', revisions: [{ id: 'rev-1', at: '2026-12-21T09:00:00.000Z', kind: 'autosave', code: 'x' }] } },
            attempts: [], help: [], projects: {},
          };
          await new Promise((ok, ko) => {
            const req = indexedDB.open('skilltrail-python', 1);
            req.onupgradeneeded = () => req.result.createObjectStore('kv');
            req.onsuccess = () => {
              const db = req.result, tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ text: JSON.stringify(doc), rev: 1 }, 'state');
              tx.objectStore('kv').put({ verified: true, verifiedAt: '2026-12-21T09:00:00.000Z' }, 'meta');
              tx.oncomplete = () => { db.close(); ok(); };
              tx.onerror = () => { db.close(); ko(tx.error); };
            };
          });
        }""")
        page.goto(js_origins["academy"] + "/?atlas=1")
        page.wait_for_selector('#today[data-today-loaded="true"]')
        page.wait_for_selector('#today[data-resume-kind="py"]')
        assert "Click-through rate" in page.inner_text("#today-resume")
        assert not requested(page, "/python/ui.mjs")
        assert page.errors == []
    finally:
        ctx.close()


def test_search_passport_and_backup_load_their_files_on_demand(js_browser, js_origins):
    ctx = js_browser.new_context()
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'")
        assert not requested(page, "/global-backup.mjs")

        page.click("#globalSearchBtn")
        page.wait_for_selector("#globalSearch:not([hidden])")
        page.fill("#globalSearchInput", "Click-through rate")
        page.locator("#globalSearchResults .search-result", has_text="Click-through rate").first.wait_for()
        assert requested(page, "/python/content/index.mjs")
        page.keyboard.press("Escape")

        act(page, "skill")
        page.wait_for_selector("#pyPassport")
        wait_until(page, "document.getElementById('atlasPassport') !== null")
        assert requested(page, "/python/ui.mjs") and requested(page, "/atlas/ui.mjs")

        act(page, "backup")
        page.wait_for_selector("#exportPanel")
        assert requested(page, "/global-backup.mjs")
        assert page.errors == []
    finally:
        ctx.close()
