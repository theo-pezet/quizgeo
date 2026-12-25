"""The last exercise of a module leads to the next module, in every workspace."""
from conftest import act
from test_atlas_forms import forms, open_item, solution, write  # noqa: F401
from test_atlas_lessons import item_of, open_lesson, run_tests
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401
from test_lessons import fill_expected, open_lesson as open_lesson_page
from test_python import origins, page, pybrowser  # noqa: F401


def pass_forms(p, name):
    open_item(p, name)
    write(p, solution(p, name))
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")


def test_a_page_module_ends_on_the_first_exercise_not_passed(jspage):  # noqa: F811
    p = jspage
    pass_forms(p, "start-title")
    assert p.locator("#formsResults .module-end").count() == 0, "in the middle of a module, only the next exercise"
    pass_forms(p, "start-page")
    end = p.locator("#formsResults .module-end")
    assert "That was the last exercise of this module." in end.inner_text()
    # Exercise 2 was skipped: it is still the next step, as on the ATLAS page.
    end.get_by_role("button", name="Next: Four tags to repair").click()
    p.locator("#formsWorkspace h1", has_text="Four tags to repair").wait_for()
    assert p.errors == []


def test_a_failed_project_offers_nothing_yet(jspage):  # noqa: F811
    p = jspage
    open_item(p, "start-page")
    write(p, "<h1>Tea</h1>")
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.locator("#formsResults .module-end").count() == 0


def test_the_last_html_project_leads_on(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    last = p.evaluate("import('./atlas/content.mjs').then((m) => { const w = m.ATLAS_WORK_ITEMS.at(-1); return { id: w.id, html: w.solutionHtml, css: w.solutionCss }; })")
    act(p, "atlas-open-" + last["id"])
    p.wait_for_selector("#atlasHtml")
    assert p.locator("#atlasFeedbackPanel .module-end").count() == 0
    p.fill("#atlasHtml", last["html"])
    p.fill("#atlasCss", last["css"])
    act(p, "atlas-check")
    p.locator("#atlasFeedback .module-end .btn", has_text="Next: Structure of an HTML document").wait_for()


def test_a_javascript_module_leads_on(jspage):  # noqa: F811
    p = jspage
    name = p.evaluate("import('./atlas/js-curriculum-content.mjs').then((m) => m.ATLAS_JS_MODULE2_WORK_ITEMS.at(-1).id)").removeprefix("atlas.js-")
    open_lesson(p, name)
    p.fill("#atlasJsCode", item_of(p, name)["solution"])
    run_tests(p)
    p.locator("#lessonResults .module-end .btn", has_text="Next: ").wait_for()


def test_a_python_module_leads_to_the_next_one(page):  # noqa: F811
    p = page
    solution = p.evaluate("import('/python/content/index.mjs').then((m) => m.exerciseById['py0.budget-printout'].solution)")
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    act(p, "py-open-py0.budget-printout")
    p.wait_for_selector("#pyCode")
    p.fill("#pyCode", solution)
    p.locator("[data-action='py-test-py0.budget-printout']").first.click()
    p.get_by_role("button", name="Next:").click(timeout=60000)
    p.locator("#pyTitle", has_text=p.evaluate("import('/python/content/index.mjs').then((m) => m.exerciseById['py9.text-pieces'].title)")).wait_for()


def test_a_finance_lesson_leads_to_its_check_then_to_the_next_lesson(jspage):  # noqa: F811
    p = jspage
    lesson = p.evaluate("import('./content/index.mjs').then((m) => { return { next: m.lessonById['math.data'].title }; })")
    open_lesson_page(p, "math", "math.averages")
    act(p, "l-tab-practice")
    ids = p.evaluate("import('./content/index.mjs').then((m) => m.lessonById['math.averages'].exercises.map((x) => x.id))")
    main = p.locator(".workspace .lesson button.primary")
    for item in ids:
        act(p, f"l-item-math.averages|{item}")
        fill_expected(p, f"ex:math.averages/{item}")
        p.click("#item button.primary")
        p.locator("#review").wait_for()
    assert main.all_inner_texts() == ["Next: Quick check →"]
    main.click()
    fill_expected(p, "ex:math.averages/check")
    p.click("#item button.primary")
    p.locator("#review").wait_for()
    assert main.all_inner_texts() == [f"Next: {lesson['next']} →"]
    main.click()
    p.locator("#main h1", has_text=lesson["next"]).wait_for()
    act(p, "l-chapter-math")
    assert "3/3 practised" in p.inner_text("#main")
    assert p.errors == []
