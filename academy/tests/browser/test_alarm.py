"""The alarm that is usually wrong: three exercises on a phone, then the slip that everybody makes."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_alarm_lesson(page):
    open_lesson(page, "statistics", "stat.alarm")
    assert "base rate" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("count", "cost", "place"):
        act(page, f"l-item-stat.alarm|{item}")
        fill_expected(page, f"ex:stat.alarm/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "stat.alarm"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_the_question_turned_round_is_named(page):
    open_lesson(page, "statistics", "stat.alarm")
    act(page, "l-tab-practice")
    act(page, "l-item-stat.alarm|count")
    seed = saved(page)["pending"]["ex:stat.alarm/count"]["caseId"].split("-")[-1]
    raw = page.evaluate("""(seed) => import('/exercises/alarm.mjs').then((m) => m.alarmCount(Number(seed)).raw)""", seed)
    page.fill('#item input[name="caught"]', str(raw["all"] * raw["rate"] * raw["finds"] // 10000))
    page.fill('#item input[name="falseOnes"]', str(raw["all"] * raw["wrong"] // 100))
    page.fill('#item input[name="right"]', str(raw["finds"]))
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "The question starts from the alarms" in text and "Take away the frauds first" in text, text
