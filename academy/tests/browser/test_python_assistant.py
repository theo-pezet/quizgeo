"""Practice project "Should an assistant sort the messages?", in the real Runner."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def test_the_trial_from_the_template_to_the_danger_words(page):  # noqa: F811
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", "assistant")
    page.select_option("#pyNewTemplate", "harbor-pine-assistant")
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    assert "Judge two prompts on 40 sorted messages" in page.inner_text("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)

    def go_and_wait(action):
        before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
        act(page, action)
        wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)

    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.pass").count() == 0
    model = page.evaluate("import('/python/content/harbor-assistant.mjs').then(m => m.HARBOR_ASSISTANT_TEMPLATE.modelFiles)")
    act(page, "py-pjfile-assistant/sorting.py")
    page.fill("#pyCode", model["assistant/sorting.py"])
    go_and_wait("py-pjtest")
    assert page.locator("#pyTests li.fail").count() == 0 and page.locator("#pyTests li.pass").count() == 5, page.inner_text("#pyTests")
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "right 36, wrong 3, to a person 1" in out and "dangerous products missed: 3 of 8" in out, out
    act(page, "py-pjfile-config.py")
    page.fill("#pyCode", page.input_value("#pyCode").replace("DANGER_WORDS = []", 'DANGER_WORDS = ["smoke", "burning"]'))
    go_and_wait("py-pjrun")
    out = page.inner_text("#pyConsole")
    assert "danger word for nothing: m13" in out and "Danger words: smoke, burning." in out, out
    assert page.csp == [] and page.errors == []
