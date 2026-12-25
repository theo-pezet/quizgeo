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
