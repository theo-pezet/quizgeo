"""A first look at a shop: the average that takes a sold-out day for a quiet one."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_from_the_wrong_average_to_the_right_one(page):  # noqa: F811
    p, ex = page, "py3.sold-out-days"
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    check(p, ex, p.input_value("#pyCode"))
    assert "4.66" in p.inner_text("#pyConsole") and "expected 8" in p.locator("#pyTests").text_content()
    check(p, ex, solution(p, ex))
    assert "(8.0, 3)" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


@pytest.mark.parametrize("ex", ["py3.money-makers", "py3.busiest", "py3.order-day"])
def test_the_model_answers_pass(page, ex):  # noqa: F811
    open_exercise(page, ex)
    check(page, ex, solution(page, ex))
    assert page.get_by_text("All tests passed on these cases").first.is_visible()
