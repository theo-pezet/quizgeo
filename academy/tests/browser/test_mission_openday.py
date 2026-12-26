"""The open day, from the Missions page to the advice, then its usual mistakes."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_open_day_from_the_links_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.locator("#opendayCase [data-journey='openday-count']").click()
    assert "Do you agree?" in page.locator("#main").inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("channels", "came", "spent", "again"):
        act(page, f"l-item-mission.openday|{item}")
        fill_expected(page, f"ex:mission.openday/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.openday"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.openday|recommend")
    assert "4/4" in page.locator("aside").inner_text()
    act(page, "mission")
    assert page.locator("#opendayCase [data-journey='openday-count']").get_attribute("data-state") == "passed"
    assert page.evaluate("document.documentElement.scrollWidth") <= 390


def test_the_usual_mistakes_of_the_open_day_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.openday")
    act(page, "l-item-mission.openday|came")
    for key, value in (("growth", "34.07"), ("last", "25"), ("share", "65"), ("points", "10")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(2).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("Growth starts from last year", "people who did not come", "write a minus sign", "10 points, from 75% to 65%"):
        assert said in text, text
