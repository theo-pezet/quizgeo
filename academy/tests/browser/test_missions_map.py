"""The Missions page is long: its first lines say what it holds."""
from conftest import act
from test_lessons import fill_expected


def test_the_map_leads_to_each_part_and_counts_what_is_done(page):
    page.locator('#nav [data-nav="missions"]').click()
    rows = page.locator("#missionsMap button")
    names = [text.split("\n")[0] for text in rows.all_inner_texts()]
    assert len(names) == 4
    page.set_viewport_size({"width": 390, "height": 844})
    for i, name in enumerate(names):
        rows.nth(i).click()
        assert page.evaluate("document.activeElement.tagName + document.activeElement.textContent") == "H2" + name
        assert page.evaluate("Math.abs(document.activeElement.getBoundingClientRect().top)") < 300
    assert "0 of 10 done" in page.inner_text("#missionsMap")
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    act(page, "l-lesson-mission.drafts")
    for item in ("read", "trial", "cost", "skip"):
        act(page, f"l-item-mission.drafts|{item}")
        fill_expected(page, f"ex:mission.drafts/{item}")
        page.click("#item button.primary")
    act(page, "l-item-mission.drafts|recommend")
    page.fill("#missionText", "Not tonight: someone reads every text first.")
    page.locator("form:has(#missionText) button.primary").click()
    act(page, "mission")
    assert "1 of 10 done" in page.inner_text("#missionsMap")
