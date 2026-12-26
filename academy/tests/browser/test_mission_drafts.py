"""Can the assistant write our product pages, from one draft to the advice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_drafts_from_one_page_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.drafts")
    assert "You need no code" in page.locator("#main").inner_text()
    for item in ("read", "trial", "cost", "skip"):
        act(page, f"l-item-mission.drafts|{item}")
        fill_expected(page, f"ex:mission.drafts/{item}")
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.drafts"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.drafts|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_drafts_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.drafts")
    act(page, "l-item-mission.drafts|cost")
    for key, value in (("minutes", "240"), ("each", "4.15"), ("saved", "2080"), ("from", "38")):
        page.fill(f'#item input[name="{key}"]', value)
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("This is only the reading", "Add the price of the draft", "someone reads it", "Round up"):
        assert said in text, text
