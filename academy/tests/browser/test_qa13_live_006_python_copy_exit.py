"""QA13-LIVE-006: Backup choices for an older/uncertain Python copy and the
complete offline journey without IndexedDB, on Chromium, Firefox and WebKit."""
import copy
import json

from conftest import act
from test_atlas_js import _make_page, click_until, js_browser, js_origins, wait_until  # noqa: F401
from test_qa13_live_004_python_reconciliation import (
    CONDITIONAL_IDB_OFF,
    FALLBACK_KEY,
    IDB_OFF_KEY,
    LEGACY_KEY,
    MARKER_KEY,
    URL_PATH,
    code_of,
    open_exercise,
    read_idb,
    wait_saved,
    wait_today,
)
from test_qa13_live_005_python_provenance import HASH_TEXT, open_python_workspace
from test_qa13_live_fix_01 import synthetic_python_doc

PRIMARY_KEY = "skilltrail.python.primary"
IDB_ALWAYS_OFF = """(() => {
  try {
    IDBFactory.prototype.open = function () {
      throw new DOMException('Synthetic IndexedDB unavailable', 'UnknownError');
    };
  } catch {}
})();"""


def extra_local_doc(base):
    data = copy.deepcopy(base)
    data["exercises"]["py0.copy-extra"] = {
        "head": "rev-copy-extra",
        "revisions": [{
            "id": "rev-copy-extra", "at": "2027-04-01T10:00:00.000Z",
            "kind": "run", "code": "print('extra-copy-exercise')",
        }],
    }
    att = copy.deepcopy(data["attempts"][0])
    att.update({
        "id": "browser-extra-attempt", "exerciseId": "py0.copy-extra", "version": 1,
        "at": "2027-04-01T10:02:00.000Z", "seed": 2, "passed": 2, "total": 2, "ok": True,
        "passedTests": ["test_ctr_value", "test_printed"], "failed": [],
        "evaluationRef": "py0.copy-extra@1",
    })
    att.pop("context", None)
    data["attempts"].append(att)
    base_project = copy.deepcopy(next(iter(data["projects"].values())))
    base_project["id"] = "browser-extra-project"
    base_project["deleted"] = []
    for path, file in base_project["files"].items():
        for idx, revision in enumerate(file["revisions"]):
            revision["id"] = f"browser-extra-project-{path.replace('/', '-')}-{idx}"
        file["head"] = file["revisions"][-1]["id"]
    data["projects"]["browser-extra-project"] = base_project
    return data


def seed_python_profile(page, saved_doc, local_text):
    page.evaluate("""async ([savedText, localText]) => {
      await new Promise((ok, ko) => {
        const r = indexedDB.open('skilltrail-python', 1);
        r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
        r.onsuccess = () => {
          const db = r.result, tx = db.transaction('kv', 'readwrite');
          tx.objectStore('kv').put({ text: savedText, rev: 1 }, 'state');
          tx.objectStore('kv').put({ verified: true, verifiedAt: '2027-02-01T09:00:00.000Z' }, 'meta');
          tx.oncomplete = () => { db.close(); ok(); };
          tx.onerror = () => { db.close(); ko(tx.error); };
        };
        r.onerror = () => ko(r.error);
      });
      localStorage.setItem('skilltrail.python.v1', localText);
      localStorage.removeItem('skilltrail.python.fallback');
      localStorage.removeItem('skilltrail.python.migration');
      localStorage.removeItem('skilltrail.python.primary');
    }""", [json.dumps(saved_doc), local_text])


def open_backup(page):
    click_until(page, '#nav [data-nav="backup"]', "#exportPanel", timeout=15000)


def wait_panel_state(page, state):
    wait_until(page, f"document.getElementById('pythonCopyPanel')?.dataset.copyState === {json.dumps(state)}", timeout=15000)


def download_copy(page, tmp_path, name):
    with page.expect_download() as info:
        act(page, "python-copy-download")
    path = tmp_path / name
    info.value.save_as(path)
    return path.read_text(encoding="utf-8")


def complete_export(page, tmp_path, name):
    with page.expect_download() as info:
        act(page, "global-export")
    path = tmp_path / name
    info.value.save_as(path)
    wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')", timeout=20000)
    return json.loads(path.read_text(encoding="utf-8"))


def test_add_this_work_reload_and_complete_export_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        saved = synthetic_python_doc()
        local = extra_local_doc(saved)
        saved_text = json.dumps(saved)
        local_text = json.dumps(local)
        seed_python_profile(page, saved, local_text)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_backup(page)
        wait_panel_state(page, "unresolved")
        panel = page.inner_text("#pythonCopyPanel")
        assert "1 exercise" in panel and "1 attempt" in panel and "1 project" in panel, panel
        assert page.locator('#pythonCopyPanel [data-action="python-copy-add"]').count() == 1
        assert page.locator('#pythonCopyPanel [data-action="python-copy-aside"]').count() == 1
        assert page.locator('#pythonCopyPanel [data-action="python-copy-download"]').count() == 1
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == local_text
        act(page, "python-copy-add")
        wait_until(page, "!document.getElementById('pythonCopyPanel')", timeout=15000)
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Complete backups are available again')", timeout=15000)
        wait_saved(page, "saved")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == local_text, "local copy is kept"
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker["state"] == "reconciled"
        assert marker["textHash"] == page.evaluate(HASH_TEXT, local_text)
        assert read_idb(page)["state"]["text"] != saved_text, "IndexedDB received the merged work"
        doc = json.loads(read_idb(page)["state"]["text"])
        assert code_of(doc, "py0.ctr") == code_of(saved, "py0.ctr"), "saved head is not overwritten"
        assert code_of(doc, "py0.copy-extra") == "print('extra-copy-exercise')"
        assert any(a["id"] == "browser-extra-attempt" for a in doc["attempts"])
        assert "browser-extra-project" in doc["projects"]

        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        open_backup(page)
        assert page.locator("#pythonCopyPanel").count() == 0
        assert page.locator("#pythonBackupCaveat").count() == 0
        env = complete_export(page, tmp_path, "add-complete.json")
        assert env["version"] == 2
        py = env["sections"]["python"]["data"]
        assert code_of(py, "py0.copy-extra") == "print('extra-copy-exercise')"
        assert any(a["id"] == "browser-extra-attempt" for a in py["attempts"])
        assert "browser-extra-project" in py["projects"]
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == local_text
        assert page.errors == []
    finally:
        ctx.close()


def test_keep_it_aside_download_reload_complete_export_and_copy_change_returns_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        saved = synthetic_python_doc()
        local_text = json.dumps(extra_local_doc(saved))
        seed_python_profile(page, saved, local_text)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_backup(page)
        wait_panel_state(page, "unresolved")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == local_text
        act(page, "python-copy-aside")
        wait_panel_state(page, "aside")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('kept aside')", timeout=15000)
        wait_saved(page, "saved")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == local_text, "copie conservée telle quelle"
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker["state"] == "aside"
        assert marker["textHash"] == page.evaluate(HASH_TEXT, local_text)
        downloaded = download_copy(page, tmp_path, "kept-aside.txt")
        assert downloaded == local_text
        env = complete_export(page, tmp_path, "aside-complete.json")
        py = env["sections"]["python"]["data"]
        assert code_of(py, "py0.copy-extra") is None, "kept-aside work is not merged"
        assert "browser-extra-project" not in py["projects"]

        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        open_backup(page)
        wait_panel_state(page, "aside")
        assert download_copy(page, tmp_path, "kept-aside-reload.txt") == local_text
        env2 = complete_export(page, tmp_path, "aside-reload-complete.json")
        assert code_of(env2["sections"]["python"]["data"], "py0.copy-extra") is None

        changed_text = local_text.replace("extra-copy-exercise", "changed-after-aside")
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LEGACY_KEY, changed_text])
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_backup(page)
        wait_panel_state(page, "unresolved")
        assert page.locator('#pythonCopyPanel [data-action="python-copy-add"]').count() == 1
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == changed_text
        assert page.errors == []
    finally:
        ctx.close()


def test_unreadable_copy_keep_aside_and_readonly_tab_has_no_active_buttons_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        saved = synthetic_python_doc()
        broken = "{unreadable python copy"
        seed_python_profile(page, saved, broken)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_backup(page)
        wait_panel_state(page, "unresolved-unreadable")
        assert page.locator('#pythonCopyPanel [data-action="python-copy-add"]').count() == 0
        assert page.locator('#pythonCopyPanel [data-action="python-copy-aside"]').count() == 1
        assert page.locator('#pythonCopyPanel [data-action="python-copy-download"]').count() == 1
        assert download_copy(page, tmp_path, "unreadable-copy.txt") == broken

        # Read-only second tab: explanation, no active button.
        other = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(other)
        wait_saved(other, "readonly")
        open_backup(other)
        wait_panel_state(other, "unresolved-readonly")
        assert other.locator("#pythonCopyPanel button").count() == 0
        assert "read-only" in other.inner_text("#pythonCopyPanel").lower()
        assert other.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == broken
        other.close()

        act(page, "python-copy-aside")
        wait_panel_state(page, "aside")
        wait_saved(page, "saved")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == broken
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        open_backup(page)
        wait_panel_state(page, "aside")
        env = complete_export(page, tmp_path, "unreadable-aside-complete.json")
        assert len(env["sections"]["python"]["data"]["attempts"]) == 4, "saved Python work remains complete"
        page.close()
    finally:
        ctx.close()


def test_no_indexeddb_start_to_finish_including_continue_with_this_copy_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(IDB_ALWAYS_OFF)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        open_python_workspace(page)
        open_exercise(page, "py0.ctr")
        page.fill("#pyCode", "print('offline-first')")
        wait_until(page, "(() => { try { return JSON.stringify(JSON.parse(localStorage.getItem('skilltrail.python.v1'))).includes('offline-first'); } catch { return false; } })()", timeout=15000)
        local_first = page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker["version"] == 2 and marker["state"] == "pending"
        assert marker["textHash"] == page.evaluate(HASH_TEXT, local_first)
        assert marker["previousHash"] is None

        # Reload during the outage: the saved copy is still editable.
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_python_workspace(page)
        open_exercise(page, "py0.ctr")
        assert page.input_value("#pyCode") == "print('offline-first')"
        page.fill("#pyCode", "print('offline-second')")
        wait_until(page, "(() => { try { return JSON.stringify(JSON.parse(localStorage.getItem('skilltrail.python.v1'))).includes('offline-second'); } catch { return false; } })()", timeout=15000)
        local_second = page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
        marker2 = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker2["textHash"] == page.evaluate(HASH_TEXT, local_second)
        assert marker2["previousHash"] == page.evaluate(HASH_TEXT, local_first)

        # A later change without marker update is blocked, then recovered by
        # Download + Continue with this copy, and editing works again.
        tampered = page.evaluate("""() => {
          const doc = JSON.parse(localStorage.getItem('skilltrail.python.v1'));
          const entry = doc.exercises['py0.ctr'];
          const rev = entry.revisions.find((r) => r.id === entry.head);
          rev.code = "print('offline-tampered')";
          const text = JSON.stringify(doc);
          localStorage.setItem('skilltrail.python.v1', text);
          return text;
        }""")
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        open_backup(page)
        wait_panel_state(page, "offline-continue")
        assert page.locator('#pythonCopyPanel [data-action="python-copy-add"]').count() == 0
        assert page.locator('#pythonCopyPanel [data-action="python-copy-aside"]').count() == 0
        assert page.locator('#pythonCopyPanel [data-action="python-copy-continue"]').count() == 1
        assert download_copy(page, tmp_path, "offline-tampered.txt") == tampered
        with page.expect_navigation():
            act(page, "python-copy-continue")
        wait_today(page)
        wait_saved(page, "storage-error")
        marker3 = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker3["state"] == "pending"
        assert marker3["textHash"] == page.evaluate(HASH_TEXT, tampered)
        open_python_workspace(page)
        open_exercise(page, "py0.ctr")
        assert page.input_value("#pyCode") == "print('offline-tampered')"
        page.fill("#pyCode", "print('offline-after-continue')")
        wait_until(page, "(() => { try { return JSON.stringify(JSON.parse(localStorage.getItem('skilltrail.python.v1'))).includes('offline-after-continue'); } catch { return false; } })()", timeout=15000)
        local_final = page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
        marker4 = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker4["state"] == "pending"
        assert marker4["textHash"] == page.evaluate(HASH_TEXT, local_final)
        assert marker4["previousHash"] == page.evaluate(HASH_TEXT, tampered)
        # WebKit can report an aborted navigation request as "Load failed";
        # the UI and storage assertions above prove the page loaded and saved.
        assert [e for e in page.errors if e != "Load failed"] == [], page.errors
    finally:
        ctx.close()


def test_a_copy_that_disappeared_does_not_block_the_complete_backup(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        saved = synthetic_python_doc()
        seed_python_profile(page, saved, json.dumps(extra_local_doc(saved)))
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        page.evaluate("(k) => localStorage.removeItem(k)", LEGACY_KEY)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        open_backup(page)
        wait_panel_state(page, "unresolved-missing")
        button = page.locator('#pythonCopyPanel [data-action="python-copy-aside"]')
        assert button.inner_text() == "Continue without it"
        button.click()
        wait_until(page, "!document.getElementById('pythonCopyPanel')", timeout=15000)
        document = complete_export(page, tmp_path, "without-copy.json")
        assert "browser-extra-attempt" not in json.dumps(document)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        assert page.errors == []
    finally:
        ctx.close()
