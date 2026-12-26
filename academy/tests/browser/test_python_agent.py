"""The loop of an agent: two tools, one after the other, in the real browser."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_the_model_uses_two_tools_then_answers(page):  # noqa: F811
    p, ex = page, "py9.llm-agent"
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    code = solution(p, ex)
    # A loop without a limit is stopped by the test, with a reason.
    check(p, ex, code.replace("for _ in range(steps):", "while True:"))
    assert "called again and again" in p.locator("body").inner_text()
    check(p, ex, code)
    out = p.inner_text("#pyConsole")
    assert "the model reads: oak lamp, parcel P7" in out and "Your lamp is in Lyon since Tuesday." in out, out
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


def test_meaning_and_not_words(page):  # noqa: F811
    p, ex = page, "py9.llm-meaning"
    open_exercise(p, ex)
    right = solution(p, ex)
    check(p, ex, right.replace("best, best_score = title, score", "return title"))
    assert "Refunds" in p.inner_text("#pyTests") and "Paying" in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "Do you sell chairs?   None" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()


@pytest.mark.parametrize("ex, shown, break_it, said", [
    ("py9.llm-tokens", "7 ['La', ' lamp', 'e', ' est', ' lum', 'ine', 'use']", ("size > 1", "size > 2"), "Expected"),
    ("py9.llm-dice", "0.5 {'bright': 0.88, 'small': 0.12, 'delicious': 0.0}", ("(score - best) / temperature", "score / temperature"), "too large for Python"),
    ("py9.llm-look", "lamp 0.98", ("return shares(scores)", "return scores"), "73%"),
])
def test_inside_a_model(page, ex, shown, break_it, said):  # noqa: F811
    p = page
    open_exercise(p, ex)
    right = solution(p, ex)
    check(p, ex, right.replace(*break_it))
    assert said in p.inner_text("#pyTests"), p.inner_text("#pyTests")
    check(p, ex, right)
    assert shown in p.inner_text("#pyConsole"), p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
