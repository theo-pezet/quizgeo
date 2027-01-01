"""A laboratory that finishes loading behind the page never takes the field someone is typing in."""
import pytest

from conftest import act
from phone import unfold_and_click
from test_atlas_js import js_browser, js_origins, jspage, open_js_workspace, wait_until  # noqa: F401
from test_lessons import open_lesson


@pytest.mark.parametrize("item", ["resale", "cac"])
def test_an_answer_is_typed_while_python_loads(context, base_url, item):
    page = context.new_page()
    page.set_default_timeout(15000)
    held, late = [], []
    page.route("**/python/ui.mjs*", lambda r: r.continue_() if late else held.append(r))
    page.goto(base_url, wait_until="commit")
    page.wait_for_selector("#nav button")
    if item == "resale":
        open_lesson(page, "acquisition", "acq.resale")
        act(page, "l-tab-practice")
        act(page, "l-item-acq.resale|place")
        field = page.locator("#item input").first
    else:
        open_lesson(page, "acquisition", "acq.cac")
        act(page, "mode-train")
        field = page.locator("#answers input").first
    field.press_sequentially("12")
    for _ in range(50):
        if held:
            break
        page.wait_for_timeout(100)
    assert held, "Python was asked for in the background"
    late.append(1)
    with page.expect_response("**/python/ui.mjs*"):
        for r in held:
            r.continue_()
    page.wait_for_timeout(1500)
    page.keyboard.type("34")
    assert field.input_value() == "1234"


def test_a_web_page_is_written_while_python_loads(jspage):  # noqa: F811
    page = jspage
    held, late = [], []
    page.route("**/python/ui.mjs*", lambda r: r.continue_() if late else held.append(r))
    url = page.url
    page.goto("about:blank")
    page.goto(url, wait_until="commit")
    page.wait_for_selector("#nav button")
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    page.wait_for_selector("#atlasPath")
    unfold_and_click(page, "atlas-open-atlas.html-document")
    code = page.locator("#atlasHtml")
    code.fill("<p>a</p><p>b</p>")
    code.evaluate("(t) => t.setSelectionRange(4, 4)")
    page.wait_for_timeout(1000)
    assert held, "Python was asked for in the background"
    late.append(1)
    with page.expect_response("**/python/ui.mjs*"):
        for r in held:
            r.continue_()
    page.wait_for_timeout(1500)
    page.keyboard.type("XY")
    assert code.input_value() == "<p>aXY</p><p>b</p>"


def test_a_click_is_not_lost_when_the_web_lab_finishes_loading_under_it(jspage):  # noqa: F811
    page = jspage
    held, late = [], []
    page.route("**/atlas/ui.mjs*", lambda r: r.continue_() if late else held.append(r))
    url = page.url
    page.goto("about:blank")
    page.goto(url, wait_until="commit")
    page.wait_for_selector("#nav button")
    act(page, "lab")
    act(page, "learn-tab-atlas")
    page.wait_for_timeout(1000)
    assert held, "the web lab is loading"
    button = page.locator("#learn-labpanel .btn.primary")
    button.scroll_into_view_if_needed()
    box = button.bounding_box()
    page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    page.mouse.down()
    late.append(1)
    with page.expect_response("**/atlas/ui.mjs*"):
        for r in held:
            r.continue_()
    page.wait_for_timeout(1500)
    page.mouse.up()
    page.locator(".atlas-row").first.wait_for()


def test_back_is_not_lost_when_a_run_ends_under_the_finger(jspage):  # noqa: F811
    page = jspage
    open_js_workspace(page)
    wait_until(page, "!document.getElementById('atlasJsRun')?.disabled")
    # An endless program: the runner stops it by itself after a few seconds.
    page.fill("#atlasJsCode", "while (true) { }")
    page.click("#atlasJsRun")
    wait_until(page, "!!document.getElementById('atlasJsRunning')")
    back = page.locator('#main [data-action="atlas-home"]').first
    back.scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    box = back.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    assert page.evaluate("([x, y]) => document.elementFromPoint(x, y)?.dataset.action", [x, y]) == "atlas-home"
    page.mouse.move(x, y)
    page.mouse.down()
    assert page.locator("#atlasJsRunning").count() == 1, "pressed before the run ended"
    page.wait_for_timeout(6000)
    page.mouse.up()
    wait_until(page, "!document.getElementById('atlasJsRun')", timeout=8000)


def test_an_opened_formula_stays_open_while_python_loads(context, base_url):
    page = context.new_page()
    page.set_default_timeout(15000)
    held, late = [], []
    page.route("**/python/ui.mjs*", lambda r: r.continue_() if late else held.append(r))
    page.goto(base_url, wait_until="commit")
    page.wait_for_selector("#nav button")
    open_lesson(page, "acquisition", "acq.cac")
    act(page, "book")
    page.fill("#search", "cac")
    page.locator('#formulaList details[data-index="0"] > summary').click()
    for _ in range(50):
        if held:
            break
        page.wait_for_timeout(100)
    assert held, "Python was asked for in the background"
    late.append(1)
    with page.expect_response("**/python/ui.mjs*"):
        for r in held:
            r.continue_()
    page.wait_for_timeout(1500)
    assert page.input_value("#search") == "cac"
    assert page.locator('#formulaList details[data-index="0"]').get_attribute("open") is not None
