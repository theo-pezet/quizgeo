"""The ATLAS home page says where to go next, and leads there."""
from conftest import act
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401


def test_next_step_follows_the_learner(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    path = p.locator("#atlasPath")
    assert "Structure of an HTML document" in path.inner_text() and path.locator("li").count() == p.locator("#main h2", has_text="Module ").count()
    path.get_by_role("button", name="Start").click()
    p.wait_for_selector("#main h1:has-text('Structure of an HTML document')")
    # Started later in the path: it becomes the next step, until it is passed.
    open_item(p, "list-catalogue")
    write(p, "// started")
    wait_until(p, "document.querySelector('#atlasSaveStatus').textContent.includes('Saved')")
    act(p, "atlas-home")
    assert "Build a list from data" in path.inner_text() and "you have started it" in path.inner_text()
    path.get_by_role("button", name="Continue").click()
    p.wait_for_selector("[data-forms-item='atlas.forms-list-catalogue']")
    write(p, solution(p, "list-catalogue"))
    run_tests(p)
    act(p, "atlas-home")
    assert "Structure of an HTML document" in path.inner_text()
    assert "1 of 6" in path.locator("li", has_text="Module 5").inner_text()
    assert p.errors == []


def test_module_links_move_to_the_module(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    p.set_viewport_size({"width": 390, "height": 844})
    for number in range(7):
        p.locator(f"[data-action='atlas-goto-{number}']").click()
        assert p.evaluate("document.activeElement.textContent").startswith(f"Module {number}")
        top = p.evaluate("document.activeElement.getBoundingClientRect().top")
        assert 0 <= top < 844, (number, top)
    assert p.evaluate("document.documentElement.scrollWidth") <= 390


def test_a_new_file_removes_the_answer_about_the_previous_one(jspage, tmp_path):  # noqa: F811
    p = jspage
    open_atlas(p)
    bad = tmp_path / "bad.json"
    bad.write_text("not json", encoding="utf-8")
    p.set_input_files("#atlasImport", str(bad))
    p.wait_for_selector("#atlasImportError")
    # Hold the next file while it is being read.
    p.evaluate("() => { File.prototype.text = () => new Promise((done) => { window.release = () => done('{}'); }); }")
    p.set_input_files("#atlasImport", str(bad))
    p.wait_for_function("() => Boolean(window.release)")
    assert p.locator("#atlasImportError").count() == 0
    p.evaluate("() => window.release()")
    p.wait_for_selector("#atlasImportError")
    assert p.errors == []


def test_passed_work_comes_back_after_a_week(jspage):  # noqa: F811
    p = jspage
    open_item(p, "list-catalogue")
    answer = solution(p, "list-catalogue")
    write(p, answer)
    run_tests(p)
    act(p, "atlas-home")
    assert p.locator("#atlasAgain").count() == 0
    later = p.evaluate("Date.now()") + 8 * 86_400_000
    p.clock.set_fixed_time(later / 1000)  # seconds
    act(p, "lab")
    open_atlas(p)
    again = p.locator("#atlasAgain")
    assert "8 days ago" in again.inner_text()
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    again.get_by_role("button", name="Build a list from data").click()
    p.wait_for_function("() => document.activeElement?.dataset?.action === 'atlas-forms-start'")
    # The original code comes back, and the earlier version is still listed.
    before = p.input_value("#formsCode")
    p.keyboard.press("Enter")
    p.wait_for_function("(old) => document.querySelector('#formsCode').value !== old", arg=before)
    wait_until(p, "document.querySelector('#atlasSaveStatus').textContent.includes('Saved')")
    # Work in progress is the next step, no longer a suggestion.
    p.set_viewport_size({"width": 1200, "height": 900})
    act(p, "atlas-home")
    assert p.locator("#atlasAgain").count() == 0
    assert p.errors == []
