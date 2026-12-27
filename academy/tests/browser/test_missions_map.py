"""The Missions page is long: its first lines say what it holds."""
from conftest import act
from test_lessons import fill_expected


def test_the_map_leads_to_each_part_and_counts_what_is_done(page):
    page.locator('#nav [data-nav="missions"]').click()
    rows = page.locator("#missionsMap button")
    names = [text.split("\n")[0] for text in rows.all_inner_texts()]
    assert len(names) == 7
    page.set_viewport_size({"width": 390, "height": 844})
    for i, name in enumerate(names):
        rows.nth(i).click()
        assert page.evaluate("document.activeElement.tagName + document.activeElement.textContent") == "H2" + name
        assert page.evaluate("Math.abs(document.activeElement.getBoundingClientRect().top)") < 300
    assert "0 of 19 done" in page.inner_text("#missionsMap")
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
    assert "1 of 19 done" in page.inner_text("#missionsMap")


def test_on_a_phone_only_the_next_step_of_a_case_is_told_in_full(page):
    page.locator('#nav [data-nav="missions"]').click()
    why = page.locator("#mondayCase .listrow small:first-of-type")
    assert [why.nth(i).is_visible() for i in range(why.count())] == [True, True, True]
    page.set_viewport_size({"width": 390, "height": 844})
    assert [why.nth(i).is_visible() for i in range(why.count())] == [True, False, False]
    rows = page.locator("#mondayCase .listrow")
    assert all(rows.nth(i).locator("small").nth(1).is_visible() for i in range(rows.count()))
    assert page.locator('#mondayCase [aria-current="step"]').count() == 1


def test_on_a_phone_not_started_is_kept_for_screen_readers_only(page):
    page.locator('#nav [data-nav="missions"]').click()
    page.set_viewport_size({"width": 390, "height": 844})
    marks = page.locator("#main .status-new")
    assert marks.count() >= 25
    assert all(w <= 1 for w in marks.evaluate_all("(all) => all.map((m) => m.getBoundingClientRect().width)"))
    assert "Not started" in page.locator("#financeMissions .listrow").first.inner_text()
    page.set_viewport_size({"width": 1280, "height": 900})
    assert marks.first.bounding_box()["width"] > 40
