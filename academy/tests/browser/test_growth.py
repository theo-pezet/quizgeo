"""Automatic bids, a launch, a free trial: the nine exercises on a phone."""
import pytest

from conftest import act, saved
from test_lessons import fill_expected, open_lesson


@pytest.mark.parametrize("chapter,lesson,words,items", [
    ("acquisition", "acq.bidding", "The machine does exactly what you ask", ("target", "lower", "name")),
    ("executive", "exec.launch", "This is called cannibalisation", ("net", "first", "pay")),
    ("customer", "cust.trial", "Free is not free for you", ("cost", "card", "free")),
])
def test_the_exercises_of_a_lesson_about_growth(page, chapter, lesson, words, items):
    open_lesson(page, chapter, lesson)
    assert words in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in items:
        act(page, f"l-item-{lesson}|{item}")
        fill_expected(page, f"ex:{lesson}/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == lesson]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []
