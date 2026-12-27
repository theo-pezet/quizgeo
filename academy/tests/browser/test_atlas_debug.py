"""ATLAS Module 11 (debugging) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["guilty", "trace", "shared", "twice", "cases", "version", "payments", "members", "monday", "stock"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "debug-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "debug-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_the_complaints_can_be_seen_in_the_page(jspage):  # noqa: F811
    p = jspage
    open_item(p, "debug-monday")
    assert "module 11 · project" in p.inner_text(".ws-head").lower()
    run(p)
    lines = p.locator(PREVIEW + "#basket li")
    add = p.locator(PREVIEW + "#add")
    for number, name in enumerate(["Oak lamp", "Oak box", "Pine shelf"], 1):
        p.locator(PREVIEW + "#product").select_option(name)
        add.click()
        lines.nth(number - 1).wait_for()
    # Before the repair, removing one line takes the next one too.
    p.locator(PREVIEW + "#basket button").nth(1).click()
    lines.nth(1).wait_for(state="detached")
    assert lines.count() == 1
    write(p, solution(p, "debug-monday"))
    run(p)
    p.locator(PREVIEW + "#delivery", has_text="Delivery: €0").wait_for()
    assert p.locator(PREVIEW + "#send").is_disabled()
    assert p.errors == []


def test_saved_and_shown_everywhere(jspage):  # noqa: F811
    p = jspage
    open_item(p, "debug-trace")
    write(p, solution(p, "debug-trace"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 10 passed" in p.inner_text("#atlasModule11Entry")
    assert p.locator("[id=undefined]").count() == 0
    act(p, "skill")
    assert p.locator("#module11Passport [data-forms-skill='web.debug-trace.apply']").get_attribute("data-forms-evidence") == "independent"
    assert p.locator("[id=undefined]").count() == 0
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 11").get_by_text("1/10 activities passed").wait_for()
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "debug-shared")
        write(p, solution(p, "debug-shared"))
        run(p)
        p.locator(PREVIEW + "#prices li").nth(3).wait_for()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        assert p.errors == []
    finally:
        context.close()


def test_one_listener_for_the_whole_list_is_a_right_answer(jspage):  # noqa: F811
    """event.target.tagName was undefined, so this usual way to write it did nothing."""
    p = jspage
    open_item(p, "debug-stock")
    write(p, solution(p, "debug-stock").replace('button.addEventListener("click", function () {\n      ordered.textContent = "Ordered: " + product.name;\n    });\n', "")
          + 'list.addEventListener("click", function (event) {\n  if (event.target.tagName === "BUTTON") {\n    ordered.textContent = "Ordered: " + event.target.textContent.slice(6);\n  }\n});\n')
    run(p)
    p.locator(PREVIEW + "#products button").nth(1).click()
    p.locator(PREVIEW + "#ordered", has_text="Ordered: Oak box").wait_for()
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    write(p, 'console.log(document.querySelector("#products").dataset.id);\n')
    p.click("#formsRun")
    p.get_by_text("dataset is not available in this workspace").first.wait_for()
    assert p.errors == []
