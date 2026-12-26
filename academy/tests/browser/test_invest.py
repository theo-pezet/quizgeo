"""A purchase: the three exercises on a phone, then the simple sum of three years."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_purchase_lesson(page):
    open_lesson(page, "budgeting", "bud.invest")
    assert "net present value" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("payback", "today", "later"):
        act(page, f"l-item-bud.invest|{item}")
        fill_expected(page, f"ex:bud.invest/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "bud.invest"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []




def test_the_simple_sum_is_named(page):
    open_lesson(page, "budgeting", "bud.invest")
    act(page, "l-tab-practice")
    act(page, "l-item-bud.invest|today")
    raw = page.evaluate("""(seed) => import('/exercises/invest.mjs').then((m) => m.investToday(Number(seed)).raw)""", str(saved(page)["pending"]["ex:bud.invest/today"]["caseId"].split("-")[-1]))
    total = sum(raw["amounts"])
    for key, value in (("third", round(raw["amounts"][2] / (1 + raw["rate"] / 100), 2)), ("today", total), ("result", total - raw["price"])):
        page.fill(f'#item input[name="{key}"]', str(value))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This money comes after three" in text and "This is the simple sum" in text and "This takes the simple sum" in text, text
