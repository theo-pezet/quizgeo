"""What a promotion costs: the usual wrong answers are named, on a phone too."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_and_the_usual_slips(page):
    open_lesson(page, "business", "fin.promotions")
    assert "last 30 days" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("volume", "result", "delivery"):
        act(page, f"l-item-fin.promotions|{item}")
        fill_expected(page, f"ex:fin.promotions/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "fin.promotions"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_ten_percent_off_is_not_ten_percent_more_orders(page):
    open_lesson(page, "business", "fin.promotions")
    act(page, "l-tab-practice")
    act(page, "l-item-fin.promotions|volume")
    raw = page.evaluate("""(seed) => import('/exercises/promotion.mjs').then((m) => m.promoVolume(Number(seed)).raw)""", str(saved(page)["pending"]["ex:fin.promotions/volume"]["caseId"].split("-")[-1]))
    brings = raw["price"] - raw["cost"]
    page.fill('#item input[name="before"]', str(brings))
    page.fill('#item input[name="after"]', str(brings * (100 - raw["off"]) / 100))
    page.fill('#item input[name="need"]', str(-(-raw["orders"] * (100 + raw["off"]) // 100)))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "The discount is on the price" in text and "more orders are not enough" in text, text
