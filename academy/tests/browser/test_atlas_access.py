"""ATLAS Module 10 (keyboard, focus, announcements) in a real page, with the real
isolated Runner. The preview must show the focus as the learner's code left it.

Same helpers and engines as test_atlas_forms.py.
"""
import pytest

from test_atlas_forms import PREVIEW, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, wait_until  # noqa: F401

ITEMS = ["questions", "results", "removal", "tabs", "menu", "dialog", "repair", "basket", "saved"]
FOCUS = "(() => { const e = document.querySelector('#formsPreview').shadowRoot.activeElement; return e ? e.getAttribute('aria-label') || e.id : null; })()"


def focus_is(p, name):
    wait_until(p, f"{FOCUS} === {name!r}" if name else f"{FOCUS} === null")


def start(p, name, change=None):
    open_item(p, "access-" + name)
    code = solution(p, "access-" + name)
    if change:
        assert change[0] in code
        code = code.replace(*change)
    write(p, code)
    run(p)


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "access-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "access-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_the_whole_shop_without_a_mouse(jspage):  # noqa: F811
    p = jspage
    start(p, "basket")
    assert "module 10 · project" in p.inner_text(".ws-head").lower()
    p.locator(PREVIEW + "#products li").nth(3).wait_for()
    assert not p.locator(PREVIEW + "#delivery").is_visible() and not p.locator(PREVIEW + "#empty").is_visible()
    p.locator(PREVIEW + "#deliveryButton").focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#delivery").wait_for(state="visible")
    assert p.locator(PREVIEW + "#deliveryButton").get_attribute("aria-expanded") == "true"
    add = p.locator(PREVIEW + "#products button")
    for n, name in enumerate(["Oak lamp", "Pine shelf"]):
        add.nth(n).focus()
        p.keyboard.press("Space")
        p.locator(PREVIEW + "#news", has_text=f"{name} added.").wait_for()
        focus_is(p, f"Add {name}")
    # Remove the first line: the focus is on the one that takes its place.
    p.locator(PREVIEW + "#basket button").first.focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#total", has_text="Total: €35").wait_for()
    focus_is(p, "Remove Pine shelf")
    # The dialog: in, out with Escape, in again, and yes.
    p.locator(PREVIEW + "#empty").focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#confirm").wait_for(state="visible")
    focus_is(p, "keep")
    p.keyboard.press("Escape")
    p.locator(PREVIEW + "#confirm").wait_for(state="hidden")
    focus_is(p, "empty")
    p.keyboard.press("Enter")
    focus_is(p, "keep")
    p.locator(PREVIEW + "#yes").focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#news", has_text="Basket emptied.").wait_for()
    focus_is(p, "title")
    assert not p.locator(PREVIEW + "#empty").is_visible()
    assert p.errors == []


def test_tabs_with_the_arrows(jspage):  # noqa: F811
    p = jspage
    start(p, "tabs")
    p.locator(PREVIEW + "#about").wait_for(state="visible")
    p.locator(PREVIEW + "#tabAbout").focus()
    for key, tab, panel in (("ArrowLeft", "tabCare", "care"), ("ArrowRight", "tabAbout", "about"), ("End", "tabCare", "care"), ("Home", "tabAbout", "about")):
        p.keyboard.press(key)
        p.locator(PREVIEW + f"#{panel}").wait_for(state="visible")
        focus_is(p, tab)
    assert p.locator(PREVIEW + "[role=tabpanel]:not([hidden])").count() == 1
    assert p.errors == []


def test_a_lost_focus_is_shown_as_lost(jspage):  # noqa: F811
    p = jspage
    start(p, "removal", ("buttons[Math.min(index, names.length - 1)].focus();", ""))
    p.locator(PREVIEW + "#basket button").first.focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#news", has_text="Oak lamp removed.").wait_for()
    focus_is(p, None)
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]", timeout=30000)
    why = p.inner_text("#formsResults [data-check=focus-next]")
    assert "the focus is on “Remove Pine shelf” in #basket" in why and "the focus is not in #basket" in why


def test_a_mouse_click_gives_the_focus_too(jspage):  # noqa: F811
    p = jspage
    start(p, "dialog")
    p.locator(PREVIEW + "#empty").click()
    focus_is(p, "keep")
    p.locator(PREVIEW + "#keep").click()
    focus_is(p, "empty")
    assert p.errors == []


def test_it_fits_a_phone(jspage):  # noqa: F811
    p = jspage
    start(p, "basket")
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
        assert p.evaluate("(() => { const h = document.querySelector('#formsPreview'); return h.scrollWidth <= h.clientWidth; })()"), width


def test_a_menu_opens_moves_and_closes_with_real_keys(jspage):  # noqa: F811
    p = jspage
    start(p, "menu")
    p.locator(PREVIEW + "#sort").focus()
    p.keyboard.press("ArrowDown")
    p.locator(PREVIEW + "#choices").wait_for(state="visible")
    focus_is(p, "cheap")
    p.keyboard.press("ArrowUp")
    focus_is(p, "recent")
    p.keyboard.press("Escape")
    p.locator(PREVIEW + "#choices").wait_for(state="hidden")
    focus_is(p, "sort")
    assert p.inner_text(PREVIEW + "#sort") == "Sort: default"
    p.keyboard.press("Enter")
    focus_is(p, "cheap")
    p.keyboard.press("ArrowDown")
    focus_is(p, "dear")
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#sort", has_text="Sort: Dearest first").wait_for()
    focus_is(p, "sort")
    assert not p.locator(PREVIEW + "#choices").is_visible()
    assert p.errors == []
