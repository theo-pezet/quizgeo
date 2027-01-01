"""A short network cut must not switch a workspace off for the whole visit."""

from test_atlas_forms import js_browser, js_origins, solution, write  # noqa: F401
from test_atlas_js import _make_page, open_atlas
from test_python import act, origins, pybrowser, wait_until  # noqa: F401


def test_atlas_finds_its_engine_after_a_cut_at_opening(js_browser, js_origins):
    context = js_browser.new_context()
    cuts = []

    def cut_twice(route):
        cuts.append(route.request.url)
        route.abort() if len(cuts) <= 2 else route.continue_()

    context.route("**/atlas/js-runner-origin.json", cut_twice)
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    open_atlas(p)
    p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").click()
    p.wait_for_selector("#formsRun:not([disabled])")
    assert len(cuts) == 3
    context.close()


def test_atlas_without_an_answer_says_what_to_do_and_recovers(js_browser, js_origins):
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    open_atlas(p)
    p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").click()
    p.wait_for_selector("#formsRun:not([disabled])")
    context.route(js_origins["jsRunner"] + "/**", lambda r: r.abort())
    write(p, solution(p, "reading"))
    p.click("#formsRun")
    message = p.get_by_text("The JavaScript engine did not start")
    message.wait_for(timeout=25000)
    shown = message.inner_text()
    assert "Your code was not sent to the engine. Check your connection, then try again." in shown
    assert "saved" not in shown.lower(), shown
    context.unroute(js_origins["jsRunner"] + "/**")
    p.click("#formsRun")
    p.wait_for_selector("#formsPreview[data-live=true]")
    context.close()


def test_python_does_not_claim_to_be_missing_after_a_cut(pybrowser, origins):
    context = pybrowser.new_context()
    p = context.new_page()
    p.set_default_timeout(20000)
    context.route("**/python/runner-origin.json", lambda r: r.abort())
    p.goto(origins[0] + "/")
    p.wait_for_selector("#nav button")
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(p, "py-open-py0.ctr")
    wait_until(p, "document.getElementById('pyStatus').textContent === 'Python did not start'", 15000)
    note = p.inner_text("#pyExplain")
    assert "The connection was cut" in note and "not configured" not in note
    context.unroute("**/python/runner-origin.json")
    act(p, "py-retry")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    context.close()


def test_a_first_page_is_resumed_without_the_javascript_engine(js_browser, js_origins):
    context = js_browser.new_context()
    context.route("**/atlas/js-runner-origin.json", lambda r: r.abort())
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    open_atlas(p)
    p.locator("[data-action='atlas-forms-open-atlas.forms-start-title']").first.click()
    write(p, "<h1>Harbor Lamps</h1>\n<p>We make lamps.<p>")
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    p.goto(js_origins["academy"] + "/?atlas=1&atlas-js=1")
    p.locator("#today-resume-title", has_text="Continue: A title and a paragraph").wait_for()
    p.locator("#today-resume .btn.primary").click()
    p.wait_for_selector("[data-forms-item='atlas.forms-start-title']")
    # The passport offers it too.
    p.locator('[data-nav="passport"]:visible, [data-action="nav-passport"]:visible').first.click()
    p.locator("#passportRework", has_text="A title and a paragraph").wait_for()
    context.close()
