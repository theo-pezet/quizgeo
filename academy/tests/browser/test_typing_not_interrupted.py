"""A laboratory that finishes loading behind the page never takes the field someone is typing in."""
import pytest

from conftest import act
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
