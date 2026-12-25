"""The Web tab of the Library: the lesson of each web exercise, to search."""
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401


def test_find_a_lesson_and_open_its_exercise(jspage):  # noqa: F811
    p = jspage
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-web").click()
    assert p.locator("#webNotes > details").count() == 17
    p.fill("#webSearch", "preventDefault")
    first = p.locator("#webNotes > details").first
    assert first.get_attribute("open") is not None and "preventDefault" in first.inner_text()
    p.fill("#webSearch", "<img onerror=x>")
    assert "Nothing found" in p.inner_text("#webNotes") and p.locator("#webNotes img").count() == 0
    for word, editor in (("viewport", "#atlasHtml"), ("Math.round", "#atlasJsCode"), ("aria-expanded", "#formsCode")):
        p.fill("#webSearch", word)
        p.locator("#webNotes details[open] .linkish").first.click()
        p.locator(editor).wait_for()
        p.locator('#nav [data-nav="library"]').click()
        p.locator("#webSearch").wait_for()  # the Library comes back where it was
    p.set_viewport_size({"width": 390, "height": 844})
    p.locator("#webNotes > details > summary").first.click()
    p.locator("#webNotes > details[open] > details > summary").first.click()
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []
