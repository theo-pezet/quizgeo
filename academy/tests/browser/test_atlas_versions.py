"""ATLAS HTML and CSS exercises: go back to the original code or to an earlier version."""
from conftest import act
from test_atlas_js import js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401

WORK = "atlas.html-headings"


def open_work(p):
    open_atlas(p)
    act(p, f"atlas-open-{WORK}")
    p.wait_for_selector("#atlasHtml")


def codes(p):
    return p.input_value("#atlasHtml"), p.input_value("#atlasCss")


def solution(p):
    return p.evaluate("async (id) => { const w = (await import('/atlas/content.mjs')).atlasWorkItem(id); return [w.solutionHtml, w.solutionCss]; }", WORK)


def note(p, text):
    p.locator("#atlasCodeNote", has_text=text).wait_for()


def test_original_code_then_my_version_again(jspage):  # noqa: F811
    p = jspage
    open_work(p)
    original = codes(p)
    p.fill("#atlasHtml", "<h1>Typed just now</h1>")
    # Asked before the automatic save had time to run.
    p.click("#atlasVersions summary")
    p.click("[data-action='atlas-start']")
    note(p, "The original code is back")
    assert codes(p) == original
    p.reload()
    open_work(p)
    assert codes(p) == original
    p.click("#atlasVersions summary")
    p.locator("#atlasVersions li button").first.click()
    note(p, "Earlier version restored")
    assert codes(p)[0] == "<h1>Typed just now</h1>"
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []


def test_nothing_is_replaced_when_the_code_cannot_be_saved(jspage):  # noqa: F811
    p = jspage
    open_work(p)
    p.click("#atlasVersions summary")
    p.evaluate("() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }")
    p.fill("#atlasHtml", "<h1>Only copy</h1>")
    p.click("[data-action='atlas-start']")
    note(p, "nothing was replaced")
    assert codes(p)[0] == "<h1>Only copy</h1>"


def test_html_work_comes_back_after_a_week(jspage):  # noqa: F811
    p = jspage
    open_work(p)
    original = codes(p)
    html, css = solution(p)
    p.fill("#atlasHtml", html)
    p.fill("#atlasCss", css)
    act(p, "atlas-check")
    p.wait_for_selector("#atlasFeedbackPanel[data-outcome='independent']")
    wait_until(p, "document.querySelector('#atlasSaveStatus').textContent.includes('Saved')")
    p.clock.set_fixed_time((p.evaluate("Date.now()") + 8 * 86_400_000) / 1000)  # seconds
    act(p, "atlas-home")
    p.locator("#atlasAgain button").click()
    p.wait_for_function("() => document.activeElement?.dataset?.action === 'atlas-start'")
    p.keyboard.press("Enter")
    note(p, "The original code is back")
    assert codes(p) == original
    # The pass stays in the record.
    act(p, "atlas-home")
    assert "1 of 7" in p.locator("#atlasPath li", has_text="Module 0").last.inner_text()
    assert p.errors == []
