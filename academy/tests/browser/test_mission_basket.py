"""The bigger basket, from the Missions page to the advice, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_bigger_basket_from_the_orders_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.basket")
    assert "Shall I say yes?" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("order", "chance", "visitor", "worth"):
        act(page, f"l-item-mission.basket|{item}")
        fill_expected(page, f"ex:mission.basket/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.basket"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.basket|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_basket_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.basket")
    act(page, "l-item-mission.basket|chance")
    for key, value in (("one", "0.08"), ("low", "2.16"), ("high", "4.16")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").last.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("its square root", "write a minus sign", "Start from the €2", "not about each customer"):
        assert said in text, text
