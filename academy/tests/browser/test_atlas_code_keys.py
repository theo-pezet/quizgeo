"""Writing code on a phone: the row of signs, and the indentation of a new line."""
from conftest import act
from phone import open_item_on_phone
from test_atlas_forms import forms, open_item, run_tests, solution
from test_atlas_js import _make_page, js_browser, js_origins  # noqa: F401


def _phone(browser, url):
    options = {"has_touch": True}
    if browser.browser_type.name != "firefox":
        options["is_mobile"] = True
    context = browser.new_context(viewport={"width": 1000, "height": 844}, **options)
    p = _make_page(context, url)
    p.set_viewport_size({"width": 390, "height": 844})
    return context, p


def _touch_only(p):
    return p.evaluate("matchMedia('(hover: none) and (pointer: coarse)').matches")


def test_signs_on_a_phone(js_browser, js_origins):  # noqa: F811
    context, p = _phone(js_browser, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item_on_phone(p, "server-states")
        bar = p.locator("#codeKeys")
        assert bar.is_hidden()
        code = p.locator("#formsCode")
        code.fill("")
        code.focus()
        if not _touch_only(p):  # this engine cannot imitate a touch screen
            assert bar.is_hidden()
            return
        bar.wait_for()
        for name in ["Open brace", "Double quote", "Close brace", "Move left", "Semicolon", "Indent"]:
            bar.get_by_role("button", name=name, exact=True).tap()
        assert code.input_value() == '{";  }'
        assert p.evaluate("document.activeElement.id") == "formsCode", "the keyboard stays open"
        box, nav = bar.bounding_box(), p.locator(".tabbar").bounding_box()
        assert box["y"] + box["height"] <= nav["y"] + 1, "the menu stays reachable"
        assert p.evaluate("document.documentElement.scrollWidth") <= 390
        # A phone keyboard makes the visible part shorter: the signs sit on top of it.
        p.evaluate("""() => {
          const view = window.visualViewport;
          Object.defineProperty(view, 'height', { value: 480, configurable: true });
          view.dispatchEvent(new Event('resize'));
        }""")
        box = bar.bounding_box()
        assert abs(box["y"] + box["height"] - 480) <= 1
        p.evaluate("() => { delete window.visualViewport.height; window.visualViewport.dispatchEvent(new Event('resize')); }")
        # What the signs wrote is saved like any typing.
        for _ in range(50):
            if '{";  }' in str((forms(p) or {}).get("drafts")):
                break
            p.wait_for_timeout(100)
        assert '{";  }' in str(forms(p)["drafts"])
        act(p, "today")
        bar.wait_for(state="hidden")
        assert p.errors == []
    finally:
        context.close()


def test_new_line_keeps_the_indentation(js_browser, js_origins):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "server-states")
        code = p.locator("#formsCode")
        code.fill("")
        code.press_sequentially("if (true) {\nlet a = 1;\na;")
        assert code.input_value() == "if (true) {\n  let a = 1;\n  a;"
        assert p.locator("#codeKeys").is_hidden(), "not on a computer"
        p.keyboard.press("ControlOrMeta+z")
        assert code.input_value() != "if (true) {\n  let a = 1;\n  a;", "undo still works"
        # Code pasted or filled keeps its own lines.
        code.fill(solution(p, "server-states"))
        run_tests(p)
        p.wait_for_selector("#formsVerdict:has-text('All checks passed.')")
        assert p.errors == []
    finally:
        context.close()


def test_a_formula_is_written_with_the_signs(js_browser, js_origins):  # noqa: F811
    from test_finance_tables import open_item as open_sheet
    options = {"has_touch": True, "viewport": {"width": 1000, "height": 844}}
    if js_browser.browser_type.name != "firefox":
        options["is_mobile"] = True
    context = js_browser.new_context(**options)
    p = _make_page(context, js_origins["academy"] + "/")
    try:
        open_sheet(p, "fin.sheet-totals", "pivot")
        p.set_viewport_size({"width": 390, "height": 844})
        cell = p.locator('.sheetcell[name="F2"]')
        cell.focus()
        bar = p.locator("#codeKeys")
        if not _touch_only(p):
            assert bar.is_hidden()
            return
        bar.wait_for()
        assert bar.get_by_role("button").all_inner_texts()[:4] == ["←", "→", "=", "("]
        bar.get_by_role("button", name="Equals", exact=True).tap()
        cell.press_sequentially("SUM")
        bar.get_by_role("button", name="Open parenthesis", exact=True).tap()
        # A reference tapped in the sheet, then the signs again.
        p.locator('[data-action="l-ref-C2"]').evaluate("(b) => b.click()")
        for name in ["Colon", "Dollar"]:
            bar.get_by_role("button", name=name, exact=True).tap()
        cell.press_sequentially("C")
        bar.get_by_role("button", name="Dollar", exact=True).tap()
        cell.press_sequentially("4")
        bar.get_by_role("button", name="Close parenthesis", exact=True).tap()
        assert cell.input_value() == "=SUM(C2:$C$4)"
        assert "=SUM(C2:$C$4)" in p.inner_text("#sheetLine"), "the line above follows"
        assert p.evaluate("document.querySelector('[data-live=F2]').textContent.trim()") not in ("", "0")
        assert p.evaluate("document.activeElement.name") == "F2", "the keyboard stays open"
        assert p.evaluate("document.documentElement.scrollWidth") <= 390
        # An ordinary answer needs no signs.
        p.evaluate("document.activeElement.blur()")
        bar.wait_for(state="hidden")
        assert p.errors == []
    finally:
        context.close()
