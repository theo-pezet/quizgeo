"""Another version never takes the place of code that could not be saved."""
import re

import pytest
from conftest import act as press
from test_atlas_forms import open_item, write
from test_atlas_js import js_browser, js_origins, jspage, open_js_workspace, select_activity  # noqa: F401
from test_atlas_versions import codes, note, open_work
from test_python import open_exercise, origins, page, pybrowser  # noqa: F401

FULL = "() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }"
KEPT = "nothing was replaced"
# A slow browser may have failed to save before the click: refused at once, in other words.
REFUSED = re.compile("nothing was replaced|your code was left as it is|not overwritten")
# Before the automatic save, and after it has failed: both happened on a slow machine.
WAITS = pytest.mark.parametrize("wait", [0, 2000])


def click_even_if_folded(p, action):
    p.locator(f"[data-action='{action}']").first.evaluate("(e) => { const d = e.closest('details'); if (d) d.open = true; e.click(); }")


@WAITS
def test_html_exercise(jspage, wait):  # noqa: F811
    p = jspage
    open_work(p)
    p.click("#atlasVersions summary")
    p.evaluate(FULL)
    p.fill("#atlasHtml", "<h1>Only copy</h1>")
    p.wait_for_timeout(wait)
    p.click("[data-action='atlas-start']")
    note(p, KEPT)
    assert codes(p)[0] == "<h1>Only copy</h1>"


@WAITS
def test_form_exercise(jspage, wait):  # noqa: F811
    p = jspage
    open_item(p, "checkout")
    p.evaluate(FULL)
    write(p, "// only copy")
    p.wait_for_timeout(wait)
    click_even_if_folded(p, "atlas-forms-start")
    p.locator("#formsMessage", has_text=KEPT).wait_for()
    assert p.input_value("#formsCode") == "// only copy"


@WAITS
def test_javascript_lesson(jspage, wait):  # noqa: F811
    p = jspage
    open_item(p, "checkout")
    press(p, "atlas-home")
    click_even_if_folded(p, p.locator("[data-action^='atlas-lesson-open-']").first.get_attribute("data-action"))
    p.locator("#atlasJsCode").wait_for()
    p.evaluate(FULL)
    p.fill("#atlasJsCode", "// only copy")
    p.wait_for_timeout(wait)
    click_even_if_folded(p, "atlas-lesson-start")
    p.locator("#lessonMessage").filter(has_text=REFUSED).wait_for()
    assert p.input_value("#atlasJsCode") == "// only copy"


@WAITS
def test_python_exercise(page, wait):  # noqa: F811
    p = page
    open_exercise(p)
    p.evaluate(FULL)
    p.fill("#pyCode", "# only copy")
    p.wait_for_timeout(wait)
    click_even_if_folded(p, "py-reset-py0.ctr")
    click_even_if_folded(p, "py-resetyes-py0.ctr")
    p.locator("#pyTests", has_text=KEPT).wait_for()
    assert p.input_value("#pyCode") == "# only copy"
    # The words beside the editor do not say the opposite.
    assert "Not saved" in p.inner_text("#pySaved")


@WAITS
def test_diagnostic_workspace(jspage, wait):  # noqa: F811
    p = jspage
    open_js_workspace(p)
    select_activity(p, "atlas.js-functions")
    p.evaluate(FULL)
    p.fill("#atlasJsCode", "// only copy")
    p.wait_for_timeout(wait)
    click_even_if_folded(p, "atlas-js-load-activity-starter")
    p.locator("#main", has_text=REFUSED).wait_for()
    assert p.input_value("#atlasJsCode") == "// only copy"
