"""QA13 LOAD-004: the real Try again action recovers from a missing internal
dependency on Chromium, Firefox and WebKit without losing existing work.
"""
import pathlib

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401

FIXTURES = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "recovery"
FINANCE_FIXTURE = (FIXTURES / "finance-state-v3.json").read_text(encoding="utf-8")


def _fresh(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    page.evaluate("s => localStorage.setItem('skilltrail.academy.finance.v3', s)", FINANCE_FIXTURE)
    return ctx, page


def _keep_finance(page):
    assert page.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')") == FINANCE_FIXTURE


def _open_python(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()


def _open_atlas(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()


def test_retry_python_ui_file(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/python/ui.mjs", lambda route: route.abort())
        _open_python(page)
        page.wait_for_selector("#labLoadError")
        assert "could not be loaded" in page.inner_text("#labLoadError").lower()
        page.unroute("**/python/ui.mjs")
        page.locator("#labLoadError [data-action='retry-load-lab-python']").click()
        page.wait_for_selector("#pyImport", state="attached")
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_python_internal_dependency(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/python/content/index.mjs", lambda route: route.abort())
        _open_python(page)
        page.wait_for_selector("#labLoadError")
        error = page.inner_text("#labLoadError")
        assert "could not be loaded" in error.lower() and len(error) > 40
        page.unroute("**/python/content/index.mjs")
        page.locator("#labLoadError [data-action='retry-load-lab-python']").click()
        page.wait_for_selector("#pyImport", state="attached")
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_atlas_ui_file(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/atlas/ui.mjs", lambda route: route.abort())
        _open_atlas(page)
        page.wait_for_selector("#labLoadError")
        page.unroute("**/atlas/ui.mjs")
        page.locator("#labLoadError [data-action='retry-load-lab-atlas']").click()
        page.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_atlas_forms_curriculum_dependency(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/atlas/forms-curriculum.mjs", lambda route: route.abort())
        _open_atlas(page)
        page.wait_for_selector("#labLoadError")
        error = page.inner_text("#labLoadError")
        assert "could not be loaded" in error.lower() and len(error) > 40
        page.unroute("**/atlas/forms-curriculum.mjs")
        page.locator("#labLoadError [data-action='retry-load-lab-atlas']").click()
        page.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_library_references(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/python/reference-catalog.mjs", lambda route: route.abort())
        act(page, "book")
        page.locator("#lib-tab-python").click()
        page.wait_for_selector("#libraryAssetError")
        assert "Library files could not be loaded" in page.inner_text("#libraryAssetError")
        page.unroute("**/python/reference-catalog.mjs")
        page.locator("#libraryAssetError [data-action='retry-library-assets']").click()
        page.wait_for_selector("#pythonSearch")
        assert "sorted" in page.inner_text("#pythonNotes").lower() or page.locator("#pythonNotes details").count() > 0
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_global_backup(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/global-backup.mjs", lambda route: route.abort())
        act(page, "backup")
        page.wait_for_selector("#backupLoadError")
        assert "Backup files could not be loaded" in page.inner_text("#backupLoadError")
        page.unroute("**/global-backup.mjs")
        page.locator("#backupLoadError [data-action='retry-global-backup']").click()
        page.wait_for_selector("#exportPanel")
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()


def test_retry_search_content(js_browser, js_origins):
    ctx, page = _fresh(js_browser, js_origins)
    try:
        page.route("**/python/content/index.mjs", lambda route: route.abort())
        page.click("#globalSearchBtn")
        page.wait_for_selector("#searchLoadError")
        assert "Search files could not be loaded" in page.inner_text("#searchLoadError")
        page.unroute("**/python/content/index.mjs")
        page.locator("#searchLoadError [data-action='retry-search-load']").click()
        wait_until(page, "!document.getElementById('searchLoadError')", timeout=15000)
        page.fill("#globalSearchInput", "Click-through rate")
        page.locator("#globalSearchResults .search-result", has_text="Click-through rate").first.wait_for()
        assert page.errors == []
        _keep_finance(page)
    finally:
        ctx.close()
