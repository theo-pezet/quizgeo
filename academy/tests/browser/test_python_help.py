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


def test_a_check_stopped_by_a_python_error_says_how_to_fix_it_once(page):  # noqa: F811
    p = page
    open_exercise(p, "py0.top-campaigns")
    run(p, "def top_campaigns(campaigns, n=3, min_spend=500):\n    best = []\n    for i in len(campaigns):\n        best.append(i)\n    return best", tests=True, ex="py0.top-campaigns")
    text = p.inner_text("#pyTests")
    assert "'int' object is not iterable (line 3 of your code)" in text
    assert text.count("write “for item in values”") == 1, "several checks, one cause, one advice"
    run(p, "def top_campaigns():\n    return []", tests=True, ex="py0.top-campaigns")
    assert "Take the def line of the start code again." in p.inner_text("#pyTests")
    assert p.errors == [] and p.csp == []


def test_a_long_brief_is_a_list_that_fits_a_phone(page):  # noqa: F811
    from phone import unfold_and_click

    p = page
    for width in (320, 390):
        p.set_viewport_size({"width": width, "height": 844})
        for ex, items in (("py6.transform", 12), ("py2.traceback-chain", 0), ("py4.ab-test", 12)):
            act(p, "lab")
            p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
            unfold_and_click(p, "py-open-" + ex)
            rules = p.locator(".pyrules")
            rules.wait_for()
            assert rules.locator("li").count() >= items
            assert p.evaluate("document.documentElement.scrollWidth") <= width
            assert rules.evaluate("(e) => [...e.querySelectorAll('pre, li, p')].every((x) => x.scrollWidth <= x.clientWidth + 1)"), ex
    # A shorter brief shows its code as code.
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    unfold_and_click(p, "py-open-py0.pacing")
    assert "pacing(budget, days)" in p.locator(".pybrief code").all_inner_texts()
    assert p.errors == []
