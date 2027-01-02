"""Safari cuts the database of a tab left in the background: work typed afterwards is still saved."""
from phone import unfold_and_click
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_python import act, open_exercise, origins, page, pybrowser, saved, wait_until  # noqa: F401

KEEP_CONNECTIONS = """(() => {
  const open = IDBFactory.prototype.open;
  window.__dbs = [];
  IDBFactory.prototype.open = function (...a) {
    const r = open.apply(this, a);
    r.addEventListener('success', () => window.__dbs.push(r.result));
    return r;
  };
})()"""
CUT = "window.__dbs.forEach((db) => db.close())"


def test_python_code_is_saved_after_a_cut(page):  # noqa: F811
    page.add_init_script(KEEP_CONNECTIONS)
    page.reload()
    page.wait_for_selector("#nav button")
    open_exercise(page)
    page.fill("#pyCode", "x = 1\n")
    assert "x = 1" in str(saved(page, lambda s: "x = 1" in str(s)))
    page.evaluate(CUT)
    page.fill("#pyCode", "x = 2\n")
    assert "x = 2" in str(saved(page, lambda s: "x = 2" in str(s)))
    wait_until(page, "document.getElementById('pySaved').dataset.state !== 'saving'")
    assert "not saved" not in page.inner_text("#pySaved").lower()
    page.reload()
    page.wait_for_selector("#nav button")
    open_exercise(page)
    assert page.input_value("#pyCode") == "x = 2\n"


def test_web_page_is_saved_after_a_cut(jspage):  # noqa: F811
    page = jspage
    page.add_init_script(KEEP_CONNECTIONS)

    def write_page():
        page.reload()
        page.wait_for_selector("#nav button")
        act(page, "lab")
        page.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
        page.wait_for_selector("#atlasPath")
        unfold_and_click(page, "atlas-open-atlas.html-document")
        page.wait_for_selector("#atlasHtml")

    write_page()
    for text in ("<p>before</p>", "<p>after</p>"):
        page.fill("#atlasHtml", text)
        page.wait_for_timeout(1500)
        wait_until(page, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        page.evaluate(CUT)
    write_page()
    assert page.input_value("#atlasHtml") == "<p>after</p>"
