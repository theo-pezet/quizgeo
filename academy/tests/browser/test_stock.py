"""Stock: the three exercises on a phone, then the slip of the shelf that still looks full."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_stock_lesson(page):
    open_lesson(page, "budgeting", "bud.stock")
    assert "order point" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("point", "order", "empty"):
        act(page, f"l-item-bud.stock|{item}")
        fill_expected(page, f"ex:bud.stock/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "bud.stock"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_waiting_for_the_empty_shelf_is_too_late(page):
    open_lesson(page, "budgeting", "bud.stock")
    act(page, "l-tab-practice")
    act(page, "l-item-bud.stock|point")
    raw = page.evaluate("""(seed) => import('/exercises/stock.mjs').then((m) => m.stockPoint(Number(seed)).raw)""", str(saved(page)["pending"]["ex:bud.stock/point"]["caseId"].split("-")[-1]))
    page.fill('#item input[name="usual"]', str(raw["day"] * raw["wait"]))
    page.fill('#item input[name="safety"]', str(raw["busy"]))
    page.fill('#item input[name="days"]', str(raw["stock"] // raw["day"]))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "only what goes beyond an average period" in text and "On that day, the shelf is empty" in text, text
