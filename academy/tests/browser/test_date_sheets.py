"""Finance, sheets on dates: days, months over a new year, days of the week."""
from conftest import act, saved
from test_finance_tables import cell, open_item, write


def fill(page, name, formula):
    write(page, name, formula)
    act(page, "l-filldown")


def test_months_over_a_new_year_show_dates_and_download_them(page):
    page.set_viewport_size({"width": 390, "height": 780})
    open_item(page, "fin.sheet-dates", "month-totals")
    assert "2025-1" in page.locator('[data-action="l-ref-D2"]').inner_text()
    fill(page, "D3", "=EDATE(D2,1)")
    assert page.locator('[data-live="D3"]').inner_text().strip().endswith("-01")
    fill(page, "E2", '=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<"&D3)')
    write(page, "E7", "=SUM(B2:B11)-SUM(E2:E4)")
    with page.expect_download() as d:
        act(page, "l-csv-values")
    lines = open(d.value.path(), encoding="utf-8-sig").read().splitlines()
    assert lines[1].startswith("202") and lines[1][4] == "-", lines[1]
    page.click("#item button.primary")
    assert "7/7 correct" in page.locator("#review").inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.errors == []


def test_a_wrong_month_and_a_wrong_week_are_explained(page):
    open_item(page, "fin.sheet-dates", "month-totals")
    fill(page, "D3", "=D2+30")
    fill(page, "E2", '=SUMIFS($B$2:$B$11,$A$2:$A$11,">="&D2,$A$2:$A$11,"<"&D3)')
    write(page, "E7", "=SUM(B2:B11)-SUM(E2:E4)")
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "28, 29, 30 or 31 days" in review and "Expected: 2026-0" in review
    assert "4605" not in review  # no date is shown as a number of days
    assert all(isinstance(f["expected"], (int, float)) for f in saved(page)["attempts"][-1]["snapshot"]["fields"])


def test_a_function_that_moves_every_day_is_refused_with_the_reason(page):
    open_item(page, "fin.sheet-dates", "weekdays")
    write(page, "C2", "=WEEKDAY(TODAY(),2)")
    page.click("#item button.primary")
    assert "TODAY changes every morning" in page.locator("#err-C2").inner_text()
    assert cell(page, "C2").get_attribute("aria-invalid") == "true"
