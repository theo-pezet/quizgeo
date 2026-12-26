"""Guided Python projects: read what one asks, start it, find it again."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_a_guided_project_is_read_then_started_then_found_again(page):  # noqa: F811
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    # From the module that prepares it.
    act(page, "py-pjshow-harbor-pine-orders")
    guide = page.locator("#guide-harbor-pine-orders")
    assert guide.get_attribute("open") is not None and page.locator(".guide[open]").count() == 1
    assert page.evaluate("document.activeElement.parentElement.id") == "guide-harbor-pine-orders"
    text = guide.inner_text()
    assert "After Module 2: Text and files" in text and "1 file to write" in text and "Write the three functions" in text
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert "No project yet." in page.inner_text("main")
    act(page, "py-pjguide-harbor-pine-orders")
    page.wait_for_selector("#pyTodo")
    assert "Find out which orders of the shop make money" in page.inner_text("#pyTodo")
    # Back: the same button opens the same project, and creates no second one.
    act(page, "py-projects")
    wait_until(page, "document.activeElement.textContent === 'Your projects'")
    assert page.locator(".guide[open]").count() == 0
    assert "Started · 0 of 1 file written" in guide.inner_text()
    guide.locator("summary").click()
    act(page, "py-pjguide-harbor-pine-orders")
    page.wait_for_selector("#pyTodo")
    act(page, "py-projects")
    assert page.locator('[data-action^="py-pjopen-"]').count() == 1
    # A project of the learner's own that has the name is never touched.
    page.fill("#pyNewName", "harbor-pine-search")
    page.select_option("#pyNewTemplate", "empty")
    act(page, "py-pjnew")
    page.wait_for_selector('[data-action="py-pjfile-helpers.py"]')
    act(page, "py-projects")
    page.locator("#guide-harbor-pine-search summary").click()
    act(page, "py-pjguide-harbor-pine-search")
    page.wait_for_selector("#pyTodo")
    assert page.inner_text("#pyTitle") == "harbor-pine-search-2"


def test_a_case_leads_to_its_project(page):  # noqa: F811
    act(page, "mission")
    page.locator('[data-action="py-pjshow-harbor-pine-search"]').click()
    assert page.locator("#guide-harbor-pine-search").get_attribute("open") is not None
    wait_until(page, "document.activeElement.tagName === 'SUMMARY'")
    # The keyboard goes on from there, and can come back.
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.dataset.action") == "py-pjguide-harbor-pine-search"
    page.keyboard.press("Shift+Tab")
    assert page.evaluate("document.activeElement.parentElement.id") == "guide-harbor-pine-search"


def test_the_search_finds_a_guided_project(page):  # noqa: F811
    for words, key in (("churn", "churn-model"), ("weekly report", "weekly-report"), ("orders make money", "harbor-pine-orders")):
        page.keyboard.press("Control+k")
        page.fill("#globalSearchInput", words)
        row = page.locator("#globalSearch .search-result", has_text="Python project").first
        row.click()
        wait_until(page, f"document.activeElement.parentElement.id === 'guide-{key}'")


def test_a_project_can_be_finished(page):  # noqa: F811
    act(page, "mission")
    assert "0 of" in page.inner_text("#missionsMap [data-action='missions-goto-journey']")
    act(page, "py-pjshow-harbor-pine-orders")
    act(page, "py-pjguide-harbor-pine-orders")
    page.wait_for_selector("#pyTodo")
    model = page.evaluate("import('/python/content/harbor-pine.mjs').then((m) => m.HARBOR_ORDERS_TEMPLATE.modelFiles['shop/figures.py'])")
    for path, text in (("shop/figures.py", model), ("RECOMMENDATION.md", "Raise the limit to 60 euros, then look again in a month.")):
        act(page, f"py-pjfile-{path}")
        page.fill("#pyCode", text)
        wait_until(page, "document.getElementById('pySaved').textContent === 'Saved on this device'")
    act(page, "py-pjfile-main.py")
    assert page.inner_text("#pyGridDone").endswith("once this is done: the self-assessment.")
    for box in page.locator("#pyGrid input").all():
        box.check()
    assert "✓ Finished" in page.inner_text("#pyGridDone")
    act(page, "py-projects")
    assert "✓ Finished" in page.inner_text("#guide-harbor-pine-orders")
    act(page, "mission")
    wait_until(page, "document.querySelector(\"#missionsMap [data-action='missions-goto-journey']\").textContent.includes('1 of')")
