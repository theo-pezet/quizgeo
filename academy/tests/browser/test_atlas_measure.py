"""ATLAS Module 8 (measure and improve) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, forms, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["events", "consent", "form", "purposes", "funnel", "split", "report", "links", "sources"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "measure-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "measure-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_nothing_is_measured_without_agreement(jspage):  # noqa: F811
    p = jspage
    open_item(p, "measure-consent")
    assert "module 8 · activity 2" in p.inner_text(".ws-head").lower()
    write(p, solution(p, "measure-consent"))
    run(p)
    p.locator(PREVIEW + "#status", has_text="May we measure your visit?").wait_for()
    events = p.locator(PREVIEW + "#recorded li")
    p.locator(PREVIEW + "#look").click()
    p.locator(PREVIEW + "#refuse").click()
    p.locator(PREVIEW + "#status", has_text="Nothing is measured.").wait_for()
    p.locator(PREVIEW + "#order").click()
    p.locator(PREVIEW + "#accept").click()
    p.locator(PREVIEW + "#status", has_text="Thank you.").wait_for()
    assert events.count() == 0
    p.locator(PREVIEW + "#order").click()
    events.first.wait_for()
    assert events.all_inner_texts() == ["ordered {}"]
    assert p.errors == []


def test_saved_and_shown_everywhere(jspage):  # noqa: F811
    p = jspage
    open_item(p, "measure-split")
    write(p, solution(p, "measure-split"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    saved = forms(p)
    assert saved["attempts"][0]["activityId"] == "atlas.forms-measure-split"
    assert "shopTurn" not in str(saved["drafts"])
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 9 passed" in p.inner_text("#atlasMeasureEntry")
    act(p, "skill")
    assert p.locator("#measurePassport [data-forms-skill='web.measure-split.apply']").get_attribute("data-forms-evidence") == "independent"
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 8").get_by_text("1/9 activities passed").wait_for()
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "measure-report")
        write(p, solution(p, "measure-report"))
        run(p)
        p.locator(PREVIEW + "#results li").nth(1).wait_for()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        assert p.errors == []
    finally:
        context.close()


def test_the_lesson_comes_first_and_one_cause_is_explained_once(jspage):  # noqa: F811
    p = jspage
    lesson = lambda: p.get_attribute("#formsLesson", "open") is not None  # noqa: E731
    open_item(p, "measure-consent")
    assert lesson(), "a new idea is visible before the code"
    open_item(p, "measure-report")
    assert not lesson(), "a project opens on what to build"
    open_item(p, "measure-events")
    run_tests(p)
    why = p.locator("#formsResults .forms-why")
    assert why.count() == 4 and why.locator("dl").count() == 1
    assert "Same problem as “The opening is recorded once”" in why.nth(1).inner_text()
    open_item(p, "measure-consent")
    write(p, "const a = 1;")
    p.wait_for_timeout(700)
    open_item(p, "measure-split")
    open_item(p, "measure-consent")
    assert not lesson(), "work already started opens on the code"
    assert p.errors == []
