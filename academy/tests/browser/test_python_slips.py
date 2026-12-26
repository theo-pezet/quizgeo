"""A small slip, in the workspace's own Python: the advice names that slip."""
from test_python import act, open_exercise, origins, page, pybrowser, run  # noqa: F401

SLIPS = [
    ("def f():\n    Return 2", "writes return without a capital"),
    ("def f():\n    retrn 2", "return"),
    ("d = {\"a\": 1}\nx = int(d[\"a\")", "Add ] before this )"),
    ("rows = [1, 2]\nkept = [r for r in rows if r = 1]", "write == (two signs)"),
    ("d = {\"a\": \"1\" \"b\": \"2\"}", "comma"),
    ("rows = []\nrowsappend(1)", "A dot is missing: rows.append"),
    ("a = 1\nif (a > 0) {\n    print(a)\n}", "no { } around a block"),
    ("price = 3\nprint(Total: €\", price)", "quote is missing on this line"),
    ("from math impot sqrt", "import"),
    ("name = \" a \"\nok = name.strip( == \"a\"", "one ) is missing"),
]


def test_each_slip_gets_its_own_advice(page):  # noqa: F811
    open_exercise(page)
    missed = []
    for code, advice in SLIPS:
        run(page, code)
        said = page.inner_text(".pyexplain")
        if advice not in said:
            missed.append((code, said, page.inner_text("#pyConsole")))
    assert missed == []
    assert page.errors == []


def test_a_slip_in_a_query_is_named_too(page):  # noqa: F811
    open_exercise(page, "py8.first-columns")
    code = page.input_value("#pyCode")
    for query, advice in [("SELECT name, price FRM products", "Did you mean FROM?"), ("SELECT productsname FROM products", "A dot is missing: products.name")]:
        start, end = code.index('"""'), code.rindex('"""')
        run(page, code[:start] + '"""\n' + query + "\n" + code[end:], ex="py8.first-columns")
        assert advice in page.inner_text(".pyexplain"), page.inner_text("#pyConsole")
    assert page.errors == []


def test_a_wrong_result_points_to_the_line(page):
    open_exercise(page, "py0.daily-spend")
    code = "def summarise(daily_spend):\n    total = 0\n    best_day = 2\n    for amount in daily_spend:\n        total += amount\n        return total, best_day\n"
    run(page, code, tests=True, ex="py0.daily-spend")
    slip = page.locator("#pySlip")
    slip.wait_for(timeout=30000)
    assert slip.inner_text().startswith("→ Look at line 6. This return is inside the loop")
    # The same loop with an error of Python: its own advice is enough.
    run(page, code.replace("total += amount", "total += amont"), tests=True, ex="py0.daily-spend")
    page.locator("#pyTests .fail", has_text="amont").first.wait_for(timeout=30000)
    assert page.locator("#pySlip").count() == 0
    # Right code: nothing to look at.
    run(page, "def summarise(daily_spend):\n    best = max(daily_spend)\n    return sum(daily_spend), daily_spend.index(best) + 1\n", tests=True, ex="py0.daily-spend")
    page.locator("#pyTests .pass").first.wait_for(timeout=30000)
    assert page.locator("#pySlip").count() == 0
