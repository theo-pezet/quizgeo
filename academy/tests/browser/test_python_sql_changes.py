"""Changing a database in a real page: a change that is not saved, or only half done, is told."""
import pytest

from test_python import HAS_PYODIDE, act, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_questions import _open
from test_python_sql import check, solution


@pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.sql-price", "(1, 'Oak lamp', 49.0)", ("    with conn:", "    if True:"), "was not saved"),
    ("py9.sql-forget", "(1, 2)", ("SET name = NULL, email = NULL", "SET email = NULL"), "must be NULL"),
    ("py9.sql-slow", "SEARCH orders USING INDEX", (" ON orders (placed)", " ON orders (amount)"), "column placed"),
])
def test_a_wrong_answer_is_told_and_a_right_one_passes(page, ex, shown, break_it, said):  # noqa: F811
    p = page
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    assert break_it[0] in right
    check(p, ex, right.replace(*break_it))
    assert said in p.inner_text("#pyTests")
    check(p, ex, right)
    assert shown in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


def test_the_window_is_read_on_a_phone(page):  # noqa: F811
    page.set_viewport_size({"width": 390, "height": 844})
    _open(page, "py9.sql-every-price")
    act(page, "py-pane-main")
    for name, place in (("q_all", 0), ("q_undo", 0), ("q_look", 3), ("q_null", 1), ("q_twice", 2), ("q_night", 1)):
        page.locator(f'#pyQuestions input[name="{name}"][value="{place}"]').check()
    act(page, "py-answer-py9.sql-every-price")
    assert "5 / 6 right" in page.inner_text("#pyStatus")
    assert "It changes the rows that it is told to change" in page.inner_text("#pyQuestions")
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
