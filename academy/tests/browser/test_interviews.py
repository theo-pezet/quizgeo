"""Interviews: the three exercises on a phone, then the mentions taken for people."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_interviews_lesson(page):
    open_lesson(page, "statistics", "stat.interviews")
    assert "user research" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("enough", "people", "repair"):
        act(page, f"l-item-stat.interviews|{item}")
        fill_expected(page, f"ex:stat.interviews/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "stat.interviews"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_mentions_are_not_people(page):
    open_lesson(page, "statistics", "stat.interviews")
    act(page, "l-tab-practice")
    act(page, "l-item-stat.interviews|people")
    raw = page.evaluate("""(seed) => import('/exercises/interviews.mjs').then((m) => m.peopleOrMentions(Number(seed)).raw)""", str(saved(page)["pending"]["ex:stat.interviews/people"]["caseId"].split("-")[-1]))
    for key in ("first", "second"):
        page.fill(f'#item input[name="{key}"]', str(round(100 * raw[key]["times"] / raw["n"], 2)))
    page.locator('#item input[type="radio"]').first.check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This divides the mentions by the people" in text, text
