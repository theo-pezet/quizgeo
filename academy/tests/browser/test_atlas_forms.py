"""ATLAS Module 4 (forms and interactive apps) in a real page, with the real
isolated Runner: live page, tests, Stop, saving, help, backup and passport.

Same engines as test_atlas_js.py: Chromium by default, PY_BROWSERS for others.
"""
import json

import pytest

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401

ITEMS = ["reading", "validating", "errors", "state", "submission", "debugging", "checkout"]
PREVIEW = "#formsPreview "


def solution(p, name):
    """The published solution, read from the module the page itself uses."""
    return p.evaluate(
        "async (id) => (await import('/atlas/forms-curriculum.mjs')).getFormsItem(id).solution", f"atlas.forms-{name}"
    )


def open_item(p, name):
    open_atlas(p)
    p.locator(f"[data-action='atlas-forms-open-atlas.forms-{name}']").click()
    p.wait_for_selector(f"[data-forms-item='atlas.forms-{name}']")
    p.wait_for_selector("#formsRun:not([disabled])")


def write(p, code):
    p.fill("#formsCode", code)


def run(p):
    p.click("#formsRun")
    p.wait_for_selector("#formsPreview[data-live=true]")


def run_tests(p):
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]", timeout=30000)


def forms(p):
    """What is really in IndexedDB, not what the page says."""
    return p.evaluate(
        """() => new Promise((resolve, reject) => {
          const open = indexedDB.open('skilltrail-atlas');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result, get = db.transaction('kv').objectStore('kv').get('state');
            get.onsuccess = () => { db.close(); resolve(get.result ? JSON.parse(get.result.text).forms ?? null : null); };
          };
        })"""
    )


