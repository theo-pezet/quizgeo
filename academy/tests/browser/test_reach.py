"""Reach, frequency and being known: the three exercises on a phone."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_reach_lesson(page):
    open_lesson(page, "acquisition", "acq.reach")
    assert "brand awareness" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("people", "two", "known"):
        act(page, f"l-item-acq.reach|{item}")
        fill_expected(page, f"ex:acq.reach/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "acq.reach"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []
