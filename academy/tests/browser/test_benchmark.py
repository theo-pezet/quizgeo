"""Comparing the shop with the others: the three exercises on a phone."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_benchmark_lesson(page):
    open_lesson(page, "executive", "exec.benchmark")
    assert "benchmark" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("share", "mix", "gap"):
        act(page, f"l-item-exec.benchmark|{item}")
        fill_expected(page, f"ex:exec.benchmark/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "exec.benchmark"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []
