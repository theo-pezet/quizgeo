"""Plan a quarter: the three exercises on a phone, then the progress counted from zero."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_goal_lesson(page):
    open_lesson(page, "executive", "exec.goals")
    assert "key results" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("progress", "rank", "weeks"):
        act(page, f"l-item-exec.goals|{item}")
        fill_expected(page, f"ex:exec.goals/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "exec.goals"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_progress_counted_from_zero_is_explained(page):
    open_lesson(page, "executive", "exec.goals")
    act(page, "l-tab-practice")
    act(page, "l-item-exec.goals|progress")
    seed = saved(page)["pending"]["ex:exec.goals/progress"]["caseId"].split("-")[-1]
    raw = page.evaluate("(seed) => import('/exercises/goals.mjs').then((m) => m.goalProgress(Number(seed)).raw)", seed)
    page.fill('#item input[name="done"]', str(round(100 * raw["now"] / raw["target"], 2)))
    page.fill('#item input[name="time"]', str(round(100 * raw["week"] / 12, 2)))
    page.locator('#item input[type="radio"]').first.check()
    page.click("#item button.primary")
    assert "This counts from zero" in page.locator("#review").inner_text()
