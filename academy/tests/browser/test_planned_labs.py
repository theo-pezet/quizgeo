"""A planned lab is not a dead end: it says what can already be done, and leads there."""
from test_atlas_js import _make_page, js_browser, js_origins, jspage  # noqa: F401


def test_a_planned_lab_leads_to_work_that_exists(jspage):  # noqa: F811
    p = jspage
    p.locator('#nav [data-nav="learn"]').click()
    p.locator("#all-labs [data-action^='lab-']", has_text="SEO & GEO").click()
    p.wait_for_selector("#labNote:not([hidden])")
    assert "SEO & GEO is planned." in p.inner_text("#labNote")
    assert p.get_attribute("#learn-tab-planned", "aria-selected") == "true"
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    actions = p.locator("[data-action]").evaluate_all("(all) => all.map((b) => b.dataset.action)")
    links = p.locator(".already [data-action]").evaluate_all("(all) => all.map((b) => b.dataset.action)")
    assert len(links) >= 20 and all(actions.count(a) == 1 for a in links)
    # Each link really opens its work.
    for action in links:
        p.set_viewport_size({"width": 1280, "height": 900})
        p.locator('#nav [data-nav="learn"]').click()
        p.locator("#learn-tab-planned").click()
        link = p.locator(f'.already [data-action="{action}"]')
        title = link.inner_text().removeprefix("Mission: ")
        link.click()
        p.locator("#main h1, #main h2").filter(has_text=title).first.wait_for()
    assert p.errors == []
