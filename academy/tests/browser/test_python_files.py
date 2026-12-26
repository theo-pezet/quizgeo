"""First steps with files, in a real page: the program reads and writes in /data."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.file-lines", "- The café near you is lovely", ("line.strip()", "line"), "Message 1"),
    ("py9.file-rows", "123.5", ('int(row["quantity"]) * ', ""), "is expected"),
    ("py9.file-walk", "/home/noor/shop -> /home/noor/shop/exports/june.csv", ('if name == ".."', 'if name == "up"'), "arrives at"),
    ("py9.file-write", '"Shelf, white",39.50', ("        w.writeheader()\n", ""), "The first line must hold"),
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


def test_the_invisible_sign_is_named(page):  # noqa: F811
    p, ex = page, "py9.file-french"
    open_exercise(p, ex)
    right = solution(p, ex)
    check(p, ex, right.replace("utf-8-sig", "utf-8"))
    assert p.get_by_text("open the file with encoding").first.is_visible()
    check(p, ex, right)
    assert "2214.5" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
