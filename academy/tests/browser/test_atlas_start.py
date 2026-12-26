"""ATLAS Module 0A (your first page) in a real page: from Today to the first
result, tags repaired one by one, and what comes next for whom."""
import pytest

from conftest import act
from phone import open_item_on_phone
from test_atlas_forms import forms, open_item, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["title", "repair", "list", "link", "colours", "page"]


def check(p):
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict")


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_on_a_phone(jspage, name):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    open_item_on_phone(p, "start-" + name)
    assert p.locator("#pagePictures").count() == 0
    write(p, solution(p, "start-" + name))
    check(p)
    p.locator("#formsVerdict", has_text="All checks passed.").wait_for()
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    p.frame_locator("#pageFrame").locator("h1").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []


def test_from_today_to_the_first_result(jspage):  # noqa: F811
    p = jspage
    p.locator("#otherStarts .listrow", has_text="Web pages").click()
    p.locator("#formsWorkspace h1", has_text="A title and a paragraph").wait_for()
    write(p, "<h1>Harbor Lamps</h1>\n<p>We make lamps from old boats.")
    check(p)
    p.locator("#formsResults", has_text="<p> on line 2 is never closed. Write </p>.").wait_for()
    write(p, solution(p, "start-title"))
    check(p)
    p.locator("#formsVerdict", has_text="All checks passed.").wait_for()
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_nobody_is_sent_back(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    assert "A title and a paragraph" in p.inner_text("#atlasPath")
    # Someone who has passed an exercise further on goes on from there.
    open_item(p, "page-table")
    write(p, solution(p, "page-table"))
    check(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    act(p, "atlas-home")
    p.locator("#atlasPath", has_text="Structure of an HTML document").wait_for()
    assert "A title and a paragraph" not in p.locator("#atlasPath p").first.inner_text()
