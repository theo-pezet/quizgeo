"""The ATLAS home page says where to go next, and leads there."""
from conftest import act
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401


def test_next_step_follows_the_learner(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    path = p.locator("#atlasPath")
    assert "Structure of an HTML document" in path.inner_text() and path.locator("li").count() == 8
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
