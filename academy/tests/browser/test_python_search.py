"""Practice project "Which pages should we improve first?", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_the_whole_report_from_the_template_to_the_three_rankings(page):  # noqa: F811
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "search")
    page.select_option("#pyNewTemplate", "harbor-pine-search")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Read two months of search results" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-search.mjs').then(m => m.HARBOR_SEARCH_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-search/report.py")
    page.fill("#pyCode", model["search/report.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 6, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "3468 clicks come from people who typed the name of the shop" in out and "207.42 €  work paid back in 3.1 months" in out, out
    assert page.csp == [] and page.errors == []
