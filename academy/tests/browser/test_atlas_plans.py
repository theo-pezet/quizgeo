"""Projects show a way to build them, and tick the steps that work."""
from phone import open_item_on_phone
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401


def test_steps_are_ticked_by_the_tests(jspage):  # noqa: F811
    p = jspage
    open_item(p, "checkout")
    steps = p.locator("#formsPlanSteps li")
    assert steps.count() == 4 and p.locator("#formsPlanSteps li[data-done=true]").count() == 0
    # Without its submit, the checkout has only its first step.
    code = solution(p, "checkout")
    start = code.index('form.addEventListener("submit"')
    write(p, code[:start] + "update();\n")
    run_tests(p)
    assert [s.get_attribute("data-done") for s in steps.all()] == ["true", "false", "false", "false"]
    assert "Works." in steps.first.inner_text() and "Checks:" in steps.last.inner_text()
    assert "The errors." in p.inner_text("#formsNextStep")
    write(p, code)
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    assert p.locator("#formsPlanSteps li[data-done=true]").count() == 4 and p.locator("#formsNextStep").count() == 0
    # The plan is not help: the project still counts as done on your own.
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    p.locator("#formsHistoryPanel summary").click()
    p.locator("#formsHistory", has_text="on your own").wait_for()
    assert p.errors == []


def test_a_step_without_check_says_what_to_do(jspage):  # noqa: F811
    p = jspage
    open_item(p, "measure-report")
    assert "press Run page and look" in p.locator("#formsPlanSteps li").first.inner_text()
    open_item(p, "measure-split")
    assert p.locator("#formsPlan").count() == 0
    p.set_viewport_size({"width": 320, "height": 800})
    open_item_on_phone(p, "list-shop")
    assert p.evaluate("document.documentElement.scrollWidth") <= 320
    assert p.errors == []
