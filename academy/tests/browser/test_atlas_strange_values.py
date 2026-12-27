"""“NaN” or “undefined” in a wrong result is explained once, in plain words."""
import re

from test_atlas_forms import open_item, run_tests, solution, write  # noqa: F401
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_atlas_lessons import item_of, open_lesson, run_tests as run_lesson_tests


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


def test_one_listener_for_the_whole_cart_is_a_right_answer(jspage):  # noqa: F811
    """A click goes up to the parents, and event.target is the button itself (D-329)."""
    p = jspage
    open_lesson(p, "dom-interactive-cart")
    code = item_of(p, "dom-interactive-cart")["solution"]
    parts = re.findall(r"(\w+)\.addEventListener\('click', function \(\) \{\n(.*?)\n\}\);\n?", code, re.S)
    assert len(parts) == 3
    for name, body in parts:
        code = code.replace(f"{name}.addEventListener('click', function () {{\n{body}\n}});", "")
    code += "\ndocument.querySelector('main').addEventListener('click', function (event) {\n" + "\n".join(f"  if (event.target === {name}) {{\n{body}\n  }}" for name, body in parts) + "\n});\n"
    p.fill("#atlasJsCode", code)
    run_lesson_tests(p)
    assert "All checks passed." in p.inner_text("#lessonVerdict"), code
    assert p.errors == []
