"""The best month ever, from the record to the answer about December."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_record_from_the_orders_to_the_letter(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "l-lesson-mission.record")
    assert "There is less money in the bank than in October" in page.locator("#main").inner_text()
    for item in ("sales", "returns", "adverts", "december"):
        act(page, f"l-item-mission.record|{item}")
        fill_expected(page, f"ex:mission.record/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.record"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.record|recommend")
    page.fill("#missionText", "Let us not repeat this offer.")
    page.locator("form:has(#missionText) button.primary").click()
    assert "the month left almost nothing" not in page.locator("#main").inner_text()
    page.get_by_role("button", name="Show the model answer").click()
    page.get_by_text("the month left almost nothing").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.errors == []


def test_reading_the_returns_too_early_is_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.record")
    act(page, "l-item-mission.record|returns")
    for key, value in (("today", "12.75"), ("back", "104"), ("october", "10800"), ("november", "8096")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(1).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("Do not take the average of the four shares", "This is until today", "Take away the cost of the 50 returns", "More parcels will come back", "Nobody knows yet"):
        assert said in text, text
