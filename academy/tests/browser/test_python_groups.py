"""Clustering by hand, in a real page: one clue forgotten, then the right answer."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_a_forgotten_clue_is_seen_and_the_groups_are_shown(page):  # noqa: F811
    p, ex = page, "py9.model-groups"
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    check(p, ex, right.replace(" + (y - cy) ** 2", ""))
    assert "The numbers of the groups" in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "group 1: 2 customers, often 8.5, spend 2.5" in p.inner_text("#pyConsole")
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))
