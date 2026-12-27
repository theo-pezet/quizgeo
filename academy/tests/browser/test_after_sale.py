"""Pictures, returns, help, tools that do not agree: a price, posts: the exercises on a phone."""
import pytest

from conftest import act, saved
from test_lessons import fill_expected, open_lesson


@pytest.mark.parametrize("chapter,lesson,words,items", [
    ("business", "fin.pricing", "is called the price elasticity", ("floor", "three", "pack")),
    ("acquisition", "acq.social", "is often called organic", ("seen", "cost", "keep")),
    ("customer", "cust.inbox", "SPF is the list of the servers", ("spam", "where", "silent")),
    ("executive", "exec.incident", "Developers call this an incident", ("cost", "minutes", "clock")),
    ("budgeting", "bud.balance", "A company has three financial statements.", ("sheet", "where", "burn")),
    ("executive", "exec.flow", "Little's law says it in one line", ("time", "wait", "date")),
    ("acquisition", "acq.local", "This is local search", ("count", "stars", "reach")),
    ("acquisition", "acq.images", "You do not have every right", ("cost", "rights", "true")),
    ("customer", "cust.returns", "is called the return rate", ("cost", "why", "free")),
    ("customer", "cust.help", "This is often called the contact rate", ("cost", "reasons", "bot")),
    ("advanced", "ana.tools", "they do not count the same thing", ("gap", "sum", "drop")),
])
def test_the_exercises_of_a_lesson_after_the_sale(page, chapter, lesson, words, items):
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
