"""A device clock that was ahead, then corrected, never stops ATLAS from saving."""
from conftest import act
from test_atlas_forms import open_item, run_tests as run_form_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401 (fixtures)
from test_atlas_lessons import open_lesson, run_tests as run_lesson_tests

THREE_DAYS_BACK = """(() => { const Real = Date, back = -3 * 86400e3;
  globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + back); } static now() { return Real.now() + back; } }; })()"""


def saved(p):
    p.wait_for_function("document.querySelector('#saveIndicator').getAttribute('aria-label').startsWith('Save status: Saved on this device')")


def work(p):
    open_atlas(p)
    p.locator("[data-action^='atlas-open-']").first.click()
    p.locator("#atlasHtml").press_sequentially("a")
    p.click("[data-action=atlas-check]")
    saved(p)
    open_lesson(p, "variables-types")
    p.locator("#atlasJsCode").press_sequentially(" ")
    run_lesson_tests(p)
    saved(p)
    open_item(p, "reading")
    write(p, solution(p, "reading"))
    run_form_tests(p)
    saved(p)


def test_a_corrected_clock_never_stops_saving(jspage):
    p = jspage
    work(p)
    p.evaluate(THREE_DAYS_BACK)
    work(p)
    p.add_init_script(THREE_DAYS_BACK)
    p.reload()
    p.wait_for_selector("#nav button")
    work(p)
    act(p, "home")
    assert "not confirmed saved" not in p.inner_text("#main")
    assert not p.errors
