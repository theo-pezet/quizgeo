"""After a correction, the main button is the step that helps most."""

from conftest import act, saved
from test_lessons import fill_expected, open_lesson

SLOT = "ex:math.percentages/percent-of"


def test_a_mistake_leads_to_a_new_case_and_a_success_to_the_next_level(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    main = page.locator(".workspace .lesson button.primary")
    fill_expected(page, SLOT, wrong=True)
    page.click("#item button.primary")
    assert main.all_inner_texts() == ["New case →"]
    assert page.get_by_role("button", name="Level 2 →").is_visible(), "the next level stays open"
    case = saved(page)["attempts"][-1]["caseId"]
    main.click()
    assert saved(page)["pending"][SLOT]["caseId"] != case
    fill_expected(page, SLOT)
    page.click("#item button.primary")
    assert main.all_inner_texts() == ["Level 2 →"]
    assert page.errors == []


def test_two_misses_in_a_row_point_back_to_what_is_missing(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    for wanted in (0, 1):
        fill_expected(page, SLOT, wrong=True)
        page.click("#item button.primary")
        page.locator("#review").wait_for()
        assert page.locator("#stuck").count() == wanted
        if not wanted:
            page.locator(".workspace .lesson button.primary").click()
    text = page.inner_text("#stuck")
    assert "2 misses in a row" in text and "“Fractions and ratios”, not solved yet" in text
    page.locator("#stuck button").last.click()
    assert "Fractions and ratios" in page.inner_text("#main h1")
    assert page.errors == []
