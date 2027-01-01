"""Answers typed but not checked: a phone that reloads the page by itself does not lose them."""
from conftest import act
from test_finance_tables import cell, open_item, write


def back(page):
    page.reload()
    page.locator("#today-resume .btn.primary").click()
    page.wait_for_selector("form#item")


def test_formulas_are_still_there_after_a_reload(page):
    page.set_viewport_size({"width": 390, "height": 844})
    open_item(page, "fin.sheet-totals", "pivot")
    formula = "=SUMIFS($C$2:$C$15,$A$2:$A$15,$E2,$B$2:$B$15,F$1)"
    write(page, "F2", formula)
    act(page, "l-filldown")
    third = cell(page, "F3").input_value()
    assert third
    back(page)
    assert cell(page, "F2").input_value() == formula
    assert cell(page, "F3").input_value() == third, "the filled cells too"
    page.click("#item button.primary")
    page.wait_for_selector("#item [aria-invalid=true], #review")
    assert page.errors == []


def test_an_answer_that_was_checked_does_not_come_back(page):
    act(page, "l-lesson-math.ratios")
    act(page, "l-tab-practice")
    page.locator("form#item input").first.fill("0,3")
    back(page)
    assert page.locator("form#item input").first.input_value() == "0,3"
    page.click("#item button.primary")
    page.wait_for_selector("#review")
    act(page, "l-next") if page.locator("[data-action^='l-next']").count() == 0 else page.locator("[data-action^='l-next']").first.click()
    page.wait_for_selector("form#item")
    assert page.locator("form#item input").first.input_value() == ""
    assert page.errors == []