def test_learner_flow_run_use_test_save(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, solution(p, "reading"))
    run(p)
    p.locator(PREVIEW + "#name").click()
    p.keyboard.type("Ada Lovelace")
    p.keyboard.press("Tab")
    p.keyboard.type("ada@example.com")
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#confirmation", has_text="Thank you, Ada Lovelace. News will go to ada@example.com.").wait_for()
    assert p.locator(PREVIEW + "#name").input_value() == "Ada Lovelace"
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 2
    data = forms(p)
    assert len(data["attempts"]) == 1 and "passed" not in data["attempts"][0]
    p.reload()
    p.wait_for_selector("#nav button")
    open_item(p, "reading")
    assert "preventDefault" in p.input_value("#formsCode")
    act(p, "atlas-home")
    assert "Passed on your own" in p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").inner_text()
    act(p, "skill")
    assert p.locator("[data-forms-skill='web.forms-read.apply']").get_attribute("data-forms-evidence") == "independent"
    assert p.errors == []


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):
    p = jspage
    open_item(p, name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    assert p.locator("#formsResults .forms-why").count() >= 1
    write(p, solution(p, name))
    assert "You changed the code since these tests." in p.inner_text("#formsResults")
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_keyboard_order_in_the_checkout(jspage):
    """Errors, focus and disabled states reach the real controls."""
    p = jspage
    open_item(p, "checkout")
    write(p, solution(p, "checkout"))
    run(p)
    p.locator(PREVIEW + "#pay").click()
    name = p.locator(PREVIEW + "#name")
    p.locator(PREVIEW + "#name-error", has_text="Enter your name.").wait_for()
    assert name.get_attribute("aria-invalid") == "true"
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.activeElement?.id === 'name'")
    p.keyboard.type("Noor")
    wait_until(p, "!document.querySelector('#formsPreview').shadowRoot.querySelector('#name').hasAttribute('aria-invalid')")
    p.locator(PREVIEW + "#email").fill("noor@example.com")
    p.locator(PREVIEW + "#delivery").select_option("pickup")
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelector('#address').disabled")
    p.locator(PREVIEW + "#gift").check()
    p.locator(PREVIEW + "#total", has_text="€27").wait_for()
    p.locator(PREVIEW + "#pay").click()
    p.locator(PREVIEW + "#status", has_text="Order placed for Noor: €27").wait_for()
    wait_until(p, "document.querySelector('#formsPreview').shadowRoot.querySelector('#pay').disabled")
    assert p.errors == []


def test_unprevented_submit_never_reloads_the_real_page(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, "const form = document.querySelector('#signup');")
    run(p)
    url = p.url
    p.evaluate("window.__still = true")
    p.locator(PREVIEW + "#join").click() if p.locator(PREVIEW + "#join").count() else p.locator(PREVIEW + "button").first.click()
    p.wait_for_selector("#formsPreview[data-live=false]")
    assert "would now reload the page" in p.inner_text("#formsMessage")
    assert p.url == url and p.evaluate("window.__still") is True


def test_endless_loop_is_stopped_and_nothing_is_recorded(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, "while (true) {}")
    p.click("#formsTest")
    p.wait_for_selector("#formsTest:not([disabled])", timeout=20000)
    assert "Nothing was recorded" in p.inner_text("#formsMessage")
    p.click("#formsRun")
    p.wait_for_selector("#formsError", timeout=20000)
    assert "did not finish" in p.inner_text("#formsError")
    write(p, solution(p, "reading"))
    run(p)  # the engine is usable again
    assert forms(p)["attempts"] == []


def test_stop_button_during_tests(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, "while (true) {}")
    run_button = p.locator("#formsTest")
    run_button.click()
    p.locator("#formsStop:not([disabled])").click()
    p.wait_for_selector("#formsTest:not([disabled])", timeout=20000)
    assert "Nothing was recorded" in p.inner_text("#formsMessage")
    write(p, solution(p, "reading"))
    run_tests(p)
    assert len(forms(p)["attempts"]) == 1


def test_customer_text_is_never_html(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, solution(p, "reading"))
    run(p)
    p.locator(PREVIEW + "#name").fill("<img src=x onerror=alert(1)><b>Ada</b>")
    p.locator(PREVIEW + "button").first.click()
    p.locator(PREVIEW + "#confirmation", has_text="<b>Ada</b>").wait_for()
    assert p.locator(PREVIEW + "img").count() == 0 and p.locator(PREVIEW + "b").count() == 0
    assert p.dialogs == [] and p.errors == []


def test_help_is_recorded_first_and_counts(jspage):
    p = jspage
    open_item(p, "reading")
    assert p.locator("#formsSolution").count() == 0
    p.click("#formsHelp >> text=Show hint 1 of 3")
    p.wait_for_selector(".forms-hints li")
    assert [e["kind"] for e in forms(p)["assistanceEvents"]] == ["hint"]
    write(p, solution(p, "reading"))
    run_tests(p)
    act(p, "skill")
    assert p.locator("[data-forms-skill='web.forms-read.apply']").get_attribute("data-forms-evidence") == "with-help"


def test_help_stays_closed_when_it_cannot_be_recorded(jspage):
    p = jspage
    open_item(p, "reading")
    p.evaluate("() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }")
    p.click("#formsHelp >> text=Show a solution")
    p.wait_for_selector("#formsHelpError")
    assert p.locator("#formsSolution").count() == 0


def test_history_restores_earlier_code(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, "const first = 1;")
    run_tests(p)
    write(p, "const second = 2;")
    run_tests(p)
    p.click("#formsHistoryPanel summary")
    p.locator("#formsHistory [data-action^='atlas-forms-restore-']").nth(1).click()
    wait_until(p, "document.querySelector('#formsCode').value === 'const first = 1;'")
    wait_until(p, "document.querySelector('#atlasSaveStatus').textContent.includes('Saved')")
    assert forms(p)["drafts"]["atlas.forms-reading"]["code"] == "const first = 1;"


def test_only_the_runner_origin_is_contacted(jspage, js_origins):
    p = jspage
    open_item(p, "reading")
    write(p, solution(p, "reading"))
    run_tests(p)
    allowed = tuple(js_origins.values())
    assert [u for u in p.requests if not u.startswith(allowed) and not u.startswith(("blob:", "data:"))] == []


def test_phone_layout_keeps_the_page_next_to_the_editor(js_browser, js_origins):
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "checkout")
        p.set_viewport_size({"width": 390, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= 390
        top = lambda s: p.locator(s).bounding_box()["y"]  # noqa: E731
        assert top("#formsCode") < top("#formsPreview") < top("#formsResultsPanel")
        small = p.evaluate("[...document.querySelectorAll('#formsWorkspace button')].filter((b) => b.offsetHeight && b.offsetHeight < 24).length")
        assert small == 0
    finally:
        context.close()


def test_backup_restores_the_work_on_an_empty_device(jspage, js_browser, js_origins, tmp_path):
    p = jspage
    open_item(p, "reading")
    write(p, solution(p, "reading"))
    run_tests(p)
    before = forms(p)
    act(p, "atlas-home")
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    with p.expect_download() as download:
        act(p, "atlas-export")
    path = tmp_path / "atlas.json"
    download.value.save_as(str(path))
    assert json.loads(path.read_text(encoding="utf-8"))["data"]["forms"] == before
    context = js_browser.new_context()
    other = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_atlas(other)
        wait_until(other, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
        other.set_input_files("#atlasImport", str(path))
        other.wait_for_selector("#atlasImportBox")
        assert forms(other) is None, "nothing changes before the confirmation"
        other.click('[data-action="atlas-import-confirm"]')
        for _ in range(100):
            if forms(other):
                break
            other.wait_for_timeout(50)
        assert forms(other) == before
        act(other, "skill")
        row = other.locator("[data-forms-skill='web.forms-read.apply']")
        assert row.get_attribute("data-forms-evidence") == "independent"
    finally:
        context.close()
