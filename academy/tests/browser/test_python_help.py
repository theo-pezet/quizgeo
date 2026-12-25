"""What a beginner reads when a Python check fails without a useful message."""
from test_python import act, open_exercise, origins, page, pybrowser, run  # noqa: F401


def test_a_function_that_returns_nothing_is_explained_once(page):  # noqa: F811
    p = page
    open_exercise(p, "py0.top-campaigns")
    run(p, "def top_campaigns(campaigns, n=3, min_spend=500):\n    print(campaigns)", tests=True, ex="py0.top-campaigns")
    assert p.locator("#pyNothing").count() == 1
    assert "gave nothing back" in p.inner_text("#pyNothing") and "return" in p.inner_text("#pyNothing")
    text = p.inner_text("#pyTests")
    assert "The check failed." not in text and "must be true" in text
    # A wrong value is not a missing one.
    run(p, "def top_campaigns(campaigns, n=3, min_spend=500):\n    return []", tests=True, ex="py0.top-campaigns")
    assert p.locator("#pyNothing").count() == 0
    assert p.locator("#pyTests li.fail code").count()
    assert p.errors == [] and p.csp == []


def test_three_misses_in_a_row_point_to_the_help(page):  # noqa: F811
    p = page
    open_exercise(p, "py0.top-campaigns")
    for i in range(3):
        assert not p.locator("#pyStuck").count()
        run(p, f"def top_campaigns(campaigns, n=3, min_spend=500):\n    return [{i}]", tests=True, ex="py0.top-campaigns")
    assert "3 checks in a row without a pass. Take the next hint" in p.inner_text("#pyStuck")
    assert p.errors == [] and p.csp == []
