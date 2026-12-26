"""Do AI assistants recommend us? The mission step by step, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_mission_from_the_questions_to_the_price(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.answers")
    assert "Shall I sign?" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("asked", "chance", "brings", "price"):
        act(page, f"l-item-mission.answers|{item}")
        fill_expected(page, f"ex:mission.answers/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.answers"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.answers|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.answers")
    act(page, "l-item-mission.answers|chance")
    for key, value in (("rise", "42.86"), ("low", "2.46"), ("high", "5.78")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(0).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("In points, subtract the two shares", "write a minus sign", "not multiplied by 1.96", "43% is the growth"):
        assert said in text, text
