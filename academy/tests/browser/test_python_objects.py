"""First steps with classes, in a real page."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.obj-product", "Oak box: €12.50 - in stock for 50.0", ("def value(self)", "def value()"), "Look for a missing self"),
    ("py9.obj-basket", "Emil 0", ("self.lines = []", "lines = []"), "lines"),
    ("py9.obj-stock", "Refused: Only 6 left: Oak lamp.", ("number > self.quantity", "number > 99"), "must be refused"),
    ("py9.obj-data", "Order(number=1043, country='DE', total=36, gift=True) delivery: 9", ("@dataclass\n", ""), "Write @dataclass on the line just above class Order"),
    ("py9.obj-parent", "Delivery: €15 | Delivery: €6", ("super().price(total) + 6", "11 if total < 50 else 6"), "do not copy the prices"),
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
    assert said in p.inner_text("#main"), p.inner_text("#pyTests")
    check(p, ex, right)
    assert shown in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


def test_the_shared_list_is_seen_then_repaired(page):  # noqa: F811
    p, ex = page, "py9.obj-shared"
    open_exercise(p, ex)
    start = p.evaluate("async () => (await import('/python/content/index.mjs')).exerciseById['py9.obj-shared'].starter")
    check(p, ex, start)
    assert "Emil: ['Oak lamp', 'Oak lamp']" in p.inner_text("#pyConsole")
    assert "The list of Emil is" in p.inner_text("#pyTests")
    check(p, ex, solution(p, ex))
    assert "Emil: []" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
