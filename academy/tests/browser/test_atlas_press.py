"""A save that ends while the finger is on a button: the list is drawn again
only after the click, so the click is not lost (pointer.mjs)."""
from test_atlas_lessons import open_lesson
from test_atlas_js import js_browser, js_origins, jspage, open_js_workspace, wait_until  # noqa: F401


def test_a_save_does_not_take_the_click(jspage):  # noqa: F811
    p = jspage
    open_js_workspace(p)
    p.click("#atlasJsLoadActivityStarter")
    button = p.locator('#atlasJsPersistenceViews [data-action^="atlas-js-restore-revision:"]').last
    button.wait_for()
    wait_until(p, "document.querySelector('#atlasJsSavedState').innerText.includes('aved on this device')")
    button.evaluate("(b) => b.scrollIntoView({ block: 'center', behavior: 'instant' })")
    box = button.bounding_box()
    p.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    p.mouse.down()
    p.evaluate("window.drawn = 0; new MutationObserver(() => { window.drawn++; }).observe(document.querySelector('#atlasJsPersistenceViews'), { childList: true })")
    # The code changes once the button is down: its save ends during the press, however slow the machine.
    p.evaluate("const c = document.querySelector('#atlasJsCode'); c.value = 'x'; c.dispatchEvent(new Event('input', { bubbles: true }))")
    p.wait_for_timeout(1500)
    assert p.evaluate("window.drawn") == 0
    p.mouse.up()
    wait_until(p, "document.querySelector('#atlasJsCode').value.length > 1")
    # And the list follows: the version just put back is in it.
    wait_until(p, "[...document.querySelectorAll('[data-js-revision-kind]')].some((li) => li.dataset.jsRevisionKind === 'restore')")
    assert p.errors == []


def test_a_save_does_not_take_the_place_of_the_keyboard(jspage):  # noqa: F811
    p = jspage
    open_lesson(p, "variables-types")
    p.fill("#lessonWorkspace textarea", "const mine = 1;")
    p.focus('[data-action="atlas-lesson-hint"]')
    p.wait_for_timeout(1500)  # the code is saved in the meantime
    assert p.evaluate("document.activeElement.dataset.action") == "atlas-lesson-hint"
    assert p.errors == []
