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
