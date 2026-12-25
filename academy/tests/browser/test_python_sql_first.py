"""The four first SQL queries in a real page: the solution passes, a query cut
short does not, and each one leads to the next."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
FIRST = {  # exercise: a slip in its solution
    "py8.first-columns": ("SELECT ", "SELECT id, "),
    "py8.first-rows": ("WHERE", "-- WHERE"),
    "py8.first-order": ("DESC", ""),
    "py8.first-count": ("COUNT(*)", "COUNT(*) + 1"),
}


@pytest.mark.parametrize("ex", FIRST)
def test_a_first_query(page, ex):  # noqa: F811
    p = page
    open_exercise(p, ex)
    right = solution(p, ex)
    old, new = FIRST[ex]
    assert old in right, right
    check(p, ex, right.replace(old, new))
    assert "Fix one test at a time" in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    check(p, ex, right)
    assert "Fix one test at a time" not in p.inner_text("#pyTests")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
