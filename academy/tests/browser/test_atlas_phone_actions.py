"""HTML and CSS on a phone: the buttons are where the code is written."""
from phone import unfold_and_click
from test_atlas_js import js_browser, js_origins, jspage, wait_until  # noqa: F401


def test_the_code_is_checked_from_under_the_editors(jspage):  # noqa: F811
    p = jspage
    for size in ({"width": 390, "height": 844}, {"width": 1280, "height": 800}):
        p.set_viewport_size(size)
        p.locator('[data-action="lab"]:visible').first.click()
        p.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        p.wait_for_selector("#atlasPath")
        unfold_and_click(p, "atlas-open-atlas.html-document")
        p.wait_for_selector("#atlasHtml")
        for name in ("Update preview", "Check my work"):
            assert p.get_by_role("button", name=name, exact=True).count() == 1, "one button of each kind on screen"
        near = """() => { const b = [...document.querySelectorAll("[data-action='atlas-check']")].find((x) => x.offsetParent).getBoundingClientRect(),
          c = document.getElementById("atlasCss").getBoundingClientRect(); return b.top - c.bottom; }"""
        if size["width"] == 390:
            assert 0 <= p.evaluate(near) <= 120
        p.get_by_role("button", name="Check my work", exact=True).click()
        wait_until(p, "document.activeElement?.id === 'atlasFeedback'")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == []
