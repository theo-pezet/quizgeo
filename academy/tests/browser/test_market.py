"""The size of a market: the three exercises on a phone, then “only 1%” counted for one month."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_market_lesson(page):
    open_lesson(page, "executive", "exec.market")
    assert "only 1%" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("size", "one", "range"):
        act(page, f"l-item-exec.market|{item}")
        fill_expected(page, f"ex:exec.market/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "exec.market"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []



def test_a_year_is_not_compared_with_a_month(page):
    open_lesson(page, "executive", "exec.market")
    act(page, "l-tab-practice")
    act(page, "l-item-exec.market|one")
    raw = page.evaluate("""(seed) => import('/exercises/market.mjs').then((m) => m.marketOnePercent(Number(seed)).raw)""", str(saved(page)["pending"]["ex:exec.market/one"]["caseId"].split("-")[-1]))
    orders = round(raw["reach"] / 100 / raw["basket"])
    visits = round(orders * 100 / raw["conversion"])
    for key, value in (("orders", raw["reach"] / 100), ("visits", visits), ("times", round(visits / raw["now"], 2))):
        page.fill(f'#item input[name="{key}"]', str(value))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This is an amount in euros" in text and "Compare the same period" in text, text
