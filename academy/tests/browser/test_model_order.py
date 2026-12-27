"""Judge an order of customers, and find what really goes together."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, run  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


@pytest.mark.parametrize("ex, words", [
    ("py9.model-rank", ["4 calls reach 75% of those who left; without a model, about 40%", "Pairs in the right order:"]),
    ("py9.model-together", ["With the lamp, the bulb is bought 2.2 times more often than usual", "With the rug, the mat is bought 2.7 times more often than usual"]),
])
def test_the_program_says_it_in_words(page, ex, words):  # noqa: F811
    open_exercise(page, ex)
    run(page, solution(page, ex), ex=ex)
    text = page.locator("main").inner_text()
    for word in words:
        assert word in text, text[-900:]
    assert "the card is bought" not in text
    check(page, ex, solution(page, ex))
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
