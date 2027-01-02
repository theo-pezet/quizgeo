"""A browser that translates the page must leave the code, its output and the sheets alone."""
from conftest import act
from test_atlas_forms import js_browser, js_origins  # noqa: F401
from test_atlas_js import _make_page, open_atlas
from test_lessons import open_lesson
from test_python import open_exercise, origins, page as python_page, pybrowser, run  # noqa: F401

OPEN = """(names) => [...document.querySelectorAll(names)].filter((e) => e.translate).map((e) => e.outerHTML.slice(0, 90))"""
CODE = "pre, code, kbd, samp, table.sheet, .cm-editor"


def left_alone(p, needs):
    assert p.locator(needs).count(), needs
    assert p.evaluate(OPEN, CODE) == []
    assert p.evaluate("document.querySelector('#main h1').translate"), "the lesson itself can be translated"


def test_python_code_and_output(python_page):  # noqa: F811
    open_exercise(python_page)
    run(python_page, "print('total', 3)")
    left_alone(python_page, "#pyConsole")
    left_alone(python_page, "pre.pycode")


def test_a_sheet(page):
    open_lesson(page, "business", "fin.sheet")
    act(page, "l-tab-practice")
    left_alone(page, "table.sheet")


def test_atlas_examples(js_browser, js_origins):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    open_atlas(p)
    p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").click()
    p.wait_for_selector("#formsRun:not([disabled])")
    left_alone(p, "#main code, #main pre")
    context.close()
