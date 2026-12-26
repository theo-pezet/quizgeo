"""Python home and Passport: what matters first, in pages that used to be endless on a phone."""
from conftest import act
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401


def test_the_passport_shows_what_was_practised_first(jspage):  # noqa: F811
    p = jspage
    act(p, "skill")
    p.wait_for_selector("#atlasPassport [data-atlas-skill]", state="attached")
    summary = p.locator("#passportSummary")
    assert summary.inner_text().count("0 skills practised") == 3
    # An empty lab says so in one line: its rules wait until there is something to read.
    for lab in ("finance", "python"):
        assert "No skill practised yet." in p.inner_text(f"#passport-{lab}") and "vidence policy" not in p.inner_text(f"#passport-{lab}")
    assert p.locator("#passportLabs tr:visible").count() == 0
    # Work in a later module counts, although the first modules are untouched.
    open_item(p, "list-catalogue")
    write(p, solution(p, "list-catalogue"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    act(p, "skill")
    p.locator("#passportSummary li", has_text="ATLAS").get_by_text("1 skill practised").wait_for()
    assert p.locator("#passport-atlas .passport-empty").count() == 0
    assert p.locator("[data-forms-skill='web.lists-render.apply']").is_visible()
    # Everything stays one click away.
    p.check("#passportAll")
    assert p.locator("#passportLabs [data-practised]:visible").count() > 250
    assert p.locator("#passportLabs .passport-empty:visible").count() == 0
    act(p, "home")
    act(p, "skill")
    assert p.is_checked("#passportAll")
    p.uncheck("#passportAll")
    p.locator("[data-action='passport-goto-python']").click()
    assert p.evaluate("document.activeElement.textContent") == "Python"
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollHeight") < 6000
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []


def test_python_home_gives_the_next_step(jspage):  # noqa: F811
    p = jspage
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    path = p.locator("#pyPath")
    assert "Click-through rate" in path.inner_text() and path.locator("li").count() == p.evaluate("import('/python/content/index.mjs').then((m) => m.MODULES.length)")
    for number in (0, 8):
        path.locator(f"[data-action='py-goto-{number}']").click()
        assert p.evaluate("document.activeElement.textContent").startswith(f"Module {number}")
    # Code typed in a later exercise makes it the next step.
    p.locator("#main [data-action^='py-open-']").nth(5).click()
    p.wait_for_selector("#pyCode")
    p.fill("#pyCode", "print('started')")
    act(p, "py-home")
    p.wait_for_selector("#pyPath:has-text('you have started it')")
    path.get_by_role("button", name="Continue").click()
    p.wait_for_selector("#pyCode")
    assert p.input_value("#pyCode") == "print('started')"
    assert p.errors == []


def test_small_screen_details(jspage):  # noqa: F811
    p = jspage
    act(p, "lab")
    act(p, "lab-0")
    act(p, "l-chapter-business")
    act(p, "l-lesson-fin.contribution")
    for width in (320, 390):
        p.set_viewport_size({"width": width, "height": 844})
        for label in p.locator("fieldset.choice label").all():
            assert label.bounding_box()["height"] >= 43.9
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    p.set_viewport_size({"width": 1280, "height": 900})
    act(p, "home")
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    p.locator("#main [data-action^='py-open-']").first.click()
    p.wait_for_selector("#pyCode")
    for width in (320, 390):
        # A long title shortens; the save state stays inside its button.
        p.set_viewport_size({"width": width, "height": 844})
        chip = p.locator("#saveIndicator").evaluate("e => [e.scrollWidth, e.clientWidth, e.getBoundingClientRect().right]")
        assert chip[0] <= chip[1] + 1 and chip[2] <= width, chip
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert p.errors == []


def test_a_new_python_exercise_shows_the_words_it_needs(jspage):  # noqa: F811
    p = jspage
    docs = lambda: p.get_attribute("#pyDocs", "open") is not None  # noqa: E731

    def visit():
        act(p, "lab")
        p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        act(p, "py-open-py0.pacing")
        p.wait_for_selector("#pyCode")

    visit()
    assert docs() and "remainder" in p.inner_text("#pyDocs")
    # Before the hints, and free: nothing is recorded as help.
    assert p.locator("#pyDocs").bounding_box()["y"] < p.locator("[data-action='py-hint-py0.pacing']").bounding_box()["y"]
    p.fill("#pyCode", "print('started')")
    p.wait_for_function("() => document.querySelector('#pySaved').textContent.includes('Saved')")
    p.reload()
    p.wait_for_selector("#nav button")
    visit()
    assert not docs(), "work already started opens on the task alone"
    assert p.errors == []


def test_python_list_is_short_on_a_phone_and_leads_back_to_the_modules(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    p.wait_for_selector("#pyPath")
    rows = p.locator(".listrow[data-action^='py-open-']")
    assert p.evaluate("document.documentElement.scrollHeight") / rows.count() < 60, "one long screen per exercise again"
    first = rows.first
    assert "Not started" in first.text_content(), "a screen reader still hears the state"
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    p.locator("[data-action='py-goto-top']:visible").last.click()
    assert p.evaluate("document.activeElement.textContent") == "All modules"
    header = p.evaluate("document.querySelector('.topbar, header').getBoundingClientRect().bottom")
    assert p.evaluate("document.activeElement.getBoundingClientRect().top") >= header - 1, "the heading is under the top bar"


def test_python_modules_are_grouped_in_parts(jspage):  # noqa: F811
    p = jspage
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    p.wait_for_selector("#pyPath")
    parts = p.locator("#pyPath h4")
    assert parts.count() == p.locator("#pyPath ol").count() == 4
    links = p.locator("#pyPath ol button").all_inner_texts()
    modules = [t for t in p.locator("#main h2").all_inner_texts() if t.startswith("Module ")]
    assert [t.split("\n")[0].replace(": ", " · ", 1) for t in links] == modules, "each module once, in order"
    p.locator("#pyPath ol button").last.click()
    assert p.evaluate("document.activeElement.textContent") == modules[-1]
    assert p.errors == []


def test_a_phone_opens_only_the_module_in_progress(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    act(p, "lab")
    act(p, "learn-tab-python")
    act(p, "lab-1")
    opened = "() => [...document.querySelectorAll('.modulerows[open]')].map((d) => d.id)"
    assert p.evaluate(opened) == ["pyRows0"]
    # Going to a module opens it, and it is still open after an exercise.
    act(p, "py-goto-9")
    assert p.evaluate("document.activeElement.textContent").startswith("Module 9")
    p.locator("#pyRows9 .listrow").nth(1).click()
    p.wait_for_selector("#pyCode, #pyTitle")
    act(p, "py-home")
    p.wait_for_selector("#pyPath")
    assert p.evaluate(opened) == ["pyRows0", "pyRows9"]
    # The keyboard opens a module too.
    p.locator("#pyRows3 > summary").focus()
    p.keyboard.press("Enter")
    assert p.locator("#pyRows3 .listrow").first.is_visible()
    act(p, "lab")
    p.locator("[data-action^='lab-']", has_text="ATLAS").first.click()
    p.wait_for_selector("#atlasPath")
    assert len(p.evaluate(opened)) == 1
    assert p.evaluate("document.documentElement.scrollHeight") < 10000
    act(p, "atlas-goto-5")
    assert p.locator("#atlasRows5 .listrow").first.is_visible()
    # A computer screen keeps the whole list.
    p.set_viewport_size({"width": 1280, "height": 900})
    act(p, "home")
    open_atlas(p)
    assert p.locator(".modulerows").count() == 0
    assert p.errors == []
