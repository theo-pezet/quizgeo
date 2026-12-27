"""Good orders, empty account: from the lowest month to the letter."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_winter_from_the_account_to_the_letter(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "l-lesson-mission.winter")
    assert "Can we pay for all this?" in page.locator("#main").inner_text()
    for item in ("usual", "hotel", "adverts", "help"):
        act(page, f"l-item-mission.winter|{item}")
        fill_expected(page, f"ex:mission.winter/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.winter"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.winter|recommend")
    page.fill("#missionText", "Yes, if the hotel signs.")
    page.locator("form:has(#missionText) button.primary").click()
    assert "Yes to both, if the hotel" not in page.locator("#main").inner_text()
    page.get_by_role("button", name="Show the model answer").click()
    page.get_by_text("Yes to both, if the hotel").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.errors == []


def test_counting_the_hotel_money_too_early_is_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.winter")
    act(page, "l-item-mission.winter|hotel")
    for key, value in (("earn", "12000"), ("november", "-1600"), ("december", "19400")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(1).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("This is what the hotel pays", "The hotel pays in February", "Nothing shows it"):
        assert said in text, text
