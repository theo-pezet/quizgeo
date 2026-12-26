"""Practice project "Which words waste our money?", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_from_the_template_to_the_blocked_words(page):  # noqa: F811
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "adverts")
    page.select_option("#pyNewTemplate", "harbor-pine-adverts")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Read 77 searches word by word" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-adverts.mjs').then(m => m.HARBOR_ADVERTS_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-adverts/words.py")
    page.fill("#pyCode", model["adverts/words.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 6, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "73 searches have fewer than 100 clicks" in out and "BLOCKED is empty in config.py" in out, out
    act(page, "py-pjfile-config.py")
    page.fill("#pyCode", page.input_value("#pyCode").replace("BLOCKED = []", 'BLOCKED = ["how", "plans", "free", "repair", "bulb"]'))
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "20 searches stopped, 249.03 € not paid, 0 orders lost." in out and "444.25 €" in out, out
    assert page.csp == [] and page.errors == []
