"""On a phone, words stay whole in the library, and the JavaScript workbench
uses the full width: two banners used to push it into two narrow columns."""
from conftest import act
from test_atlas_js import js_browser, js_origins, jspage, open_js_workspace  # noqa: F401

CUT = """() => [...document.querySelectorAll("[data-academy-word] b")].filter((word) => {
  const range = document.createRange(), text = word.firstChild;
  return [...text.textContent.matchAll(/\\S+/g)].some((m) => { range.setStart(text, m.index); range.setEnd(text, m.index + m[0].length); return range.getClientRects().length > 1; });
}).map((word) => word.textContent)"""


def test_the_words_of_the_library_are_whole(page):
    page.locator('#nav [data-nav="library"]').click()
    act(page, "library-tab-words")
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.locator("[data-academy-word]").count() >= 5
        assert page.evaluate(CUT) == []
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_the_workbench_has_one_column_on_a_phone(jspage):
    open_js_workspace(jspage)
    for width in (1280, 390, 320):
        jspage.set_viewport_size({"width": width, "height": 844})
        whole, work = (jspage.locator(css).bounding_box()["width"] for css in ("#atlasJsWorkspace", "#atlasJsWorkspace .atlas-work"))
        assert work == whole
        if width < 900:
            assert jspage.locator("#atlasJsCode").bounding_box()["width"] > 0.8 * whole
        assert jspage.evaluate("document.documentElement.scrollWidth <= innerWidth")
