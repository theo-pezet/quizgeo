"""Going further with functions, in a real page."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.fn-key", "most often returned: Oak lamp", ("key=by, reverse=True", "key=by"), "The names are"),
    ("py9.fn-yield", "the first one only: ('1044', 310.5)", ("yield number, float(amount)", "return [(number, float(amount))]"), "Use yield"),
    ("py9.fn-wrap", "a slow question about ES", ("return wrapper", "return wrapper(1)"), "without brackets"),
    ("py9.fn-once", "{'number': 1042, 'amount': 51.8}", ("total >= FREE_FROM", "total >= 50"), "FREE_FROM = 80"),
    ("py9.fn-fast", "(1043, '?')", ('names.get(order["customer"], "?")', 'names.get(order["customer"])'), "The pairs are"),
    ("py9.fn-half", "2\n3\n4", ("low = middle + 1", "low = middle"), "has looked at more than"),
    ("py9.fn-tree", "['Shop', 'Lamps', 'Floor lamps']", ("total += count_all(child)", "total += child[\"products\"]"), "For the shop, count_all gives"),
])
def test_a_wrong_answer_is_told_and_a_right_one_passes(page, ex, shown, break_it, said):  # noqa: F811
    p = page
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    assert break_it[0] in right
    # Without the example lines, which would stop on this mistake: only the function is checked.
    check(p, ex, right.replace(*break_it).split("\n@remember")[0].split("\nlines = ")[0].split("\ndays = ")[0])
    assert said in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    check(p, ex, right)
    assert shown in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))
