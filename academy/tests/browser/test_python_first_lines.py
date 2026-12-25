"""Someone who has never written code: from the Python page to the first function, on a phone."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401

SOLUTIONS = "import('/python/content/first-lines.mjs').then((m) => m.FIRST_LINES.map((e) => [e.id, e.title, e.solution]))"


def open_python(p):
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    p.wait_for_selector("#pyPath")


def test_from_zero_to_a_function(page):  # noqa: F811
    p = page
    open_python(p)
    p.set_viewport_size({"width": 390, "height": 844})
    path = p.locator("#pyPath")
    assert "Your first line" in path.inner_text()
    path.get_by_role("button", name="Start").click()
    steps = p.evaluate(SOLUTIONS)
    for i, (exercise, title, solution) in enumerate(steps):
        p.locator("#pyTitle", has_text=title).wait_for()
        act(p, "py-pane-main")
        p.fill("#pyCode", solution)
        p.locator(f"[data-action='py-test-{exercise}']").first.click()
        p.get_by_role("button", name="Next:").wait_for(timeout=60000)
        assert p.evaluate("document.documentElement.scrollWidth") <= 390, exercise
        p.get_by_role("button", name="Next:").click()
    p.wait_for_selector("#pyTitle:has-text('Click-through rate')")
    assert p.errors == []


def test_someone_who_writes_code_is_not_sent_back(page):  # noqa: F811
    p = page
    open_python(p)
    path = p.locator("#pyPath")
    path.get_by_role("button", name="Click-through rate").click()
    p.wait_for_selector("#pyTitle:has-text('Click-through rate')")
    p.fill("#pyCode", p.evaluate("import('/python/content/index.mjs').then((m) => m.exerciseById['py0.ctr'].solution)"))
    p.locator("[data-action='py-test-py0.ctr']").first.click()
    p.get_by_role("button", name="Next:").wait_for(timeout=60000)
    act(p, "py-home")
    p.wait_for_selector("#pyPath")
    assert "Numbers that arrive as text" in path.inner_text() and "Your first line" not in path.inner_text()
    assert p.errors == []
