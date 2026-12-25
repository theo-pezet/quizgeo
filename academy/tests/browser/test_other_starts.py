"""Today, on a first visit: every subject has a way in, and each one opens its first step."""
import pytest

from conftest import act
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401

STARTS = {
    "Spreadsheets": "Working in a spreadsheet",
    "Python": "Your first line",
    "Databases": "Choose the columns",
    "Web pages": "Structure of an HTML document",
}


@pytest.mark.parametrize("subject", STARTS)
def test_each_start_opens_its_first_step(jspage, subject):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    rows = p.locator("#otherStarts .listrow")
    assert rows.locator("strong").all_inner_texts() == list(STARTS)
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    rows.filter(has=p.get_by_text(subject, exact=True)).click()
    p.locator("#main").get_by_text(STARTS[subject]).first.wait_for()
    assert p.locator("#otherStarts").count() == 0
    assert p.errors == []


def test_they_leave_once_there_is_work(jspage):  # noqa: F811
    p = jspage
    p.locator("#otherStarts .listrow").first.click()
    p.locator("#main").get_by_text("Working in a spreadsheet").first.wait_for()
    act(p, "home")
    p.wait_for_selector("#today")
    assert p.locator("#otherStarts").count() == 0
    assert p.errors == []
