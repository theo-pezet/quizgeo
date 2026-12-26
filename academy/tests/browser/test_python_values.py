"""A failed Python check shows what the learner's code gave."""
from test_python import act, open_exercise, origins, page, pybrowser, run, wait_until  # noqa: F401


def test_an_exercise_shows_the_value_of_each_side(page):  # noqa: F811
    p = page
    open_exercise(p, "py0.top-campaigns")
    run(p, "def top_campaigns(campaigns, n=3, min_spend=500):\n    return ['<b>Z</b>']", tests=True, ex="py0.top-campaigns")
    text = p.inner_text("#pyTests")
    assert "must be true" in text and "is ['<b>Z</b>']" in text, text
    assert p.locator("#pyTests .checksides b").count() == 0
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == [] and p.csp == []


def test_a_project_shows_the_value_too(page):  # noqa: F811
    p = page
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(p, "py-projects")
    p.fill("#pyNewName", "search")
    p.select_option("#pyNewTemplate", "harbor-pine-search")
    act(p, "py-pjnew")
    p.wait_for_selector("#pyTodo")
    wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    model = p.evaluate("import('/python/content/harbor-search.mjs').then(m => m.HARBOR_SEARCH_TEMPLATE.modelFiles['search/report.py'])")
    act(p, "py-pjfile-search/report.py")
    p.fill("#pyCode", model.replace('row["impressions"] / months', 'row["impressions"]'))
    before = p.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(p, "py-pjtest")
    wait_until(p, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)
    text = p.inner_text("#pyTests")
    assert "two is [{'page': '/a', 'more_clicks': 100, 'gain': 20.0}]" in text and "The check failed." not in text, text
    assert p.errors == [] and p.csp == []
