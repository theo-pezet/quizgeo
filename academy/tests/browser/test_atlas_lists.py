"""ATLAS Module 5 (lists and data) in a real page, with the real isolated Runner.

Same helpers and engines as test_atlas_forms.py.
"""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, forms, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401

ITEMS = ["catalogue", "search", "sorting", "cart", "repair", "shop", "restock"]


def lines(p, list_id):
    return p.locator(PREVIEW + f"#{list_id} li").all_inner_texts()


def press(p, name):
    p.locator(PREVIEW + "button", has_text=name).click()


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "list-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "list-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_the_shop_works_for_a_customer(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-shop")
    assert "module 5 · project" in p.inner_text(".ws-head").lower()
    assert p.locator(PREVIEW + "script").count() == 0 and "Oak lamp" not in p.locator("#formsPreview").inner_text()
    write(p, solution(p, "list-shop"))
    run(p)
    p.locator(PREVIEW + "#products li").nth(4).wait_for()
    assert p.locator(PREVIEW + "button", has_text="Add Desk light").is_disabled()
    p.locator(PREVIEW + "#search").click()
    p.keyboard.type("oak")
    p.locator(PREVIEW + "#count", has_text="2 products").wait_for()
    press(p, "Add Oak box")
    p.locator(PREVIEW + "#cart li", has_text="Oak box x1: €12").wait_for()
    press(p, "Add Oak lamp")
    p.locator(PREVIEW + "#total", has_text="Total: €36").wait_for()
    p.locator(PREVIEW + "#order").select_option("cheap")
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelector('#products li').textContent.startsWith('Oak box')")
    # The keyboard reaches created buttons, and stays on the page after a redraw.
    p.locator(PREVIEW + "button", has_text="Remove Oak box").focus()
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#total", has_text="Total: €24").wait_for()
    p.locator(PREVIEW + "#empty").click()
    p.locator(PREVIEW + "#total", has_text="Your cart is empty.").wait_for()
    assert lines(p, "cart") == []
    assert p.errors == []


def test_data_never_becomes_html(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-catalogue")
    write(p, 'const li = document.createElement("li");\nli.append("<img src=x onerror=alert(1)><b>x</b>");\ndocument.querySelector("#products").append(li);')
    run(p)
    p.locator(PREVIEW + "li", has_text="<b>x</b>").wait_for()
    assert p.locator(PREVIEW + "img").count() == 0 and p.locator(PREVIEW + "b").count() == 0
    write(p, 'document.createElement("script");')
    p.click("#formsRun")
    p.wait_for_selector("#formsError:has-text('cannot be created')")
    assert p.dialogs == [] and p.errors == []


def test_a_wrong_line_is_explained(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-cart")
    write(p, solution(p, "list-cart").replace("item.quantity + 1", "item.quantity + 2"))
    run_tests(p)
    why = p.inner_text("#formsResults [data-check=add-works]")
    assert "After clicking “Add Pine shelf” in line 2 of #cart" in why
    assert "“Pine shelf x3: €105”" in why and "“Pine shelf x4: €140”" in why


def test_saved_apart_from_module_4_and_shown_everywhere(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-catalogue")
    write(p, solution(p, "list-catalogue"))
    run_tests(p)
    assert forms(p)["attempts"][0]["activityId"] == "atlas.forms-list-catalogue"
    p.locator("#formsResults .btn", has_text="Next: Search while the customer types").click()
    p.wait_for_selector("[data-forms-item='atlas.forms-list-search']")
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 7 passed" in p.inner_text("#atlasListsEntry") and "0 of 7 passed" in p.inner_text("#atlasFormsEntry")
    act(p, "skill")
    assert p.locator("#listsPassport [data-forms-skill='web.lists-render.apply']").get_attribute("data-forms-evidence") == "independent"
    assert p.locator("#formsPassport").count() == 0
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 5").get_by_text("1/7 activities passed").wait_for()
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "list-shop")
        write(p, solution(p, "list-shop"))
        run(p)
        p.locator(PREVIEW + "#products li").nth(4).wait_for()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        inside = p.evaluate("(() => { const h = document.querySelector('#formsPreview'); const max = h.getBoundingClientRect().right + 0.5; return [...h.shadowRoot.querySelectorAll('li, button, input, select')].filter((e) => e.getBoundingClientRect().right > max).length; })()")
        assert inside == 0
        for button in p.locator(PREVIEW + "#products button").all():
            assert button.bounding_box()["height"] >= 43.9
    finally:
        context.close()


def test_code_shows_the_characters_that_were_typed(jspage):  # noqa: F811
    """=== must not be drawn as one sign, in the editor or in the examples."""
    p = jspage
    open_item(p, "list-shop")
    for selector in ("#formsCode", ".forms-snippet"):
        assert p.evaluate("(s) => getComputedStyle(document.querySelector(s)).fontVariantLigatures", selector) == "none"


def test_a_live_page_is_a_named_group_not_a_second_main(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-shop")
    write(p, solution(p, "list-shop"))
    run(p)
    p.locator(PREVIEW + "#products li").nth(4).wait_for()
    assert p.locator("main").count() == 1  # Playwright also looks inside the preview
    assert p.get_by_role("group", name="Your page, live").count() == 1


def test_the_data_of_the_page_can_be_read(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-cart")
    p.locator("summary", has_text="HTML of the page").click()
    shown = p.locator("pre", has_text="shop-data")
    assert '\n  { "name": "Oak lamp", "price": 24, "quantity": 1 },\n' in shown.inner_text()
    assert p.errors == []


def test_the_restock_page_shows_the_four_remarks(jspage):  # noqa: F811
    """Each remark can be reproduced on the page as it is given."""
    p = jspage
    open_item(p, "list-restock")
    run(p)
    p.locator(PREVIEW + "#total", has_text="Total: €02412035918").wait_for()
    p.locator(PREVIEW + "#order").select_option("cheap")
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelector('#products li').textContent.startsWith('Harbor table: €120')")
    p.locator(PREVIEW + "#order").select_option("received")
    p.wait_for_timeout(500)
    assert lines(p, "products")[0].startswith("Harbor table")
    run(p)
    p.locator(PREVIEW + "#products li").nth(4).wait_for()
    p.locator(PREVIEW + "#search").click()
    p.keyboard.type("oak")
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelectorAll('#products li').length === 2")
    press(p, "Remove Oak box")
    p.locator(PREVIEW + "#search").fill("")
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelectorAll('#products li').length === 4")
    names = " ".join(lines(p, "products"))
    assert "Oak box" in names and "Harbor table" not in names
    assert p.errors == []
