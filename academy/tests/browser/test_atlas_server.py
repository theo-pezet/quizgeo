"""ATLAS Module 7 (talk to a server) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, forms, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["states", "retry", "once", "latest", "order"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "server-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "server-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_i_decide_when_the_server_answers(jspage):  # noqa: F811
    p = jspage
    outside = []
    p.on("request", lambda r: outside.append(r.url) if "/products" in r.url else None)
    open_item(p, "server-retry")
    assert "module 7 · activity 2" in p.inner_text(".ws-head").lower()
    write(p, solution(p, "server-retry"))
    run(p)
    status = p.locator(PREVIEW + "#status")
    status.filter(has_text="Loading…").wait_for()
    p.locator(PREVIEW + "#arrives").click()
    status.filter(has_text="The shop did not answer.").wait_for()
    p.locator(PREVIEW + "#retry").click()
    status.filter(has_text="Loading…").wait_for()
    p.locator(PREVIEW + "#arrives").click()
    p.locator(PREVIEW + "#products li").nth(1).wait_for()
    assert p.inner_text(PREVIEW + "#asked") == "Requests sent: 2"
    assert outside == [], "nothing leaves the page"
    assert p.errors == []


def test_saved_and_shown_everywhere(jspage):  # noqa: F811
    p = jspage
    open_item(p, "server-once")
    write(p, solution(p, "server-once"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    saved = forms(p)
    assert saved["attempts"][0]["activityId"] == "atlas.forms-server-once"
    assert "shopWaiting" not in str(saved["drafts"])
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 5 passed" in p.inner_text("#atlasServerEntry")
    act(p, "skill")
    assert p.locator("#serverPassport [data-forms-skill='web.server-once.apply']").get_attribute("data-forms-evidence") == "independent"
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 7").get_by_text("1/5 activities passed").wait_for()
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "server-order")
        write(p, solution(p, "server-order"))
        run(p)
        p.locator(PREVIEW + "#arrives").click()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        assert p.errors == []
    finally:
        context.close()
