"""From the Library, one button goes back to the exercise that was open."""
from conftest import act
from test_lessons import open_lesson


def library(p):
    act(p, "book")
    p.wait_for_selector("[role=tablist][aria-label='Library sections']")


def test_back_to_the_open_exercise_even_after_a_reload(page, base_url):
    library(page)
    assert page.get_by_role("button", name="← Return").count() == 0, "nothing is open yet"
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    question = page.inner_text("#item")
    for again in (False, True):
        if again:
            page.reload()
            page.wait_for_selector("#nav button", state="attached")
        library(page)
        page.get_by_role("button", name="← Return to Percentages").click()
        page.wait_for_selector("#item")
        assert page.inner_text("#item") == question
    act(page, "home")
    assert "undefined" not in page.inner_text("main")
    assert not page.errors
