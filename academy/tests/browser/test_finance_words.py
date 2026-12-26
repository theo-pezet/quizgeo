"""The words of the finance team: the three exercises on a phone, then the whole van in one year."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_finance_words_lesson(page):
    open_lesson(page, "budgeting", "bud.finance-words")
    assert "earnings before interest" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("depreciation", "shops", "capital"):
        act(page, f"l-item-bud.finance-words|{item}")
        fill_expected(page, f"ex:bud.finance-words/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "bud.finance-words"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_the_whole_price_in_one_year_is_named(page):
    open_lesson(page, "budgeting", "bud.finance-words")
    act(page, "l-tab-practice")
    act(page, "l-item-bud.finance-words|depreciation")
    raw = page.evaluate("""(seed) => import('/exercises/finance-words.mjs').then((m) => m.depreciation(Number(seed)).raw)""", str(saved(page)["pending"]["ex:bud.finance-words/depreciation"]["caseId"].split("-")[-1]))
    ebitda = raw["revenue"] - raw["costs"]
    for key, value in (("dep", raw["price"]), ("ebitda", ebitda), ("profit", ebitda - raw["price"])):
        page.fill(f'#item input[name="{key}"]', str(value))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This is the whole price" in text and "the whole price in one year" in text, text
