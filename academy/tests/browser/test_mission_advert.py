"""The advert, from the Missions page to the answer, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_advert_from_the_first_week_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.locator("#advertCase [data-journey='advert-count']").click()
    assert "do not work for small shops" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("first", "page", "words", "name"):
        act(page, f"l-item-mission.advert|{item}")
        fill_expected(page, f"ex:mission.advert/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.advert"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.advert|recommend")
    assert "4/4" in page.locator("aside").inner_text()
    act(page, "mission")
    assert page.locator("#advertCase [data-journey='advert-count']").get_attribute("data-state") == "passed"
    assert page.evaluate("document.documentElement.scrollWidth") <= 390


def test_the_usual_mistakes_of_the_advert_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.advert")
    act(page, "l-item-mission.advert|name")
    for key, value in (("added", "18"), ("real", "168"), ("max", "0.61")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(0).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("what the tool counts", "The advert adds 3", "A lamp leaves €11", "20 people bought anyway"):
        assert said in text, text
