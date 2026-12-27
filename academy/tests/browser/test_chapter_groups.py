"""A long chapter is shown in groups, and says which lesson comes next."""
import pytest

from conftest import act
from test_lessons import fill_expected, open_lesson


@pytest.mark.parametrize("width", [320, 1280])
def test_a_long_chapter_has_groups_and_a_next_lesson(page, width):
    page.set_viewport_size({"width": width, "height": 800})
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-acquisition")
    main = page.locator("main")
    titles = main.locator("h2").all_inner_texts()
    assert titles == ["What a customer costs, and brings", "Buy clicks and videos", "Be seen without buying each click", "Sell to companies, or through others", "Professional missions"]
    assert "Next in this chapter" not in main.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    open_lesson(page, "acquisition", "acq.funnel")
    act(page, "l-tab-practice")
    act(page, "l-item-acq.funnel|ctr")
    fill_expected(page, "ex:acq.funnel/ctr")
    page.click("#item button.primary")
    act(page, "l-chapter-acquisition")
    notice = main.locator(".notice", has_text="Next in this chapter")
    assert "CPM, CPC and CPA" in notice.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    notice.get_by_role("button", name="Open the lesson").click()
    assert "CPM, CPC and CPA" in main.locator("h1").inner_text()


def test_a_short_chapter_stays_one_list(page):
    act(page, "lab")
    act(page, "lab-0")
    act(page, "l-chapter-math")
    assert page.locator("main h2").all_inner_texts() == ["Professional mission"]
