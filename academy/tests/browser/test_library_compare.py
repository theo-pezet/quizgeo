"""Library > Compare: one question in a spreadsheet, SQL, Python and JavaScript."""
from conftest import act, saved
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_lessons import CONTRAST


def compare(p):
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-compare").click()


def test_the_question_leads_to_an_activity_of_each_lab(jspage):  # noqa: F811
    p = jspage
    compare(p)
    assert p.locator("#compareList > details").count() == 8
    before = saved(p)["helpEvents"] if saved(p) else []
    for n, there in enumerate((".explain", "#pyCode", "#pyCode", "#formsCode")):
        group = p.locator('[data-question="group"]')
        if group.get_attribute("open") is None:
            group.locator("summary").click()
        assert "=SUMIF(" in group.inner_text() and "GROUP BY channel" in group.inner_text()
        group.locator(".linkish").nth(n).click()
        p.locator(there).first.wait_for()
        if n == 0:
            assert len(saved(p)["helpEvents"]) >= len(before)
        p.locator('#nav [data-nav="library"]').click()
        p.locator("#compareList").wait_for()  # the Library comes back where it was
    assert p.errors == []


def test_found_from_the_search_and_readable_on_a_phone(page):
    compare(page)
    page.set_viewport_size({"width": 390, "height": 844})
    for summary in page.locator("#compareList > details > summary").all():
        summary.click()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.evaluate(CONTRAST) == []
    page.evaluate("document.body.classList.add('dark')")
    assert page.evaluate(CONTRAST) == []
    page.evaluate("document.body.classList.remove('dark')")
    page.locator("[data-question=join]").scroll_into_view_if_needed()
    page.screenshot(path="/tmp/claude-0/s/627825531806/scratchpad/c.png", full_page=True)
    page.keyboard.press("Control+k")
    page.keyboard.type("ordered more than once")
    page.locator('[role="option"]', has_text="Which product codes were ordered more than once?").first.click()
    assert page.locator('[data-question="repeated"]').get_attribute("open") is not None
    assert page.errors == []


def test_the_formulas_are_grouped_by_chapter(page):
    act(page, "book")
    groups = page.locator("#formulaList .formula-group")
    assert groups.first.inner_text() == "Mathematical Foundations" and groups.count() == 10
    page.fill("#search", "break-even")
    # A group without a result is not shown.
    assert 0 < groups.count() < 10
    assert page.evaluate("[...document.querySelectorAll('#formulaList .formula-group')].every((h) => h.nextElementSibling?.tagName === 'DETAILS')")
