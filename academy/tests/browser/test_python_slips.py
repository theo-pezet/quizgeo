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
