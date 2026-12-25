"""Python Module 8 (SQL) in a real page: a query, a wrong result explained, an
SQL error explained, the file of the shop readable, phone width."""
import pytest

from test_python import HAS_PYODIDE, act, open_exercise, origins, page, pybrowser, saved, wait_until  # noqa: F401

pytestmark = pytest.mark.skipif(not HAS_PYODIDE, reason="Pyodide not fetched")
EX = "py8.select-where"


def solution(p, ex):
    return p.evaluate(f"import('/python/content/index.mjs').then((m) => m.exerciseById['{ex}'].solution)")


def check(p, ex, code):
    p.fill("#pyCode", code)
    runs = int(p.get_attribute("#pyStatus", "data-runs"))
    act(p, "py-test-" + ex)
    wait_until(p, f"Number(document.querySelector('#pyStatus').dataset.runs) > {runs}", timeout=60000)


def test_from_a_wrong_query_to_a_saved_pass(page):  # noqa: F811
    p = page
    open_exercise(p, EX)
    right = solution(p, EX)
    p.locator("summary", has_text="Read /data/shop.sql").click()
    assert "'Pine shelf', 'Storage', 35, 3" in p.locator(".ws-brief details[open] pre", has_text="CREATE TABLE").inner_text()
    check(p, EX, right.replace("price <= 50", "price < 50"))
    text = p.inner_text("#pyTests")
    assert "Missing: ('Desk lamp', 50)." in text, text
    check(p, EX, right.replace("FROM products", "FROM products,"))
    assert "SQL did not expect WHERE here." in p.inner_text("#pyExplain")
    check(p, EX, right)
    assert "('Oak box', 12)" in p.inner_text("#pyConsole")
    saved(p, lambda s: any(a["exerciseId"] == EX and a["ok"] for a in s["attempts"]))


def test_module_in_the_workspace_and_on_a_phone(page):  # noqa: F811
    p = page
    open_exercise(p, "py8.monday")
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    act(p, "py-home")
    p.locator("#pyPath li", has_text="Module 7: SQL: ask a database a question").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
