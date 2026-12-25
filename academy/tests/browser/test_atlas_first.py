"""ATLAS Module 1C (the first lines of JavaScript) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, open_item, run, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["values", "total", "change", "sentence", "repair", "function", "choice", "receipt"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "first-" + name)
    p.click("#formsTest")
    if name == "repair":  # it cannot be read: the message says so, and nothing is graded
        p.locator("#formsError", has_text="Unterminated string").wait_for()
    else:
        p.wait_for_selector("#formsResults li")
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "first-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_the_page_shows_the_values(jspage):  # noqa: F811
    p = jspage
    open_item(p, "first-values")
    assert "module 1c · activity 1 of 7" in p.inner_text(".ws-head").lower()
    write(p, 'const shopName = "Harbor & Pine";\nconst lamps = "12";\n')
    run(p)
    p.locator(PREVIEW + "#later", has_text="After a delivery of 10: 1210").wait_for()
    write(p, 'const shopName = "Harbor & Pine";\n')
    p.click("#formsRun")
    p.locator("#formsError", has_text="Keep its line: lamps = …").wait_for()
    assert p.errors == []


def test_two_errors_one_after_the_other(jspage):  # noqa: F811
    p = jspage
    open_item(p, "first-repair")
    p.click("#formsRun")
    p.locator("#formsError", has_text="Unterminated string").wait_for()
    write(p, solution(p, "first-repair").replace("= product", "= prodcut"))
    p.click("#formsRun")
    p.locator("#formsError", has_text="prodcut").wait_for()
    assert p.errors == []


def test_its_place_is_before_module_2(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    act(p, "atlas-goto-1C")
    assert "JavaScript: the first lines" in p.locator("#atlasModule1CEntry h2").inner_text()
    order = p.evaluate("[...document.querySelectorAll('#main h2')].map((h) => h.textContent).filter((t) => /^Module/.test(t)).map((t) => t.match(/^Module (\\w+)/)[1])")
    assert order[:6] == ["0A", "0", "1", "1B", "1C", "2"]
    assert p.errors == []
