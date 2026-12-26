"""A hint of an ATLAS exercise stops counting after a new start and 7 days (D-165)."""

from test_atlas_forms import act, forms, open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401

LATER = """days => { const R = Date, off = days * 86400000;
  globalThis.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }"""
SKILL = "[data-forms-skill='web.forms-read.apply']"


def test_a_hint_stops_counting_after_a_new_start_and_a_week(jspage):
    p = jspage
    open_item(p, "reading")
    p.click("#formsHelp >> text=Show hint 1 of 3")
    p.wait_for_selector(".forms-hints li")
    assert "To show it on your own later" in p.inner_text("#formsHelp")
    write(p, solution(p, "reading"))
    run_tests(p)
    p.locator("#formsHistoryPanel summary").click()
    act(p, "atlas-forms-start")
    p.locator("#formsHistory", has_text="Started again").wait_for()
    act(p, "skill")
    assert p.locator(SKILL).get_attribute("data-forms-evidence") == "with-help"

    p.evaluate(LATER, 8)
    open_item(p, "reading")
    p.wait_for_selector("#formsHelp >> text=Show hint 1 of 3")
    assert p.locator(".forms-hints li").count() == 0
    write(p, solution(p, "reading"))
    run_tests(p)
    act(p, "skill")
    assert p.locator(SKILL).get_attribute("data-forms-evidence") == "independent"

    # Opened again, the hint counts again; what was shown stays shown.
    open_item(p, "reading")
    p.click("#formsHelp >> text=Show hint 1 of 3")
    p.wait_for_selector(".forms-hints li")
    assert len(forms(p)["assistanceEvents"]) == 2
    act(p, "skill")
    assert p.locator(SKILL).get_attribute("data-forms-evidence") == "independent"
    assert p.errors == []
