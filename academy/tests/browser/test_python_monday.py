"""Practice project "Write the Monday report once", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_the_monday_report_from_the_missions_page_to_the_file(page):  # noqa: F811
    act(page, "mission")
    page.wait_for_selector("#mondayCase [data-journey='monday-all'][data-state=new]")
    page.locator("#mondayCase [data-journey='monday-all']").click()
    page.locator('[data-action="py-pjguide-harbor-pine-monday"]').click()
    page.wait_for_selector("#pyTodo")
    assert "weekly report of the shop" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-monday.mjs').then(m => m.HARBOR_MONDAY_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-report/weekly.py")
    page.fill("#pyCode", model["report/weekly.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 9, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "+31.1% against the week before" in out and "Without it: €400" in out, out
    act(page, "mission")
    page.wait_for_selector("#mondayCase [data-journey='monday-all'][data-state=started]")
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.csp == [] and page.errors == []
