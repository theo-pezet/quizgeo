"""An empty passport leads to a first exercise; it stops doing so afterwards."""
from conftest import act
from test_lessons import fill_expected


def test_an_empty_passport_leads_to_a_first_exercise(page):
    page.set_viewport_size({"width": 390, "height": 844})
    page.locator('#tabbar [data-nav="passport"]').click()
    start = page.locator("#passportStart")
    assert start.get_by_role("button", name="Start: Fractions and ratios →").count() == 1
    assert start.locator("#otherStarts button").count() >= 3  # one more when ATLAS is served
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    start.get_by_role("button", name="Start: Fractions and ratios →").click()
    page.get_by_role("heading", name="Fractions and ratios").first.wait_for()

    act(page, "l-tab-practice")
    act(page, "l-item-math.ratios|share")
    fill_expected(page, "ex:math.ratios/share")
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    page.locator('#tabbar [data-nav="passport"]').click()
    page.locator("#passportSummary").wait_for()
    assert page.locator("#passportStart").count() == 0
    assert page.errors == []
