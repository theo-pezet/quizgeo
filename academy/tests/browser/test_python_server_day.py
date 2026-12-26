"""Practice project "A day at the server of the shop", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_from_the_template_to_the_journal(page):  # noqa: F811
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "server day")
    page.select_option("#pyNewTemplate", "harbor-pine-server")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "play one day of requests again" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-server.mjs').then(m => m.HARBOR_SERVER_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-shop/server.py")
    page.fill("#pyCode", model["shop/server.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 10, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "24 new orders, 2409 €. 4 second clicks made no second order." in out and "192.0.2.50: 6 refused out of 12" in out, out
    # Files written by a run are not listed in the browser: the report shows one visitor instead.
    act(page, "py-pjfile-main.py")
    page.fill("#pyCode", page.input_value("#pyCode").replace('LOOK_AT = ""', 'LOOK_AT = "203.0.113.9"'))
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "All that 203.0.113.9 asked:" in out and '"price": 0' in out and "GET /orders/1024" in out and "max-" not in out.replace('"key": "max-', ""), out
    assert page.csp == [] and page.errors == []
