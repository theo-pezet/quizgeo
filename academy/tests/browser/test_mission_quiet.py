"""Should we win back quiet customers, from the habit to the advice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_the_quiet_customers_from_the_habit_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.quiet")
    assert "Shall we send it to all of them?" in page.locator("#main").inner_text()
    for item in ("who", "test", "money", "better"):
        act(page, f"l-item-mission.quiet|{item}")
        fill_expected(page, f"ex:mission.quiet/{item}")
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.quiet"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.quiet|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_campaign_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.quiet")
    act(page, "l-item-mission.quiet|money")
    for key, value in (("letter", "832"), ("nothing", "336"), ("change", "416")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("Everyone in this group used the voucher", "Nobody in this group had a voucher", "the change is negative", "They cost €320"):
        assert said in text, text


def test_the_brief_names_the_lessons_and_marks_the_ones_done(page):
    act(page, "mission")
    act(page, "l-lesson-mission.quiet")
    page.set_viewport_size({"width": 390, "height": 844})
    basis = page.locator("#missionBasis")
    assert "Repeat purchase" in basis.inner_text() and "each step has hints" in basis.inner_text() and "✓" not in basis.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    for lesson in ("cust.retention", "acq.incrementality"):
        act(page, f"l-lesson-{lesson}")
        first = page.evaluate("(id) => import('/content/index.mjs').then((m) => m.lessonById[id].exercises[0].id)", lesson)
        act(page, "l-tab-practice")
        act(page, f"l-item-{lesson}|{first}")
        fill_expected(page, f"ex:{lesson}/{first}")
        page.click("#item button.primary")
        act(page, "mission")
        act(page, "l-lesson-mission.quiet")
        assert "✓ practised" in basis.locator(f"[data-action='l-lesson-{lesson}']").inner_text()
    # Everything is known: no advice left to give.
    assert "each step has hints" not in basis.inner_text()
