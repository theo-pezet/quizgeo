"""Counting the shops that an assistant names, then the doubt around that count."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, slip, said", [
    ("py9.llm-named", ('re.search(r"\\b" + re.escape(shop) + r"\\b", answer, re.IGNORECASE)', "shop.lower() in answer.lower()"), "Nordhus is not Nord"),
    ("py9.llm-doubt", ("results[rng.choice(questions)]", "[rng.choice(results[rng.choice(questions)])]"), "Take all the answers of each question"),
])
def test_a_usual_slip_is_named_and_the_model_answer_passes(page, ex, slip, said):  # noqa: F811
    p = page
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    assert slip[0] in right
    check(p, ex, right.replace(*slip))
    assert said in p.locator("#pyTests").text_content()
    check(p, ex, right)
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))
