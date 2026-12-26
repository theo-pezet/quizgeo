"""Writing a recommendation with the figures of the steps in sight, on a phone."""
from conftest import act
from test_lessons import fill_expected, open_lesson


def test_the_figures_of_the_corrections_follow_to_the_recommendation(page):
    page.set_viewport_size({"width": 390, "height": 844})
    open_lesson(page, "experimentation", "mission.exp")
    act(page, "l-item-mission.exp|recommend")
    figures = page.locator("#missionFigures")
    figures.locator("summary").click()
    assert figures.get_by_role("button", name="Open this step").count() == 4
    figures.get_by_role("button", name="Open this step").nth(1).click()
    fields = fill_expected(page, "ex:mission.exp/tests", wrong=True)
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    act(page, "l-item-mission.exp|recommend")
    figures.locator("summary").click()
    shown = figures.locator("dl")
    assert shown.count() == 1
    assert [t.strip() for t in shown.locator("dt").all_inner_texts()] == [f["label"] for f in fields]
    # The value of the correction, not the wrong answer.
    assert shown.locator("dd").all_inner_texts() == [str(f["expected"]) if f["type"] != "choice" else f["options"][f["expected"]] for f in fields]
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.errors == []


def test_the_dossier_of_the_experiments_is_read_whole_on_a_phone(page):
    """Its last column, what the team says, was outside the screen, and its
    sentences were aligned on the right."""
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.exp")
    table = page.locator(".cardtable")
    note = table.locator("tbody tr").first.locator("td").last
    assert note.evaluate("(e) => getComputedStyle(e).textAlign") == "left"
    page.set_viewport_size({"width": 390, "height": 844})
    assert "Experiment dossier" in table.locator("caption").inner_text()
    assert "Clear winner" in note.inner_text() and note.get_attribute("data-label") == "Notes from the team"
    box = note.bounding_box()
    assert box["x"] >= 0 and box["x"] + box["width"] <= 390
    assert table.evaluate("(t) => t.scrollWidth <= t.parentElement.clientWidth")
    assert page.locator("#crumb").inner_text() == "Experimentation Review"
