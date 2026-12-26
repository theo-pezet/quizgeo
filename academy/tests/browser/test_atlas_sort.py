"""A sort that answers true or false passed every test in Academy, and does
nothing in Chrome: the learner now reads why, on the line concerned."""
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401
from phone import unfold_and_click


def test_a_sort_with_a_comparison_is_explained(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-sorting")
    right = solution(p, "list-sorting")
    write(p, right.replace("return a.price - b.price;", "return a.price > b.price;"))
    p.click("#formsTest")
    p.locator("#formsResults", has_text="must return a number, not true or false").wait_for()
    assert "All checks passed" not in p.locator("#formsResults").inner_text()
    write(p, right)
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    assert p.errors == []


def test_the_modules_with_functions_follow_the_same_rule(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    unfold_and_click(p, "atlas-lesson-open-atlas.js-variables-types")
    p.fill("#atlasJsCode", "console.log([3, 1, 2].sort(function (a, b) { return a - b; }).join());\nconsole.log([3, 1, 2].sort(function (a, b) { return a > b; }).join());")
    p.click("#lessonActions button")
    p.locator("#lessonOutputs, #lessonMessage", has_text="must return a number").first.wait_for()
    assert p.errors == []
