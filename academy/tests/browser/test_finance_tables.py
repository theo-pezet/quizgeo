"""Finance, sheets on tables: totals by category, lookups and checks, as a
learner does them: one formula, then Fill down and Fill right."""
from conftest import act, saved
from test_lessons import CONTRAST, open_lesson


def open_item(page, lesson, item):
    open_lesson(page, "business", lesson)
    act(page, "l-tab-practice")
    act(page, f"l-item-{lesson}|{item}")


def cell(page, name):
    return page.locator(f'.sheetcell[name="{name}"]')


def write(page, name, formula):
    cell(page, name).click()
    cell(page, name).fill(formula)


def test_one_formula_fills_a_whole_table(page):
    page.set_viewport_size({"width": 390, "height": 780})
    open_item(page, "fin.sheet-totals", "pivot")
    write(page, "F2", "=SUMIFS($C$2:$C$15,$A$2:$A$15,$E2,$B$2:$B$15,F$1)")
    assert "F2" in page.locator("#sheetLine").inner_text() and "$B$2:$B$15,F$1)" in page.locator("#sheetLine").inner_text()
    act(page, "l-filldown")
    for row in (2, 3, 4):
        cell(page, f"F{row}").click()
        act(page, "l-fillright")
    assert cell(page, "H4").input_value() == "=SUMIFS($C$2:$C$15,$A$2:$A$15,$E4,$B$2:$B$15,H$1)"
    page.click("#item button.primary")
    assert "9/9 correct" in page.locator("#review").inner_text()
    assert saved(page)["attempts"][-1]["results"]
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert page.errors == []


def test_the_formula_line_stays_in_view_and_shows_text_only(page):
    page.set_viewport_size({"width": 390, "height": 780})
    open_item(page, "fin.sheet-check", "duplicates")
    write(page, "D8", '=IF(A8="<img src=x onerror=alert(1)>",1,0)')
    line = page.locator("#sheetLine")
    assert "<img src=x" in line.inner_text() and line.locator("img").count() == 0
    page.locator(".sheetcell").first.focus()
    assert "C2" in line.inner_text() and "no formula yet" in line.inner_text()
    cell(page, "D8").evaluate("e => e.scrollIntoView({block: 'center'})")
    box = line.bounding_box()
    assert 0 <= box["y"] < 200
    # The cell in use is never under the line.
    assert cell(page, "D8").bounding_box()["y"] >= box["y"] + box["height"]


def test_a_refused_and_a_wrong_formula_say_what_to_write(page):
    open_item(page, "fin.sheet-totals", "threshold")
    write(page, "E3", "=COUNTIF(B2:B11,>=E1)")
    write(page, "E4", '=SUMIF(B2:B11,">"&E1)')
    write(page, "E5", "=E4/SUM(B2:B11)*100")
    write(page, "E6", '=AVERAGEIF(B2:B11,"<"&E1)')
    page.click("#item button.primary")
    assert '">="&E1' in page.locator("#err-E3").inner_text()
    write(page, "E3", '=COUNTIF(B2:B11,">="&E1)')
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "Write >= and not >" in review and "E4, which is not right yet" in review


def test_a_text_can_be_inserted_by_tapping_its_cell_and_downloads_keep_it(page):
    open_item(page, "fin.sheet-lookup", "missing")
    write(page, "C2", "=XLOOKUP(")
    act(page, "l-ref-A2")
    assert cell(page, "C2").input_value() == "=XLOOKUP(A2"
    write(page, "C2", '=IFERROR(VLOOKUP(A2,$F$2:$G$5,2,FALSE),0)')
    act(page, "l-filldown")
    with page.expect_download() as d:
        act(page, "l-csv-formulas")
    text = open(d.value.path(), encoding="utf-8-sig").read()
    assert '"=IFERROR(VLOOKUP(A6,$F$2:$G$5,2,FALSE),0)"' in text


def test_the_three_lessons_are_readable(page):
    for lesson, item in (("fin.sheet-totals", "by-channel"), ("fin.sheet-lookup", "bands"), ("fin.sheet-check", "reconcile")):
        open_lesson(page, "business", lesson)
        act(page, f"l-example-{lesson}")
        assert page.evaluate(CONTRAST) == []
        act(page, "l-tab-practice")
        act(page, f"l-item-{lesson}|{item}")
        assert page.evaluate(CONTRAST) == []
        page.evaluate("document.body.classList.add('dark')")
        assert page.evaluate(CONTRAST) == []
        page.evaluate("document.body.classList.remove('dark')")
        page.set_viewport_size({"width": 320, "height": 700})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.set_viewport_size({"width": 1280, "height": 800})


def test_a_wide_sheet_on_a_phone_leads_to_the_cells_to_fill(page):
    page.set_viewport_size({"width": 390, "height": 780})
    open_item(page, "fin.sheet-totals", "by-channel")
    wide = page.locator("#sheetWide")
    wide.wait_for()
    assert "Wider than your screen" in wide.inner_text()
    seen = "(n) => { const a = document.querySelector(`.sheetcell[name=${n}]`).getBoundingClientRect(), b = document.querySelector('.sheetwrap').getBoundingClientRect(); return a.left >= b.left && a.right <= b.right + 1; }"
    assert not page.evaluate(seen, "F2")
    wide.locator("button").click()
    assert page.evaluate("document.activeElement.name") == "F2" and page.evaluate(seen, "F2")
    # Two references from the left side: the sheet stays there between the two.
    write(page, "F2", "=SUMIF(")
    page.evaluate("document.querySelector('.sheetwrap').scrollLeft = 0")
    page.click('[data-action="l-ref-B2"]')
    assert page.evaluate("document.querySelector('.sheetwrap').scrollLeft") == 0
    assert "=SUMIF(B2" in page.locator("#sheetLine").inner_text()
    # A sheet that fits says nothing, and neither does a large screen.
    open_item(page, "fin.sheet-first", "amounts")
    page.wait_for_timeout(100)
    assert not page.locator("#sheetWide").is_visible()
    page.set_viewport_size({"width": 1280, "height": 900})
    open_item(page, "fin.sheet-totals", "by-channel")
    page.wait_for_timeout(100)
    assert not page.locator("#sheetWide").is_visible()


def test_a_hint_with_several_formulas_shows_one_on_each_line(page):
    page.set_viewport_size({"width": 390, "height": 844})
    open_item(page, "fin.sheet-report", "months")
    for _ in range(3):
        page.locator("[data-action^='l-hint-']").first.click()
    last = page.locator("#hint p").last
    formulas = last.locator("code").all_inner_texts()
    assert len(formulas) == 7 and all(f.startswith("=") for f in formulas)
    lines = last.inner_text().strip().split("\n")
    assert len(lines) == 7 and all(line.count("=") >= 1 for line in lines)
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
