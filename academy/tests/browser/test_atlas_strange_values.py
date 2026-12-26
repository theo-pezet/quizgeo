"""“NaN” or “undefined” in a wrong result is explained once, in plain words."""
from test_atlas_forms import open_item, run_tests, solution, write  # noqa: F401
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_atlas_lessons import open_lesson


def test_a_page_that_shows_undefined_says_what_it_means(jspage):  # noqa: F811
    p = jspage
    open_item(p, "steps-place")
    write(p, solution(p, "steps-place").replace("[0]", "[99]"))
    run_tests(p)
    text = p.inner_text("#formsResults")
    assert "undefined" in text and text.count("undefined means “no value here”") == 1, text
    assert p.errors == []


def test_a_function_that_gives_nothing_back_says_so_once(jspage):  # noqa: F811
    p = jspage
    open_lesson(p, "operators-metrics")
    p.fill("textarea", "function netRevenue(price, quantity, discountPercent) {\n  const net = price * quantity;\n}")
    p.click("#lessonTest")
    p.wait_for_selector("#lessonResultSaved[data-saved=saved]", timeout=30000)
    text = p.inner_text("#lessonResults")
    assert text.count("Your function gave nothing back.") == 1, text
    assert p.errors == []


def test_code_from_a_tutorial_gets_the_right_advice(jspage):  # noqa: F811
    """Tutorials wrap everything in a function: the page says what to take out."""
    p = jspage
    open_item(p, "steps-find")
    write(p, "(function () {\n" + solution(p, "steps-find") + "\n})();")
    p.click("#formsTest")
    p.locator("text=The shop's code cannot see findProduct").first.wait_for()
    p.goto(p.url)
    open_item(p, "list-catalogue")
    write(p, 'document.addEventListener("DOMContentLoaded", function () {\n' + solution(p, "list-catalogue") + "\n});")
    p.click("#formsRun")
    p.locator("text=No need to wait: the page is already there").first.wait_for()
    assert p.errors == []
    p.goto(p.url)
    open_lesson(p, "dom-selecting")
    p.fill("#atlasJsCode", 'const a = document.getElementById("add-item");\nconsole.log(a);')
    p.click("#lessonTest")
    p.locator("text=with a # before the id").first.wait_for()
    assert p.errors == []
