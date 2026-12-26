"""ATLAS Module 2B (lists and objects) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["place", "object", "loop", "find", "build", "functions", "days", "parcels", "evening"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "steps-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "steps-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_run_shows_what_the_functions_give_back(jspage):  # noqa: F811
    p = jspage
    open_item(p, "steps-build")
    assert "module 2b · activity 5 of 8" in p.inner_text(".ws-head").lower()
    write(p, solution(p, "steps-build"))
    run(p)
    p.locator(PREVIEW + "#count", has_text="Presents up to €24: 2").wait_for()
    assert p.locator(PREVIEW + "#presents li").all_inner_texts() == ["Oak lamp", "Paper lantern"]
    assert p.errors == []


def test_a_forgotten_return_is_explained(jspage):  # noqa: F811
    p = jspage
    open_item(p, "steps-build")
    write(p, solution(p, "steps-build").replace("return presents;", ""))
    run_tests(p)
    first = p.locator("#formsResults li").first
    assert "Is a return missing" in first.inner_text()
    # The error is in the shop's code: there is no line to go to.
    assert first.get_by_text("Go to line").count() == 0
    write(p, "function presents() {}")
    p.click("#formsTest")
    p.locator("#formsError", has_text="Write function presentsFor.").wait_for()
    assert p.errors == []


def test_its_place_is_between_modules_2_and_3(jspage):  # noqa: F811
    p = jspage
    open_item(p, "steps-place")
    write(p, solution(p, "steps-place"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    heads = [h for h in p.locator("#main .sectionhead h2").all_inner_texts() if h.startswith("Module")]
    assert [h.split(":")[0].split(" ·")[0] for h in heads[:8]] == ["Module 0A", "Module 0", "Module 1", "Module 1B", "Module 1C", "Module 2", "Module 2B", "Module 3"]
    assert "1 of 9 passed" in p.inner_text("#atlasModule2BEntry")
    for number in ["2", "2B", "3", "11"]:
        p.locator(f"[data-action=atlas-goto-{number}]").click()
        assert p.evaluate("document.activeElement.textContent").startswith(f"Module {number}:")
    act(p, "skill")
    assert p.locator("#module2BPassport [data-forms-skill='web.steps-place.apply']").get_attribute("data-forms-evidence") == "independent"
    act(p, "lab")
    act(p, "learn-tab-atlas")
    row = p.locator(".trail li", has_text="Lists and objects, step by step")
    row.get_by_text("1/9 activities passed").wait_for()
    assert row.locator(".dot").inner_text() == "2B"
    # Each line leads to its own module, also after the new one.
    for number, title in [("2B", "Lists and objects, step by step"), ("4", "Forms and interactive apps")]:
        p.locator(f"[data-action=learn-module-atlas-{number}]").click()
        p.locator("#main h2:focus", has_text=title).wait_for()
        act(p, "lab")
        act(p, "learn-tab-atlas")
    assert p.locator("[id=undefined]").count() == 0
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "steps-evening")
        write(p, solution(p, "steps-evening"))
        run(p)
        p.locator(PREVIEW + "#reminders li").first.wait_for()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        assert p.errors == []
    finally:
        context.close()
