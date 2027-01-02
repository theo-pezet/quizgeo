"""A file that failed once stays failed until the page is reloaded: say so, and offer it."""
import pytest

from conftest import act

PAGES = {
    "backup": ("**/atlas/css.mjs", lambda p: act(p, "backup"), "retry-global-backup", "#backupLoadError", "#importPanel"),
    "search": ("**/python/content/module0.mjs", lambda p: act(p, "global-search-open"), "retry-search-load", "#searchLoadError", "#globalSearchResults [data-action=search-example]"),
}


@pytest.mark.parametrize("where", PAGES)
def test_a_part_that_failed_once_comes_back(context, base_url, where):
    file, open_it, retry, error, ready = PAGES[where]
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(base_url + "?atlas=1")
    page.wait_for_selector("#nav button")
    context.route(file, lambda r: r.abort())
    open_it(page)
    page.wait_for_selector(error)
    reload = page.locator(f"{error} [data-action=reload-page]")
    assert reload.count() == 0, "first, the quickest way"
    context.unroute(file)
    page.locator(f"{error} [data-action={retry}]").click()
    reload.or_(page.locator(ready)).first.wait_for()
    if reload.count():
        assert "reload the page" in page.inner_text(error).lower()
        reload.click()
        page.wait_for_function("performance.getEntriesByType('navigation')[0].type === 'reload'")
        page.wait_for_selector("#nav button")
        open_it(page)
    page.wait_for_selector(ready)


def test_work_that_is_not_saved_is_named_before_the_reload(context, base_url):
    file, open_it, retry, error, _ = PAGES["backup"]
    page = context.new_page()
    page.set_default_timeout(15000)
    page.goto(base_url + "?atlas=1")
    page.wait_for_selector("#nav button")
    for action in ("lab", "lab-0", "l-chapter-acquisition", "l-lesson-acq.cac", "mode-train"):
        act(page, action)
    page.locator('#answers input[name="paidMediaCAC"]').fill("12")
    context.route(file, lambda r: r.abort())
    open_it(page)
    page.locator(f"{error} [data-action={retry}]").click()
    page.locator(f"{error} [data-action=reload-page]").wait_for()
    assert "Finance answers" in page.inner_text(error)
