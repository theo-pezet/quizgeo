"""What a click is worth, and a newsletter in euros: right, wrong, on a phone."""
import pytest
from conftest import act, saved
from test_lessons import fill_expected, open_lesson

LESSONS = [("acquisition", "acq.click-value", ("value", "words", "bid")), ("customer", "cust.email", ("rates", "compare", "more"))]


@pytest.mark.parametrize("chapter,lesson,items", LESSONS)
def test_a_channel_lesson_on_a_phone(page, chapter, lesson, items):
    open_lesson(page, chapter, lesson)
    act(page, "l-tab-practice")
    page.set_viewport_size({"width": 390, "height": 844})
    for item in items:
        act(page, f"l-item-{lesson}|{item}")
        fill_expected(page, f"ex:{lesson}/{item}")
        assert page.evaluate("document.documentElement.scrollWidth") <= 390, item
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == lesson]
    assert len(results) == 3 and all(set(a["results"].values()) == {"correct"} for a in results)
    assert page.errors == []


def test_the_total_of_the_longest_list_is_named(page):
    open_lesson(page, "customer", "cust.email")
    act(page, "l-tab-practice")
    act(page, "l-item-cust.email|compare")
    seed = saved(page)["pending"]["ex:cust.email/compare"]["caseId"].split("-")[-1]
    raw = page.evaluate("(seed) => import('/exercises/channels.mjs').then((m) => m.emailCompare(Number(seed)).raw)", seed)
    page.fill('#item input[name="lamps"]', str(raw["a"] * raw["brings"]))
    page.fill('#item input[name="desk"]', str(raw["b"] * raw["brings"]))
    page.locator("#item input[type=radio]").nth(2).check()
    page.click("#item button.primary")
    text = page.locator("#review").inner_text()
    assert "This is the total" in text and "they are different" in text, text
