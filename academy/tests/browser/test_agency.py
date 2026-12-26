"""Working with an agency: the three exercises on a phone."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_agency_lesson(page):
    open_lesson(page, "executive", "exec.agency")
    assert "brief" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("fee", "inside", "leave"):
        act(page, f"l-item-exec.agency|{item}")
        fill_expected(page, f"ex:exec.agency/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "exec.agency"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []
