"""Finance, sheets on texts: clean names, cut them, read a number in a text."""
from conftest import act, saved
from test_finance_tables import cell, open_item, write


def test_a_name_is_cleaned_with_one_formula_filled_down(page):
    page.set_viewport_size({"width": 390, "height": 780})
    open_item(page, "fin.sheet-text", "clean-names")
    assert "␣" in page.locator("table.sheet").inner_text()  # a space that would not be seen
    assert "␣ shows a space" in page.locator(".sheetrule").inner_text()
    write(page, "C2", "=LOWER(A2)")
    act(page, "l-filldown")
    write(page, "F2", "=SUMIF($C$2:$C$7,E2,$B$2:$B$7)")
    act(page, "l-filldown")
    write(page, "F6", "=SUM(B2:B7)-SUM(F2:F4)")
    page.click("#item button.primary")
    assert "TRIM(…) takes it away" in page.locator("#review").inner_text()
    attempt = saved(page)["attempts"][-1]
    # An older version can read what is saved: the expected value is a number.
    assert all(isinstance(f["expected"], (int, float)) for f in attempt["snapshot"]["fields"])
    page.reload()
    assert len(saved(page)["attempts"]) == 1
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.errors == []


def test_the_length_follows_the_sign_and_the_live_result_shows_it(page):
    open_item(page, "fin.sheet-text", "campaign-names")
    write(page, "D2", '=MID(A2,4,FIND("_",A2,4)-4)')
    act(page, "l-filldown")
    for row in range(2, 8):
        name = page.locator(f'[data-action="l-ref-A{row}"]').inner_text()
        assert page.locator(f'[data-live="D{row}"]').inner_text().strip().endswith(name.split("_")[1])
    write(page, "C2", "=GAUCHE(A2,2)")
    page.click("#item button.primary")
    assert "LEFT" in page.locator("#err-C2").inner_text()


def test_a_wrong_text_shows_the_one_expected(page):
    open_item(page, "fin.sheet-text", "text-costs")
    for row in range(2, 8):
        write(page, f"C{row}", f'=SUBSTITUTE(B{row}," EUR","")')
        write(page, f"D{row}", f'=IF(ISNUMBER(SEARCH($G$1,A{row})),"Other","Shop")')
    write(page, "G3", '=SUMIF(D2:D7,"Shop",C2:C7)')
    write(page, "G4", '=SUMIF(D2:D7,"Other",C2:C7)')
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "VALUE(…) makes it a number" in review
    assert "Expected: Shop" in review or "Expected: Other" in review
    assert "two answers of IF are in the wrong order" in review
    assert page.errors == []
