"""Selling through a marketplace or a reseller: the three exercises on a phone."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_the_three_exercises_of_the_resale_lesson(page):
    open_lesson(page, "acquisition", "acq.resale")
    assert "marketplace" in page.locator("#main").inner_text()
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in ("place", "shop", "moved"):
        act(page, f"l-item-acq.resale|{item}")
        fill_expected(page, f"ex:acq.resale/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        assert "incorrect" not in page.locator("#review").inner_text(), item
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "acq.resale"]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []
