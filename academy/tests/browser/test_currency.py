"""Sell in another currency: the three exercises on a phone, then a rate used the wrong way round."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_currency_lesson(page):
    open_lesson(page, "business", "fin.currency")
    assert "constant currency" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("receive", "profit", "growth"):
        act(page, f"l-item-fin.currency|{item}")
        fill_expected(page, f"ex:fin.currency/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "fin.currency"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_a_rate_used_the_wrong_way_round_is_explained(page):
    open_lesson(page, "business", "fin.currency")
    act(page, "l-tab-practice")
    act(page, "l-item-fin.currency|receive")
    seed = saved(page)["pending"]["ex:fin.currency/receive"]["caseId"].split("-")[-1]
    raw = page.evaluate("(seed) => import('/exercises/currency.mjs').then((m) => m.currencyReceive(Number(seed)).raw)", seed)
    page.fill('#item input[name="euros"]', str(round(raw["price"] * raw["per"], 2)))
    page.fill('#item input[name="net"]', "1")
    page.locator('#item input[type="radio"]').first.check()
    page.click("#item button.primary")
    assert "One pound is worth more than one euro here" in page.locator("#review").inner_text()
