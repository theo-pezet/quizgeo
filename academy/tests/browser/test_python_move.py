"""Practice project "The shop moves to a new site", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_from_the_template_to_the_first_decision(page):  # noqa: F811
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "move")
    page.select_option("#pyNewTemplate", "harbor-pine-move")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Give each page of the old site its new address" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-move.mjs').then(m => m.HARBOR_MOVE_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-move/plan.py")
    page.fill("#pyCode", model["move/plan.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 8, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "Our van crosses the mountains" in out and "15 pages wait for your decision" in out, out
    act(page, "py-pjfile-config.py")
    page.fill("#pyCode", page.input_value("#pyCode").replace("DECIDED = {\n", 'DECIDED = {\n    "/products/lighthouse-lamp.html": "/lamps/beacon-lamp",\n    "/blog/delivery.html": None,\n'))
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "14 pages wait for your decision: 6119 visits and 3734 €." in out and "1 pages given up on purpose" in out, out
    assert page.csp == [] and page.errors == []
