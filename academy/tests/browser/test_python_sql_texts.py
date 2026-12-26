"""SQL on texts in a real page: the export can be read, a word left with its
space is explained, the clean query passes, and the phone shows it all."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_three_spellings_become_one_channel(page):  # noqa: F811
    p, ex = page, "py8.one-spelling"
    open_exercise(p, ex)
    p.locator("summary", has_text="Read /data/ads.sql").click()
    assert "FR_search_lamps" in p.locator(".ws-brief details[open] pre", has_text="CREATE TABLE").inner_text()
    right = solution(p, ex)
    check(p, ex, right.replace("LOWER(TRIM(source))", "source"))
    assert "differ only by a capital letter or a space" in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "('search', 78)" in p.inner_text("#pyConsole")
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


def test_the_country_is_cut_at_the_sign(page):  # noqa: F811
    p, ex = page, "py8.campaign-country"
    open_exercise(p, ex)
    right = solution(p, ex)
    check(p, ex, right.replace("1.0 * ", ""))
    assert "The decimals are lost" in p.inner_text("#pyTests")
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    check(p, ex, right)
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
