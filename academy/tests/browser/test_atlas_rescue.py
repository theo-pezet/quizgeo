"""When the saved Python or ATLAS work cannot be read: download it as it is,
set it aside with a checked copy, and save again. Nothing is lost."""
import pathlib

import pytest

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

BROKEN = '{"schema":"broken", "code":"print(1) é'
KV = """async ([name, change]) => {
  const db = await new Promise((ok, ko) => { const r = indexedDB.open(name, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const tx = db.transaction('kv', 'readwrite'), kv = tx.objectStore('kv');
  for (const [k, v] of Object.entries(change ?? {})) kv.put(v, k);
  const all = {};
  const keys = kv.getAllKeys(), values = kv.getAll();
  await new Promise((ok, ko) => { tx.oncomplete = ok; tx.onerror = () => ko(tx.error); });
  keys.result.forEach((k, i) => { all[k] = values.result[i]; });
  db.close();
  return all;
}"""


def reload(page):
    page.reload()
    page.wait_for_selector("#nav button")


def open_lab(page, which):
    if which == "atlas":
        open_atlas(page)
        return
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector("text=Export my Python work")


def break_save(page, which, text=BROKEN):
    page.evaluate(KV, ["skilltrail-" + which, {"state": {"text": text, "rev": 1}}])
    reload(page)
    open_lab(page, which)
    page.wait_for_selector(f"#rescue-{which}")


@pytest.mark.parametrize("which", ["python", "atlas"])
def test_an_unreadable_save_is_downloaded_set_aside_and_saving_works_again(jspage, which):
    page, name = jspage, "skilltrail-" + which
    page.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'dark')")
    break_save(page, which)
    with page.expect_download() as got:
        act(page, "rescue-download-" + which)
    assert pathlib.Path(got.value.path()).read_text(encoding="utf-8") == BROKEN
    # Asking changes nothing.
    assert page.locator(f"#rescueAsk-{which}").is_hidden()
    act(page, "rescue-ask-" + which)
    assert page.evaluate(KV, [name, None])["state"]["text"] == BROKEN
    assert page.evaluate("document.activeElement.dataset.action") == "rescue-aside-" + which
    with page.expect_navigation():
        act(page, "rescue-aside-" + which)
    page.wait_for_selector("#nav button")
    kept = page.evaluate(KV, [name, None])
    aside = [k for k in kept if k.startswith("aside-")]
    assert len(aside) == 1 and kept[aside[0]]["state"] == {"text": BROKEN, "rev": 1}
    open_lab(page, which)
    assert page.locator(f"#rescue-{which}").count() == 0
    assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "dark"
    # And new work is saved.
    page.evaluate("""async (which) => {
      if (which === 'python') { const { openIdbStorage } = await import('/python/idb.mjs'); const { openPythonStore, validate } = await import('/python/store.mjs');
        const b = await openIdbStorage({ validate: (t) => validate(JSON.parse(t)) }); const s = openPythonStore(b.storage); if (!s.save('py0.ctr', 'x = 1', 'start')) throw Error(s.problem()); await b.flush(); b.close(); }
      else { const { openAtlasStore } = await import('/atlas/storage.mjs'); const s = await openAtlasStore(); if (s.error()) throw s.error(); }
    }""", which)
    if which == "python":
        assert "x = 1" in page.evaluate(KV, [name, None])["state"]["text"]


@pytest.mark.parametrize("which", ["python", "atlas"])
def test_the_work_of_a_newer_page_is_not_set_aside(jspage, which):
    page, text = jspage, '{"schema":"skilltrail.python","version":99}'
    if which == "python":
        break_save(page, which, text)
        act(page, "rescue-ask-python")
        act(page, "rescue-aside-python")
        page.wait_for_selector("text=newer version of the page")
    else:
        page.evaluate(KV, ["skilltrail-atlas", {"state": {"text": text, "rev": 1}}])
        reload(page)
        open_lab(page, which)
        page.wait_for_selector("text=written by a newer version")
        assert page.locator("#rescue-atlas").count() == 0
    kept = page.evaluate(KV, ["skilltrail-" + which, None])
    assert list(kept) == ["state"] and kept["state"]["text"] == text


def test_an_old_python_save_that_cannot_be_read_gets_the_same_way_out(jspage):
    page = jspage
    page.evaluate("localStorage.setItem('skilltrail.python.v1', '{broken')")
    reload(page)
    open_lab(page, "python")
    page.set_viewport_size({"width": 320, "height": 700})
    page.wait_for_selector("#rescue-python")
    act(page, "rescue-ask-python")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    with page.expect_navigation():
        act(page, "rescue-aside-python")
    page.wait_for_selector("#nav button", state="attached")
    kept = page.evaluate(KV, ["skilltrail-python", None])
    assert [v["legacy"] for k, v in kept.items() if k.startswith("aside-")] == ["{broken"]
    assert page.evaluate("localStorage.getItem('skilltrail.python.v1')") is None
