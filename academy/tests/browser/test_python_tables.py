"""Python console: a printed table keeps its columns on a narrow screen."""
from test_python import act, open_exercise, origins, page, pybrowser, run  # noqa: F401 (fixtures)

# As pandas prints a DataFrame of five columns.
CODE = '''print("Two campaigns, and a sentence that is much longer than the screen of a phone.")
print("""          campaign channel  clicks   cost  revenue
0  brand_search_fr  Search    1200  540.5   2100.0
1   retargeting_eu  Social     880  320.1   1500.0""")
print({"campaign": ["brand_search_fr", "retargeting_eu"], "channel": ["Search", "Social"]})
'''


def test_a_printed_table_slides_and_the_rest_folds(page):
    page.set_viewport_size({"width": 390, "height": 844})
    open_exercise(page)
    page.get_by_role("tab", name="Code").click()
    text = run(page, CODE)
    lines = text.split("\n")
    assert lines[1].split() == ["campaign", "channel", "clicks", "cost", "revenue"] and lines[2].startswith("0  brand_search_fr") and lines[4].startswith("{'campaign'")
    table = page.locator("#pyConsole .outtable")
    assert table.count() == 1 and table.inner_text() == "\n".join(lines[1:4])
    # Three lines high: nothing is folded. Wider than its box: it slides, with the keyboard too.
    high = table.evaluate("e => [e.clientHeight / parseFloat(getComputedStyle(e).lineHeight), e.scrollWidth > e.clientWidth, e.tabIndex]")
    assert high[0] < 3.9 and high[1:] == [True, 0]
    box = page.locator("#pyConsole").evaluate("e => [e.scrollWidth, e.clientWidth]")
    assert box[0] <= box[1] + 1
    assert not page.errors
