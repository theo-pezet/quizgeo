"""ATLAS: after three failed checks in a row, the page points to the help. Not before."""
from conftest import act
from test_atlas_forms import open_item, run_tests as run_form_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401 (fixtures)
from test_atlas_lessons import item_of, open_lesson, run_tests as run_lesson_tests


def three_misses(p, box, check):
    for _ in range(2):
        check()
        assert not p.locator(box).count()
    check()
    assert "3 checks in a row without a pass. Take the next hint" in p.inner_text(box)


def test_three_misses_point_to_the_help_and_a_pass_ends_it(jspage):
    p = jspage
    open_atlas(p)
    p.locator("[data-action='atlas-open-atlas.html-document']").first.click()

    def check_page():
        p.locator("#atlasHtml").press_sequentially("x")
        p.click("[data-action=atlas-check]")
        p.wait_for_selector("#atlasChecks")

    three_misses(p, "#atlasStuck", check_page)

    open_lesson(p, "variables-types")
    three_misses(p, "#lessonStuck", lambda: run_lesson_tests(p))
    p.fill("#atlasJsCode", item_of(p, "variables-types")["solution"])
    run_lesson_tests(p)
    assert not p.locator("#lessonStuck").count()

    open_item(p, "reading")
    three_misses(p, "#formsStuck", lambda: run_form_tests(p))
    write(p, solution(p, "reading"))
    run_form_tests(p)
    assert not p.locator("#formsStuck").count()
    assert not p.errors


def test_reviews_name_the_other_labs_only_after_work_there(jspage):
    p = jspage
    act(p, "review")
    assert not p.locator("#otherReviews").count()
    open_atlas(p)
    p.locator("[data-action='atlas-open-atlas.html-document']").first.click()
    p.locator("#atlasHtml").press_sequentially("x")
    p.click("[data-action=atlas-check]")
    p.wait_for_selector("#atlasChecks")
    act(p, "home")
    p.wait_for_selector('#today[data-today-loaded="true"]')
    act(p, "review")
    assert "ATLAS" in p.inner_text("#otherReviews") and "Python" not in p.inner_text("#otherReviews")
    p.click("#otherReviews button")
    p.wait_for_selector("#atlasPath")
    assert not p.errors
