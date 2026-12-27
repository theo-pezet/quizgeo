"""The lamp that gets too hot, from four messages to the notice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_recall_from_the_signal_to_the_message(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "l-lesson-mission.recall")
    assert "What do we do today?" in page.locator("#main").inner_text()
    for item in ("signal", "wait", "reach", "cost"):
        act(page, f"l-item-mission.recall|{item}")
        fill_expected(page, f"ex:mission.recall/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.recall"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.recall|recommend")
    page.fill("#missionText", "Unplug your Quay lamp now.")
    page.locator("form:has(#missionText) button.primary").click()
    assert "Danger of burns" not in page.locator("#main").inner_text()
    page.get_by_role("button", name="Show the model answer").click()
    page.get_by_text("Danger of burns").wait_for()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.errors == []


def test_counting_the_messages_instead_of_the_lamps_is_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.recall")
    act(page, "l-item-mission.recall|signal")
    for key, value in (("wrote", "0.33"), ("rate", "7.5"), ("hot", "4")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("This divides by all the lamps", "This counts the tests of batch A too", "These are the people who wrote", "40 lamps cannot prove this"):
        assert said in text, text
