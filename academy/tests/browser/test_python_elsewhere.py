"""Lines that work on a computer but not here: the real workspace says so."""
import pytest

from test_python import ACADEMY, open_exercise, origins, page, pybrowser, run  # noqa: F401

PANDAS = any((ACADEMY / "python-runner" / "pyodide").glob("matplotlib-*.whl"))
needs_pandas = pytest.mark.skipif(not PANDAS, reason="pandas and matplotlib not fetched in this copy; the scientific workflow runs this test")
LINES = [
    ('name = input("Your name? ")', "input() cannot ask a question here"),
    ("pip install pandas", "for a terminal"),
    ("import requests", "requests asks a website"),
    ('import urllib.request\nurllib.request.urlopen("https://example.com")', "The workspace is closed"),
    ('import subprocess\nsubprocess.run(["ls"])', "cannot start another one"),
    ("import tkinter", "tkinter is a real package"),
]
PANDAS_LINES = [
    ('import pandas as pd\nprint(pd.DataFrame({"a": [1]}).append({"a": 2}))', "pd.concat"),
    ('import pandas as pd\npd.DataFrame({"a": [1]}).to_excel("a.xlsx")', "Excel files are not available"),
    ('import pandas as pd\nprint(pd.date_range("2026-01-01", periods=2, freq="M"))', '"M" with "ME"'),
]


def test_lines_from_a_tutorial_are_explained(page):  # noqa: F811
    open_exercise(page)
    for code, advice in LINES:
        run(page, code)
        assert advice in page.inner_text("#pyExplain"), code


@needs_pandas
def test_old_lines_of_pandas_are_explained(page):  # noqa: F811
    open_exercise(page)
    for code, advice in PANDAS_LINES:
        run(page, code)
        assert advice in page.inner_text("#pyExplain"), code


@needs_pandas
def test_show_draws_without_a_warning(page):  # noqa: F811
    open_exercise(page)
    console = run(page, 'import matplotlib.pyplot as plt\nplt.plot([1, 2])\nplt.show()\nprint("done")')
    page.wait_for_selector("#pyFigures img")
    assert "Warning" not in console and "done" in console


def test_a_query_for_another_database_is_explained(page):  # noqa: F811
    open_exercise(page)
    start = 'import sqlite3\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE orders (city TEXT, day TEXT)")\n'
    for query, advice in (
        ("SELECT TOP 5 * FROM orders", "LIMIT 5"),
        ("SELECT LEN(city) FROM orders", "LENGTH(city)"),
        ("SELECT DATE_TRUNC('month', day) FROM orders", "strftime('%Y-%m', day)"),
        ("SELECT day::date FROM orders", "belongs to PostgreSQL"),
    ):
        run(page, f'{start}print(db.execute("{query}").fetchall())')
        assert advice in page.inner_text("#pyExplain"), query
