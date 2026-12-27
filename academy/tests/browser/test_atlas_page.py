"""ATLAS Module 1B (pictures, tables and forms) in a real page. No JavaScript
engine is needed: the learner's page is drawn in an iframe without scripts."""
import pytest

from conftest import act
from test_atlas_forms import forms, open_item, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["pictures", "fit", "table", "fields", "choices", "states", "repair", "product", "search", "letter-repair", "guide", "share", "data", "landing", "quote", "names", "night"]


def frame(p):
    return p.frame_locator("#pageFrame")


def inside(p, script):
    """Reads the real page of the learner, as the browser drew it."""
    return p.locator("#pageFrame").element_handle().content_frame().evaluate(script)


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_fits_a_phone(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "page-" + name)
    run_tests(p)
    assert p.locator("#formsVerdict", has_text="All checks passed.").count() == 0
    write(p, solution(p, "page-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    # What the checks read in the code is true in the browser.
    p.click("[data-action='atlas-forms-width-phone']")
    frame(p).locator("h1").wait_for()
    assert inside(p, "innerWidth") <= 362
    assert inside(p, "document.documentElement.scrollWidth <= innerWidth"), "the page slides sideways"
    assert inside(p, "[...document.images].every((i) => i.naturalWidth > 0)"), "every picture is drawn"
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == []


def test_the_page_follows_the_code_and_the_keyboard(jspage):  # noqa: F811
    p = jspage
    open_item(p, "page-states")
    starter = p.input_value("#formsCode")
    write(p, solution(p, "page-states"))
    p.click("#formsRun")
    add = frame(p).locator("#add")
    add.hover()
    look = "(b, k) => getComputedStyle(b)[k]"
    assert add.evaluate(look, "backgroundColor") == "rgb(18, 66, 57)"
    sold = frame(p).locator("#sold")
    sold.hover(force=True)
    assert sold.evaluate(look, "backgroundColor") == "rgb(221, 225, 228)"
    # Typing alone updates the page, once the learner pauses.
    write(p, starter)
    frame(p).locator("#add").wait_for()
    p.wait_for_timeout(900)
    assert frame(p).locator("#add").evaluate(look, "backgroundColor") == "rgb(143, 193, 185)"
    assert p.errors == []


def test_nothing_runs_and_nothing_leaves_the_page(jspage):  # noqa: F811
    p = jspage
    asked = []
    open_item(p, "page-pictures")
    p.on("request", lambda r: asked.append(r.url))
    write(p, """<img src="https://example.com/a.png" alt="far away" onerror="parent.document.title='x'">
<script>parent.document.title = 'owned'</script>
<style>p { background: url(https://example.com/b.png); }</style>
<form action="https://example.com/"><input name="a" value="1"><button id="go">Send</button></form><a id="far" href="https://example.com/">Far</a><p>Safe</p>""")
    p.click("#formsRun")
    frame(p).locator("p", has_text="Safe").wait_for()
    frame(p).locator("#far").click()
    assert p.get_attribute("#pageFrame", "sandbox") == ""
    assert frame(p).locator("script, [onerror], [href], [action]").count() == 0
    assert "owned" not in p.title() and [u for u in asked if "example.com" in u] == []
    run_tests(p)
    assert "is JavaScript" in p.inner_text("#formsResults") or "There is no picture called" in p.inner_text("#formsResults")


def test_saved_work_help_place_and_passport(jspage):  # noqa: F811
    p = jspage
    open_item(p, "page-pictures")
    assert "module 1b · activity 1 of 16" in p.inner_text(".ws-head").lower()
    p.locator("#pagePictures summary").click()
    assert p.locator("#pagePictures img").count() == 5
    p.locator("[data-action='atlas-forms-hint']").click()
    p.locator(".forms-hints li").wait_for()
    write(p, solution(p, "page-pictures"))
    run_tests(p)
    data = forms(p)
    assert data["attempts"][0]["observations"][0] == {"steps": [[None, ""]]}
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 17 passed" in p.inner_text("#atlasModule1BEntry")
    act(p, "atlas-goto-1B")
    assert p.locator("#atlasModule1BEntry h2").evaluate("(h) => h.getBoundingClientRect().top < innerHeight")
    act(p, "skill")
    assert p.locator("#module1BPassport [data-forms-skill='web.page-pictures.apply']").get_attribute("data-forms-evidence") == "with-help"
    open_item(p, "page-pictures")
    assert p.input_value("#formsCode") == solution(p, "page-pictures")
    p.locator("#formsHistoryPanel summary").click()
    p.locator("[data-action='atlas-forms-start']").click()
    p.wait_for_timeout(700)
    assert frame(p).locator("img").count() == 0, "the page went back too"
    assert p.errors == []


def test_the_result_above_the_page_follows_the_code(jspage):  # noqa: F811
    p = jspage
    act(p, "mission")
    p.locator("#searchCase [data-journey='seo-page']").click()
    p.wait_for_selector("#formsCode")
    assert "Activity 8 of 16" in p.inner_text(".ws-head") or "ACTIVITY 8 OF 16" in p.inner_text(".ws-head")
    result = frame(p).get_by_role("note", name="In a list of results")
    result.get_by_text("Welcome to our website!").wait_for()
    p.fill("#formsCode", p.input_value("#formsCode").replace("<title>Harbor &amp; Pine", "<title><b>Pine</b> shelves " + "and more " * 9))
    result.get_by_text("<b>Pine</b> shelves and more").wait_for()
    assert "…" in result.inner_text() and result.locator("b").count() == 0
    assert p.locator("#pagePictures").count() == 0
    assert p.errors == []


def test_the_letter_reaches_the_shop_with_its_address(jspage):  # noqa: F811
    """What the form really sends, before and after the repair, and the shape of the picture."""
    p = jspage
    open_item(p, "page-letter-repair")
    p.locator("#formsBrief h2", has_text="What the customers say").wait_for()
    sent = """(form) => { form.querySelector('input').value = 'ana@example.com'; return [...new FormData(form)].map((f) => f.join('=')).join() }"""
    shape = "(i) => i.getBoundingClientRect().width / i.getBoundingClientRect().height"
    p.click("[data-action='atlas-forms-width-phone']")
    frame(p).locator("h1").wait_for()
    assert frame(p).locator("form").evaluate(sent) == ""
    assert frame(p).locator("img").evaluate(shape) < 1
    write(p, solution(p, "page-letter-repair"))
    p.click("#formsRun")
    frame(p).locator("li").nth(2).wait_for()
    assert frame(p).locator("form").evaluate(sent) == "email=ana@example.com"
    assert abs(frame(p).locator("img").evaluate(shape) - 2) < 0.05
    assert p.errors == []


def test_the_card_of_a_shared_link_follows_the_code(jspage):  # noqa: F811
    p = jspage
    open_item(p, "page-share")
    card = frame(p).get_by_role("note", name="When someone shares the link")
    card.get_by_text("No picture").wait_for()
    assert "14 June" in card.inner_text() and p.locator("#pagePictures").count() == 0
    write(p, solution(p, "page-share"))
    card.get_by_role("img", name="A carpenter's workbench").wait_for()
    assert card.locator("img").evaluate("(i) => i.naturalWidth") == 1200
    p.click("[data-action='atlas-forms-width-phone']")
    assert frame(p).locator("html").evaluate("(h) => h.scrollWidth <= h.clientWidth")
    assert p.errors == []


def test_the_price_of_the_result_follows_the_data(jspage):  # noqa: F811
    p = jspage
    open_item(p, "page-data")
    result = frame(p).get_by_role("note", name="In a list of results")
    result.get_by_text("nothing can be read").wait_for()
    write(p, p.input_value("#formsCode").replace('OutOfStock",', 'OutOfStock"'))
    result.get_by_text("312 reviews").wait_for()
    write(p, solution(p, "page-data"))
    result.get_by_text("EUR 24.00 · In Stock").wait_for()
    assert frame(p).locator("script").count() == 0
    assert p.errors == []


def test_after_the_click_the_first_screen_keeps_the_promise(jspage):  # noqa: F811
    """The same phone screen before and after: what a person reads without scrolling."""
    p = jspage
    open_item(p, "page-landing")
    p.click("[data-action='atlas-forms-width-phone']")
    top = "(e) => e.getBoundingClientRect().top + window.scrollY"
    price = frame(p).get_by_text("€20.40").first
    price.wait_for()
    before = price.evaluate(top)
    assert frame(p).locator("form input").count() == 4
    write(p, solution(p, "page-landing"))
    frame(p).get_by_role("heading", name="Pier lamp: 15% off until 30 June").wait_for()
    assert before > 900 and price.evaluate(top) < 250
    frame(p).get_by_label("Your email").fill("ana@example.com")
    assert frame(p).locator("form").evaluate("(f) => [...new FormData(f)].map((x) => x.join('=')).join()") == "email=ana@example.com"
    assert frame(p).locator("html").evaluate("(h) => h.scrollWidth <= h.clientWidth")
    assert p.errors == []


def test_the_quote_page_shows_its_offer_and_its_proof_first(jspage):  # noqa: F811
    p = jspage
    open_item(p, "page-quote")
    p.click("[data-action='atlas-forms-width-phone']")
    write(p, solution(p, "page-quote"))
    frame(p).get_by_role("heading", name="Lamps for your office: your quote in one working day").wait_for()
    top = "(e) => e.getBoundingClientRect().top + window.scrollY"
    form = frame(p).locator("form").evaluate(top)
    assert all(frame(p).get_by_text(words).first.evaluate(top) < form for words in ("€21", "38 offices"))
    frame(p).get_by_label("How many lamps?").fill("4")
    assert frame(p).locator("#lamps").evaluate("(f) => f.validity.rangeUnderflow")
    assert frame(p).locator("html").evaluate("(h) => h.scrollWidth <= h.clientWidth")
    assert p.errors == []


def test_the_same_page_by_day_and_by_night(jspage):  # noqa: F811
    """The buttons above the page change the preview only, on a phone too."""
    p = jspage
    open_item(p, "page-night")
    body = frame(p).locator("body")
    colour = "(e) => getComputedStyle(e).backgroundColor"
    p.click("[data-action='atlas-forms-night']")
    body.wait_for()
    assert body.evaluate(colour) == "rgb(250, 246, 238)", "the first page has no night"
    write(p, solution(p, "page-night"))
    frame(p).locator("html").evaluate("() => 0")
    p.wait_for_timeout(900)
    assert frame(p).locator("body").evaluate(colour) == "rgb(26, 22, 20)"
    assert frame(p).locator("html").evaluate("(e) => getComputedStyle(e).colorScheme") == "dark"
    assert p.get_attribute("[data-action='atlas-forms-night']", "aria-pressed") == "true"
    p.click("[data-action='atlas-forms-day']")
    p.wait_for_timeout(300)
    assert frame(p).locator("body").evaluate(colour) == "rgb(250, 246, 238)"
    p.set_viewport_size({"width": 320, "height": 700})
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == []
