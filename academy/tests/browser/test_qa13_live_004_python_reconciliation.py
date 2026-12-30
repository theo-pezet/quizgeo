"""QA13-LIVE-004: work saved in localStorage while IndexedDB is unavailable
must be reconciled when IndexedDB returns, using the real editors and autosave,
without an old local copy replacing newer saved work."""
import json

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401
from test_qa13_live_fix_01 import synthetic_python_doc

URL_PATH = "/?atlas=1&atlas-js=1"
LEGACY_KEY = "skilltrail.python.v1"
MARKER_KEY = "skilltrail.python.migration"
FALLBACK_KEY = "skilltrail.python.fallback"
IDB_OFF_KEY = "qa13.idb.off"
LAST_EXPORT_KEY = "skilltrail.academy.device.lastExport"

CONDITIONAL_IDB_OFF = """(() => {
  try {
    if (localStorage.getItem('qa13.idb.off') === '1') {
      IDBFactory.prototype.open = function () {
        throw new DOMException('Synthetic IndexedDB unavailable', 'UnknownError');
      };
    }
  } catch {}
})();"""

IDB_READ_BOTH = """async () => {
  const db = await new Promise((ok, ko) => {
    const r = indexedDB.open('skilltrail-python');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  try {
    const get = (key) => new Promise((ok, ko) => {
      const q = db.transaction('kv', 'readonly').objectStore('kv').get(key);
      q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error);
    });
    return { state: await get('state'), meta: await get('meta') };
  } finally { db.close(); }
}"""


def wait_today(page):
    page.wait_for_selector("#nav button")
    wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)


def wait_saved(page, state="saved", timeout=15000):
    wait_until(page, f"document.getElementById('saveIndicator')?.dataset.saveState === '{state}'", timeout=timeout)


def open_python_workspace(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-backup"]', timeout=15000)


def open_exercise(page, exercise_id):
    if page.locator('#pyWorkspace [data-action="py-home"]:visible').count() or page.locator('[data-action="py-home"]:visible').count():
        act(page, "py-home")
        page.wait_for_selector('[data-action="py-backup"]')
    act(page, f"py-open-{exercise_id}")
    page.wait_for_selector("#pyCode")


def read_idb(page):
    return page.evaluate(IDB_READ_BOTH)


def idb_state_doc(page):
    result = read_idb(page)
    return json.loads(result["state"]["text"]) if result and result.get("state") else None


def code_of(doc, exercise_id):
    entry = (doc or {}).get("exercises", {}).get(exercise_id)
    if not entry:
        return None
    head = next((r for r in entry["revisions"] if r["id"] == entry["head"]), None)
    return head["code"] if head else None


def old_legacy_doc():
    data = synthetic_python_doc()
    data["attempts"] = data["attempts"][:1]
    data["projects"] = {}
    return data


def test_fallback_work_during_outage_is_reconciled_after_recovery_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        # SESSION 1: native IndexedDB profile; save alpha in the real editor.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "saved")
        open_python_workspace(page)
        open_exercise(page, "py0.ctr")
        page.fill("#pyCode", "print('alpha-previous-edit')")
        wait_until(page, "(() => { try { const s = document.getElementById('saveIndicator')?.dataset.saveState; return s === 'saved' && document.getElementById('pySaved')?.innerText.includes('Saved on this device'); } catch { return false; } })()", timeout=10000)
        wait_until(page, "(() => true)()", timeout=1000)
        page.wait_for_timeout(300)
        state1 = read_idb(page)
        assert code_of(json.loads(state1["state"]["text"]), "py0.ctr") == "print('alpha-previous-edit')"
        assert (state1.get("meta") or {}).get("migratedFrom") is None, "no historical migration on the native profile"
        assert page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY) is None
        assert page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY) is None
        page.evaluate("(k) => localStorage.setItem(k, '1')", IDB_OFF_KEY)
        page.close()

        # SESSION 2: new page with IndexedDB unavailable from the start.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        open_python_workspace(page)
        wait_saved(page, "storage-error")
        assert "IndexedDB" in page.inner_text("#main")
        open_exercise(page, "py0.pacing")
        page.fill("#pyCode", "print('beta-new-edit')")
        wait_until(page, "(() => { try { return JSON.stringify(JSON.parse(localStorage.getItem('skilltrail.python.v1'))).includes('beta-new-edit'); } catch { return false; } })()", timeout=10000)
        wait_until(page, "(document.getElementById('pySaved')?.innerText || '').toLowerCase().includes('older storage')", timeout=10000)
        assert "Saved on this device" not in page.inner_text("#pySaved")
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))["state"] == "pending"
        assert page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY) is None
        # Global v2 complete export is refused; the rescue export contains the outage work.
        page.locator('#nav [data-nav="backup"]').click()
        page.wait_for_selector("#exportPanel")
        assert page.locator("#pythonBackupCaveat").count() == 1
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == []
        assert "No complete global backup was produced" in page.inner_text("#backupStatus")
        with page.expect_download() as info:
            act(page, "global-export-python")
        rescue_path = tmp_path / "fallback-rescue.json"
        info.value.save_as(rescue_path)
        rescue = json.loads(rescue_path.read_text(encoding="utf-8"))
        assert code_of(rescue["data"], "py0.pacing") == "print('beta-new-edit')"
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('not a confirmed complete backup')", timeout=15000)
        assert "Global backup complete" not in page.inner_text("#backupStatus")
        page.evaluate("(k) => localStorage.removeItem(k)", IDB_OFF_KEY)
        page.close()

        # SESSION 3: new page, IndexedDB restored. The summary reconciles before the runtime opens.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "saved")
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 0
        summary_view = page.evaluate("""async () => {
          const m = await import('/python/summary.mjs');
          const s = m.createPythonSummary({ storage: () => localStorage, writable: () => true });
          const t = await s.todaySummary();
          const code = (d, id) => { const e = d?.exercises?.[id]; return e ? e.revisions.find((r) => r.id === e.head)?.code : undefined; };
          return { ctr: code(t.data, 'py0.ctr'), pacing: code(t.data, 'py0.pacing'), error: t.error, state: s.saveStatus().state, completeness: t.completeness, completeBackupPossible: t.completeBackupPossible };
        }""")
        assert summary_view["ctr"] == "print('alpha-previous-edit')", summary_view
        assert summary_view["pacing"] == "print('beta-new-edit')", summary_view
        assert summary_view["error"] is None and summary_view["state"] == "saved" and summary_view["completeness"] == "complete"
        assert summary_view["completeBackupPossible"] is True
        state3 = read_idb(page)
        doc3 = json.loads(state3["state"]["text"])
        assert code_of(doc3, "py0.ctr") == "print('alpha-previous-edit')"
        assert code_of(doc3, "py0.pacing") == "print('beta-new-edit')"
        assert (state3.get("meta") or {}).get("migratedFrom") is None
        assert page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY) is None
        assert "beta-new-edit" in page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker["state"] == "reconciled" and len(marker["textHash"]) == 64
        idb_text_after_recovery = state3["state"]["text"]

        # Runtime sees both revisions through the real editors.
        open_python_workspace(page)
        open_exercise(page, "py0.ctr")
        assert page.input_value("#pyCode") == "print('alpha-previous-edit')"
        open_exercise(page, "py0.pacing")
        assert page.input_value("#pyCode") == "print('beta-new-edit')"
        act(page, "py-home")
        page.wait_for_selector('[data-action="py-backup"]')
        with page.expect_download() as info:
            act(page, "py-backup")
        native_path = tmp_path / "native-after-recovery.json"
        info.value.save_as(native_path)
        native = json.loads(native_path.read_text(encoding="utf-8"))
        assert code_of(native["data"], "py0.ctr") == "print('alpha-previous-edit')"
        assert code_of(native["data"], "py0.pacing") == "print('beta-new-edit')"

        page.locator('#nav [data-nav="backup"]').click()
        page.wait_for_selector("#exportPanel")
        assert page.locator("#pythonBackupCaveat").count() == 0
        with page.expect_download() as info:
            act(page, "global-export-v1")
        v1_path = tmp_path / "v1-after-recovery.json"
        info.value.save_as(v1_path)
        env_v1 = json.loads(v1_path.read_text(encoding="utf-8"))
        assert env_v1["version"] == 1
        assert code_of(env_v1["sections"]["python"]["data"], "py0.ctr") == "print('alpha-previous-edit')"
        assert code_of(env_v1["sections"]["python"]["data"], "py0.pacing") == "print('beta-new-edit')"
        with page.expect_download() as info:
            act(page, "global-export")
        v2_path = tmp_path / "v2-after-recovery.json"
        info.value.save_as(v2_path)
        env_v2 = json.loads(v2_path.read_text(encoding="utf-8"))
        assert env_v2["version"] == 2
        assert code_of(env_v2["sections"]["python"]["data"], "py0.ctr") == "print('alpha-previous-edit')"
        assert code_of(env_v2["sections"]["python"]["data"], "py0.pacing") == "print('beta-new-edit')"
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')", timeout=15000)
        meta = json.loads(page.evaluate("(k) => localStorage.getItem(k)", LAST_EXPORT_KEY))
        assert meta["quality"]["globalV2"]["complete"] is True and meta["confirmed"]["globalV2"]
        after_exports_text = read_idb(page)["state"]["text"]
        assert after_exports_text == idb_text_after_recovery
        page.close()

        # SESSION 4: another reload is stable: no duplicate, same exports, same sources.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "saved")
        again = page.evaluate("""async () => {
          const m = await import('/python/summary.mjs');
          const s = m.createPythonSummary({ storage: () => localStorage, writable: () => true });
          const t = await s.todaySummary();
          const code = (d, id) => { const e = d?.exercises?.[id]; return e ? e.revisions.find((r) => r.id === e.head)?.code : undefined; };
          return { ctr: code(t.data, 'py0.ctr'), pacing: code(t.data, 'py0.pacing'), error: t.error, state: s.saveStatus().state, attempts: t.data.attempts.length };
        }""")
        assert again["ctr"] == "print('alpha-previous-edit')" and again["pacing"] == "print('beta-new-edit')"
        assert again["error"] is None and again["state"] == "saved" and again["attempts"] == 0
        assert read_idb(page)["state"]["text"] == idb_text_after_recovery
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))["state"] == "reconciled"
        assert page.errors == []
    finally:
        ctx.close()


def test_unmarked_old_local_copy_is_not_merged_and_blocks_complete_export(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        page.evaluate("""async ([text]) => {
          await new Promise((ok, ko) => {
            const r = indexedDB.open('skilltrail-python', 1);
            r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
            r.onsuccess = () => { const db = r.result, tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ text, rev: 1 }, 'state');
              tx.objectStore('kv').put({ verified: true, verifiedAt: '2027-02-01T09:00:00.000Z' }, 'meta');
              tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => { db.close(); ko(tx.error); }; };
            r.onerror = () => ko(r.error);
          });
        }""", [json.dumps(synthetic_python_doc())])
        old = json.dumps(old_legacy_doc())
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LEGACY_KEY, old])
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 1
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old
        stored = read_idb(page)
        assert stored["state"]["text"] == json.dumps(synthetic_python_doc())
        page.locator('#nav [data-nav="backup"]').click()
        page.wait_for_selector("#exportPanel")
        assert page.locator("#pythonBackupCaveat").count() == 1
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == [] and "No complete global backup was produced" in page.inner_text("#backupStatus")
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        assert read_idb(page)["state"]["text"] == json.dumps(synthetic_python_doc())
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old
        assert page.errors == []
    finally:
        ctx.close()
