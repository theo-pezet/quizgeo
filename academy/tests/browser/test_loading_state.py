"""Never "Saved" while a store has not opened yet, in every engine.

QA12 INDEPENDENT FINAL FIX 01: the lot 4 test also simulates the slow store
with IDBFactory.prototype.open, so it now runs in WebKit too instead of being
replaced there by this loading-only check. This test stays as a focused
cross-engine guard for the aggregate save indicator."""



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
