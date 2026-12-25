"""A Python review says when its activity is in a module not started yet."""
from test_python import act, open_exercise, origins, page, pybrowser, run  # noqa: F401


def test_a_review_from_another_module_says_so(page):  # noqa: F811
    p = page
    p.set_viewport_size({"width": 1280, "height": 900})
    open_exercise(p, "py0.conversion-rate")
    solution = p.evaluate("import('/python/content/index.mjs').then(m => m.exerciseById['py0.conversion-rate'].solution)")
    run(p, solution, tests=True, ex="py0.conversion-rate")
    act(p, "py-home")
    act(p, "py-reviews")
    modules = p.evaluate("import('/python/content/index.mjs').then(m => Object.fromEntries(m.MODULES.flatMap(x => x.exercises.map(e => [e.id, x.id]))))")
    far = 0
    for section in p.locator("#main .section").all():
        button = section.locator('[data-action^="py-revstart-"]')
        if not button.count():
            continue
        target = button.get_attribute("data-action")[len("py-revstart-"):].split("|")[0]
        other = modules[target] != modules["py0.conversion-rate"]
        far += other
        assert ("a module you have not started" in section.inner_text()) == other
    assert far >= 1
    p.locator("#nav [data-nav=\"passport\"]").click()
    assert "(in a module not started yet)" in p.locator("#pyPassport").inner_text()
    assert p.errors == [] and p.csp == []
