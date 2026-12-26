"""Surveys: the three exercises on a phone, then the slips of the score."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_survey_lesson(page):
    open_lesson(page, "statistics", "stat.survey")
    assert "Net Promoter Score" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("score", "silent", "change"):
        act(page, f"l-item-stat.survey|{item}")
        fill_expected(page, f"ex:stat.survey/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "stat.survey"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_the_slips_of_the_score_are_named(page):
    open_lesson(page, "statistics", "stat.survey")
    act(page, "l-tab-practice")
    act(page, "l-item-stat.survey|score")
    raw = page.evaluate("""(seed) => import('/exercises/survey.mjs').then((m) => m.surveyScore(Number(seed)).raw)""", str(saved(page)["pending"]["ex:stat.survey/score"]["caseId"].split("-")[-1]))
    answers = raw["high"] + raw["middle"] + raw["low"]
    page.fill('#item input[name="rate"]', str(round(100 * answers / raw["sent"], 2)))
    page.fill('#item input[name="low"]', str(round(100 * raw["low"] / raw["sent"], 2)))
    page.fill('#item input[name="score"]', str(round(100 * raw["high"] / answers, 2)))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "Divide by the number of answers" in text and "Take away the share of 0 to 6" in text, text
