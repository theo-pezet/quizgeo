"""Search engines and a shop: the first reason that hides a page, the two files, and a slow page."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_from_the_wrong_reason_to_the_first_one(page):  # noqa: F811
    p, ex = page, "py9.why-hidden"
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    check(p, ex, p.input_value("#pyCode"))
    assert "KeyError" in p.inner_text("#pyConsole")
    check(p, ex, solution(p, ex))
    assert "/lamps -> blocked by robots.txt" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


@pytest.mark.parametrize("ex", ["py9.robots", "py9.sitemap", "py9.languages", "py9.moved", "py9.slow-page", "py9.intent", "py9.rivals", "py9.links-in"])
def test_the_model_answers_pass(page, ex):  # noqa: F811
    open_exercise(page, ex)
    check(page, ex, solution(page, ex))
    assert page.get_by_text("All tests passed on these cases").first.is_visible()
