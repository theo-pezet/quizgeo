"""Who made the sale, from the Missions page to the advice, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_who_made_the_sale_from_the_claims_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.claims")
    assert "Who is right?" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("sum", "rules", "off", "decide"):
        act(page, f"l-item-mission.claims|{item}")
        fill_expected(page, f"ex:mission.claims/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.claims"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.claims|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_claims_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.claims")
    act(page, "l-item-mission.claims|off")
    for key, value in (("social", "1400"), ("search", "180")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").last.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("what the tool claims", "one half and for three months", "500 met only search"):
        assert said in text, text
