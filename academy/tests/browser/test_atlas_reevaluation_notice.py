"""QA13 LOT 1: the reevaluation notice in a real browser.

Uses a real v1 ATLAS backup created by the QA9 code (d247bf75). The notice
shows its internal reason only in data-attributes, never in the visible text.
A newer complete pass at the current version makes the notice disappear while
the stored facts and the old verdict stay unchanged.
"""
import json
import re
import pathlib

from conftest import act
from test_atlas_forms import forms, solution, write, run_tests
from test_atlas_js import _make_page, js_browser, js_origins, open_atlas, wait_until  # noqa: F401

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
FIXTURES = ACADEMY / "tests" / "fixtures" / "atlas-forms"
LEGACY_REASON = "forms-assistance-provenance-unverified"
FUTURE = "2027-02-01T10:00:00.000Z"
FUTURE_CLOCK = """(() => {
  const Real = Date, fixed = Date.parse('%s');
  globalThis.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(fixed); }
    static now() { return fixed; }
  };
})()""" % FUTURE


def import_backup(p, path):
    open_atlas(p)
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    p.set_input_files("#atlasImport", str(path))
    p.wait_for_selector("#atlasImportBox")
    p.click('[data-action="atlas-import-confirm"]')
    for _ in range(150):
        data = forms(p)
        if data and data.get("version") == 2 and data.get("attempts"):
            return
        p.wait_for_timeout(50)
    raise AssertionError("imported backup was not stored")


def open_reading(p):
    if p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").count() == 0:
        act(p, "atlas-home")
    p.locator("[data-action='atlas-forms-open-atlas.forms-reading']").click()
    p.wait_for_selector("[data-forms-item='atlas.forms-reading']")


def no_internal_code(text):
    assert not re.search(r"forms-[a-z0-9-]+", text), text


def test_reevaluation_notice_disappears_after_a_complete_new_pass(js_browser, js_origins):
    context = js_browser.new_context()
    context.add_init_script(FUTURE_CLOCK)
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        import_backup(p, FIXTURES / "qa9-v1-native-backup.json")
        open_reading(p)
        notice = p.locator("#formsReevaluationNotice")
        notice.wait_for()
        assert notice.get_attribute("data-forms-reevaluation") == LEGACY_REASON
        notice_text = notice.inner_text()
        no_internal_code(notice_text)
        assert "again" in notice_text.lower() and "saved" in notice_text.lower()

        p.click("#formsHistoryPanel summary")
        history = p.locator("#formsHistory")
        history.locator(f"li[data-forms-reevaluation='{LEGACY_REASON}']").wait_for()
        history_text = history.inner_text()
        no_internal_code(history_text)
        assert "again" in history_text.lower()

        total = p.evaluate("async () => (await import('/atlas/forms-curriculum.mjs')).getFormsItem('atlas.forms-reading').starter")
        p.locator('[data-action="atlas-forms-start"]').click()
        wait_until(p, f"document.querySelector('#formsCode').value === {json.dumps(total)}")
        wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")

        before = forms(p)
        old = before["attempts"][0]
        stale_verdict = p.evaluate(
            """async (attempt) => {
              const S = await import('/atlas/forms-storage.mjs');
              const data = (await new Promise((ok, ko) => {
                const db = indexedDB.open('skilltrail-atlas');
                db.onsuccess = () => {
                  const q = db.result.transaction('kv').objectStore('kv').get('state');
                  q.onsuccess = () => { db.result.close(); ok(JSON.parse(q.result.text).forms); };
                  q.onerror = () => ko(q.error);
                };
              }));
              return S.formsVerdict(data, attempt);
            }""",
            old,
        )
        assert stale_verdict["passed"] is True and stale_verdict["needsReevaluation"] is True

        write(p, solution(p, "reading"))
        run_tests(p)
        wait_until(p, "!document.getElementById('formsReevaluationNotice')")
        after = forms(p)
        assert len(after["attempts"]) == 2
        assert after["attempts"][0] == old, "the imported attempt and its facts are unchanged"
        fresh = after["attempts"][1]
        assert fresh["version"] == 1 and fresh["assistance"]["level"] == "independent"
        assert fresh["assistance"]["source"] == "captured"

        verdicts = p.evaluate(
            """async (attempts) => {
              const S = await import('/atlas/forms-storage.mjs');
              const data = await new Promise((ok) => {
                const db = indexedDB.open('skilltrail-atlas');
                db.onsuccess = () => {
                  const q = db.result.transaction('kv').objectStore('kv').get('state');
                  q.onsuccess = () => { db.result.close(); ok(JSON.parse(q.result.text).forms); };
                };
              });
              return attempts.map((a) => S.formsVerdict(data, a));
            }""",
            after["attempts"],
        )
        assert verdicts[0]["needsReevaluation"] is True and verdicts[0]["outcome"] == "with-help"
        assert verdicts[1]["passed"] is True and verdicts[1]["needsReevaluation"] is False
        assert verdicts[1]["outcome"] == "independent"

        p.click("#formsHistoryPanel summary")
        old_row = p.locator(f"#formsHistory li[data-forms-reevaluation='{LEGACY_REASON}']")
        assert old_row.count() == 1
        no_internal_code(p.locator("#formsHistory").inner_text())
        assert p.errors == []
    finally:
        context.close()


def test_only_a_flagged_failure_shows_no_notice(js_browser, js_origins):
    context = js_browser.new_context()
    context.add_init_script(FUTURE_CLOCK)
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        import_backup(p, FIXTURES / "qa9-v1-failed-backup.json")
        open_reading(p)
        p.locator("#formsHistoryPanel summary").click()
        history = p.locator("#formsHistory")
        history.locator(f"li[data-forms-reevaluation='{LEGACY_REASON}']").wait_for()
        no_internal_code(history.inner_text())
        assert p.locator("#formsReevaluationNotice").count() == 0
        assert p.errors == []
    finally:
        context.close()
