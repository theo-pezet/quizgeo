"""Did the work pay, from the Missions page to the advice."""
from conftest import act, saved
from test_lessons import fill_expected


def test_did_the_work_pay_from_the_rise_to_the_answer(page):
    page.locator('#nav [data-nav="missions"]').click()
    assert "Planned" not in page.locator("#main").inner_text()
    act(page, "l-lesson-mission.proof")
    assert "Shall I sign?" in page.locator("#main").inner_text()
    for item in ("rise", "due", "worth", "next"):
        act(page, f"l-item-mission.proof|{item}")
        fill_expected(page, f"ex:mission.proof/{item}")
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.proof"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.proof|recommend")
    assert "4/4" in page.locator("aside").inner_text()


def test_the_usual_mistakes_of_the_proof_are_named(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.proof")
    act(page, "l-item-mission.proof|next")
    for key, value in (("shelves", "50.96"), ("lamp", "1.26"), ("again", "84")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    for said in ("One page costs €20", "Take away the follow-up", "already spent", "does not bring it back"):
        assert said in text, text
