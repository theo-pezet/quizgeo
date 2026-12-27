"""Never “Saved” while a store has not opened yet, in every engine.

The published test of lot 4 replaces indexedDB.open on the object itself, which
WebKit ignores: there, CI leaves that one out, and this one takes its place."""


def test_the_save_button_waits_for_every_store(context, base_url):
    context.add_init_script("""(() => {
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (name, ...rest) { return name === "skilltrail-python" ? {} : open.call(this, name, ...rest); };
    })()""")
    page = context.new_page()
    page.set_default_timeout(10000)
    page.goto(base_url)
    page.wait_for_selector("#nav button")
    seen = {page.evaluate("document.getElementById('saveIndicator').dataset.saveState")}
    for _ in range(15):
        page.wait_for_timeout(100)
        seen.add(page.evaluate("document.getElementById('saveIndicator').dataset.saveState"))
    assert "saved" not in seen and "loading" in seen, seen
