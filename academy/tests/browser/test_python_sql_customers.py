"""SQL that follows people, in a real page: cohorts, and the last visit before a sale."""
import pytest

from test_python import HAS_PYODIDE, open_exercise, origins, page, pybrowser, saved  # noqa: F401
from test_python_sql import check, solution

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")


def test_a_month_that_is_too_recent_stays_empty(page):  # noqa: F811
    p, ex = page, "py8.cohorts"
    open_exercise(p, ex)
    right = solution(p, ex)
    check(p, ex, right.replace("CASE WHEN firsts.month <= '2026-04' THEN COUNT(DISTINCT later.customer_id) END", "COUNT(DISTINCT later.customer_id)"))
    assert "All tests passed" not in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "('2026-01', 1," in p.inner_text("#pyConsole")
    saved(p, lambda s: any(a["exerciseId"] == ex and a["ok"] for a in s["attempts"]))


def test_each_sale_has_one_last_visit(page):  # noqa: F811
    p, ex = page, "py8.last-visit"
    open_exercise(p, ex)
    p.locator("summary", has_text="Read /data/visits.sql").click()
    assert "CREATE TABLE visits" in p.locator(".ws-brief details[open] pre", has_text="CREATE TABLE").inner_text()
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    check(p, ex, right.replace("WHERE place = 1\n", ""))
    assert "All tests passed" not in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "('unknown', 1, 95)" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()


def test_a_question_in_two_steps(page):  # noqa: F811
    p, ex = page, "py8.two-steps"
    open_exercise(p, ex)
    check(p, ex, p.input_value("#pyCode"))
    assert "Each row must have 3 values" in p.inner_text("#pyTests")
    check(p, ex, solution(p, ex))
    assert "['orders', 'average', 'largest']" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()


def test_a_sale_keeps_the_shelf_of_its_day(page):  # noqa: F811
    p, ex = page, "py8.star"
    open_exercise(p, ex)
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    check(p, ex, right.replace("sales.day <= products.last_day", "sales.day < products.last_day"))
    assert "All tests passed" not in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "('unknown', 40)" in p.inner_text("#pyConsole") and "('Small furniture', 85)" in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()


def test_a_young_campaign_is_not_compared(page):  # noqa: F811
    p, ex = page, "py8.returns"
    open_exercise(p, ex)
    p.locator("summary", has_text="Read /data/returns.sql").click()
    assert "CREATE TABLE returns" in p.locator(".ws-brief details[open] pre", has_text="CREATE TABLE").inner_text()
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    p.set_viewport_size({"width": 1280, "height": 900})
    right = solution(p, ex)
    check(p, ex, right.replace("WHERE orders.sent <= '2026-05-31'\n", ""))
    assert "All tests passed" not in p.inner_text("#pyTests")
    check(p, ex, right)
    assert "('rugs', 2, 50.0)" in p.inner_text("#pyConsole") and "garden" not in p.inner_text("#pyConsole")
    assert p.get_by_text("All tests passed on these cases").first.is_visible()
