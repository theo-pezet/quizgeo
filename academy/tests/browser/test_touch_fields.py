"""On a touch screen no field is written in less than 16px: an iPhone enlarges
the whole page when such a field is tapped, and leaves it enlarged."""
import pytest
from test_atlas_forms import open_item
from test_atlas_js import js_browser, js_origins, jspage, open_js_workspace  # noqa: F401
from test_atlas_lessons import open_lesson
from test_atlas_versions import open_work
from test_finance_tables import open_item as open_sheet

SMALL = """() => [...document.querySelectorAll('input:not([type=checkbox], [type=radio], [type=file], [type=range]), textarea, select, .cm-content')]
  .filter((e) => e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 16)
  .map((e) => (e.id || e.className || e.name) + ' ' + getComputedStyle(e).fontSize)"""


@pytest.fixture
def phone(jspage):  # noqa: F811
    """The rules of a touch screen, in any engine: only their condition changes."""
    p = jspage
    count = p.evaluate("""() => { let n = 0; for (const sheet of document.styleSheets) for (const rule of sheet.cssRules)
      if (rule.media && /pointer: *coarse/.test(rule.media.mediaText)) { rule.media.mediaText = 'all'; n++; } return n; }""")
    assert count >= 2
    return p


def test_every_page_and_every_workshop(phone):
    p = phone
    assert "user-scalable" not in p.get_attribute("meta[name=viewport]", "content")
    seen = 0
    for name, go in {
        "book": lambda: p.evaluate("document.querySelector('#nav [data-action=book]').click()"),
        "settings": lambda: p.evaluate("document.querySelector('#nav [data-action=settings]').click()"),
        "sheet": lambda: open_sheet(p, "fin.sheet-totals", "pivot"),
        "forms": lambda: open_item(p, "checkout"),
        "lesson": lambda: open_lesson(p, "variables-types"),
        "page": lambda: open_work(p),
        "module 2": lambda: open_js_workspace(p),
    }.items():
        p.set_viewport_size({"width": 1280, "height": 900})  # the menu is closed on a phone
        go()
        p.set_viewport_size({"width": 390, "height": 844})
        p.wait_for_timeout(300)
        assert p.evaluate(SMALL) == [], name
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), name
        seen += p.locator("input, textarea, select").count()
    assert seen > 15
    assert p.errors == []


def test_a_mouse_keeps_the_size_chosen_in_settings(jspage):  # noqa: F811
    p = jspage
    open_js_workspace(p)
    if p.evaluate("matchMedia('(hover: none) and (pointer: coarse)').matches"):
        pytest.skip("this browser has a touch screen")
    assert p.evaluate("getComputedStyle(document.querySelector('#atlasJsCode')).fontSize") == "14px"


def test_a_finger_on_the_edge_of_a_cell_inserts_its_reference(phone):
    p = phone
    open_sheet(p, "fin.sheet-totals", "pivot")
    cell = p.locator('.sheetcell[name="F2"]')
    cell.click()
    box = p.locator('td:has(> [data-action="l-ref-C2"])').bounding_box()
    assert box["height"] >= 30
    p.mouse.click(box["x"] + 3, box["y"] + 3)
    assert cell.input_value() == "=C2"
    p.mouse.click(box["x"] + box["width"] - 3, box["y"] + box["height"] - 3)
    assert cell.input_value() == "=C2C2"
    # The titles to unfold are tall enough too.
    assert p.evaluate("Math.min(...[...document.querySelectorAll('main summary')].filter((s) => s.getClientRects().length).map((s) => s.getBoundingClientRect().height))") >= 28
    assert p.errors == []
