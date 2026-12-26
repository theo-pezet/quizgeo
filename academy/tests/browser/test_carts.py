"""Carts: the three exercises on a phone, then the orders that the tool counts."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_cart_lesson(page):
    open_lesson(page, "customer", "cust.carts")
    assert "An abandoned cart is not a lost order" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("steps", "reminder", "discount"):
        act(page, f"l-item-cust.carts|{item}")
        fill_expected(page, f"ex:cust.carts/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "cust.carts"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []





def test_the_orders_of_the_tool_are_named(page):
    open_lesson(page, "customer", "cust.carts")
    act(page, "l-tab-practice")
    act(page, "l-item-cust.carts|reminder")
    raw = page.evaluate("""(seed) => import('/exercises/carts.mjs').then((m) => m.cartReminder(Number(seed)).raw)""", str(saved(page)["pending"]["ex:cust.carts/reminder"]["caseId"].split("-")[-1]))
    for key, value in (("anyway", round(100 * raw["withIt"] / raw["group"], 2)), ("added", raw["claimed"]), ("result", round(raw["claimed"] * raw["leaves"] - raw["tool"], 2))):
        page.fill(f'#item input[name="{key}"]', str(value))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "Look at the other one" in text and "This is what the tool counts" in text and "This believes the tool" in text, text
