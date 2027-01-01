"""Should the lamp cost more? The mission step by step, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_mission_from_the_wood_to_the_month(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.price")
    assert "less dangerous" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("wood", "lose", "trial", "month"):
        act(page, f"l-item-mission.price|{item}")
        fill_expected(page, f"ex:mission.price/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.price"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.price|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.price")
    act(page, "l-item-mission.price|trial")
    for key, value in (("south", "8"), ("alone", "226"), ("effect", "-17.2")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(0).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("write a minus sign", "The north is smaller", "still holds the season", "The south lost 8% too"):
        assert said in text, text


def test_a_long_correction_starts_with_its_verdict_on_a_phone(page):
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "mission")
    act(page, "l-lesson-mission.price")
    act(page, "l-item-mission.price|trial")
    for key, value in (("south", "8"), ("alone", "226"), ("effect", "-17.2")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(0).check()
    page.click("#item button.primary")
    verdict = page.locator("#review h2").bounding_box()
    assert "0/4 correct" in page.locator("#review h2").inner_text()
    assert 0 <= verdict["y"] <= 400
    assert page.locator("#review").bounding_box()["height"] > 844, "this case is about a correction taller than the screen"
