"""QA13.1-LIVE-003: storage fallback must never claim a saved or complete
Python progression, must not rewrite IndexedDB from an obsolete legacy copy,
and must keep real legacy work usable until IndexedDB returns."""
import datetime
import json

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401
from test_qa13_live_fix_01 import (
    LEGACY_KEY,
    learn_text,
    open_learn_python,
    seed_existing_profile,
    synthetic_python_doc,
    wait_learn_progress,
)

URL_PATH = "/?atlas=1&atlas-js=1"
LAST_EXPORT_KEY = "skilltrail.academy.device.lastExport"
MARKER_KEY = "skilltrail.python.migration"
IDB_OFF_KEY = "qa13.idb.off"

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


def old_legacy_doc():
    data = synthetic_python_doc()
    data["attempts"] = data["attempts"][:1]
    data["projects"] = {}
    return data


def true_legacy_doc():
    data = synthetic_python_doc()
    data["version"] = 1
    data.pop("projects", None)
    return data


def disable_idb(page):
    page.evaluate("""() => {
      window.__qa13OrigOpen ??= IDBFactory.prototype.open;
      IDBFactory.prototype.open = function () {
        throw new DOMException('Synthetic IndexedDB unavailable', 'UnknownError');
      };
    }""")


def restore_idb(page):
    page.evaluate("() => { if (window.__qa13OrigOpen) IDBFactory.prototype.open = window.__qa13OrigOpen; }")


def read_idb(page):
    return page.evaluate(IDB_READ_BOTH)


def seed_metadata(page, old_iso):
    meta = {
        "schema": "skilltrail.academy.device-export-dates",
        "version": 1,
        "downloads": {"globalV2": old_iso},
        "quality": {"globalV2": {"complete": True, "caveats": []}},
        "confirmed": {"globalV2": old_iso},
    }
    page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, json.dumps(meta)])


def meta(page):
    raw = page.evaluate("(k) => localStorage.getItem(k)", LAST_EXPORT_KEY)
    return json.loads(raw) if raw else None


def old_iso(days=8):
    return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def wait_today(page):
    page.wait_for_selector("#nav button")
    wait_until(page, "document.getElementById('today')?.dataset.todayLoaded === 'true'", timeout=15000)


def wait_saved(page, state="saved", timeout=15000):
    wait_until(page, f"document.getElementById('saveIndicator')?.dataset.saveState === '{state}'", timeout=timeout)


def save_download(page, selector, tmp_path, name):
    with page.expect_download() as info:
        page.locator(selector + ':visible').first.click()
    path = tmp_path / name
    info.value.save_as(path)
    return json.loads(path.read_text(encoding="utf-8"))


def open_backup(page):
    page.locator('#nav [data-nav="backup"]').click()
    page.wait_for_selector("#exportPanel")


def open_python_workspace(page):
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    page.wait_for_selector('[data-action="py-backup"]', timeout=15000)


def test_indexeddb_lost_after_summary_handover_is_degraded_and_recovers(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        seed_existing_profile(page)
        old = old_iso(8)
        seed_metadata(page, old)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        disable_idb(page)
        act(page, "lab")
        page.wait_for_selector("#learn")
        wait_saved(page, "storage-error")
        open_learn_python(page)
        wait_until(page, "document.getElementById('learn-labpanel')?.innerText.includes('IndexedDB')", timeout=10000)
        assert not page.inner_text("#learn-labpanel").startswith("Python Workspace\nNot started")
        open_python_workspace(page)
        assert "IndexedDB" in page.inner_text("#main"), "fallback notice mentions IndexedDB"
        assert "saved in the older, smaller storage" not in page.inner_text("#main")
        page.click("#saveIndicator")
        panel = page.inner_text("#saveIndicatorPanel")
        assert "Python workspace" in panel and ("IndexedDB" in panel or "not confirmed" in panel) and "Saved on this device" not in page.locator('[data-save-engine="python"]').inner_text()

        page.locator('#nav [data-nav="today"]').click()
        wait_today(page)
        assert page.get_attribute("#today", "data-today-state") == "attention"
        issue = page.locator("#todayIssues li[data-today-issue='python:error']")
        assert issue.count() == 1 and "not treated as empty" in issue.inner_text()

        open_learn_python(page)
        learn = learn_text(page)
        assert "Not started" not in learn, learn
        assert ("Progress unavailable" in learn or "Could not be read" in learn or "IndexedDB" in learn), learn

        page.locator('#nav [data-nav="passport"]').click()
        page.wait_for_selector("#passportSummary")
        assert page.locator("#passportPythonStorageNotice").count() == 1
        assert "Your first exercise puts your first skill here." not in page.inner_text("#main")

        open_backup(page)
        assert page.locator("#pythonBackupCaveat").count() == 1
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == [], "a global v2 presented as complete must not download"
        status = page.inner_text("#backupStatus")
        assert "No complete global backup was produced" in status
        assert "not confirmed" in status or "IndexedDB" in status

        env_v1 = save_download(page, '[data-action="global-export-v1"]', tmp_path, "fallback-v1.json")
        assert env_v1["format"] == "skilltrail.academy.global-backup" and env_v1["version"] == 1
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('not a confirmed complete backup')", timeout=15000)
        assert "Global backup complete" not in page.inner_text("#backupStatus")
        m = meta(page)
        assert m["confirmed"]["globalV2"] == old and m["downloads"]["globalV2"] == old
        assert "globalV1" not in m["confirmed"]
        assert m["quality"]["globalV1"]["complete"] is False and m["quality"]["globalV1"]["caveats"]

        py_native = save_download(page, '[data-action="global-export-python"]', tmp_path, "fallback-python.json")
        assert py_native["format"] == "skilltrail.python.backup" and py_native["version"] == 2
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('not a confirmed complete backup')", timeout=15000)
        m = meta(page)
        assert m["confirmed"]["globalV2"] == old
        assert "pythonNative" not in m["confirmed"]
        assert m["quality"]["pythonNative"]["complete"] is False and m["quality"]["pythonNative"]["caveats"]
        assert m["quality"]["globalV1"]["complete"] is False
        page.wait_for_selector("#lastBackupPanel")
        assert "Last complete global backup download initiated" in page.inner_text("#lastBackupSummary")
        assert "8 days ago" in page.inner_text("#backupAgeReminder")
        assert "Not a confirmed complete backup" in page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')

        restore_idb(page)
        before = read_idb(page)
        assert before["state"]["text"] == json.dumps(synthetic_python_doc()), "the original IndexedDB document is unchanged"
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) is None, "the archive fallback never writes while IndexedDB is lost"

        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        open_learn_python(page)
        wait_learn_progress(page)
        open_backup(page)
        env_v2 = save_download(page, '[data-action="global-export"]', tmp_path, "recovered-v2.json")
        assert env_v2["version"] == 2
        py = env_v2["sections"]["python"]["data"]
        assert len(py["attempts"]) == 4 and len(py["projects"]) == 3
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')", timeout=15000)
        after_meta = meta(page)
        assert after_meta["quality"]["globalV2"]["complete"] is True and after_meta["confirmed"]["globalV2"] != old
        assert page.errors == []
    finally:
        ctx.close()


def test_stale_legacy_copy_is_recovery_only_and_never_rewrites_indexeddb(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        seed_existing_profile(page)
        old = json.dumps(old_legacy_doc())
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LEGACY_KEY, old])
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        disable_idb(page)
        act(page, "lab")
        page.wait_for_selector("#learn")
        wait_saved(page, "storage-error")
        open_learn_python(page)
        open_python_workspace(page)
        wait_until(page, "document.getElementById('main')?.innerText.includes('IndexedDB')", timeout=10000)
        main = page.inner_text("#main")
        assert "IndexedDB" in main and ("recovery" in main.lower() or "older" in main.lower())

        # The obsolete copy is read-only recovery: typing cannot overwrite it.
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        page.fill("#pyCode", "# must not overwrite the old archived copy\n")
        page.wait_for_timeout(700)
        assert "not saved" in page.inner_text("#pySaved").lower() or "Not saved" in page.inner_text("#pySaved")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old
        act(page, "py-home")
        page.wait_for_selector('[data-action="py-backup"]')

        with page.expect_download() as info:
            act(page, "py-backup")
        path = tmp_path / "archive-python.json"
        info.value.save_as(path)
        native = json.loads(path.read_text(encoding="utf-8"))
        assert native["format"] == "skilltrail.python.backup"
        assert len(native["data"]["attempts"]) == 1, "the old copy is exported only as a recovery archive"
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport') || '{}').downloads?.pythonNative")
        m = meta(page)
        assert m["quality"]["pythonNative"]["complete"] is False and "pythonNative" not in m["confirmed"]
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old, "old legacy copy is kept byte for byte"

        open_backup(page)
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == [], "global v2 complete export is refused"
        assert "No complete global backup was produced" in page.inner_text("#backupStatus")
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old

        restore_idb(page)
        original = read_idb(page)
        original_text = original["state"]["text"]
        assert json.loads(original_text)["attempts"][1:] == synthetic_python_doc()["attempts"][1:]
        assert len(json.loads(original_text)["attempts"]) == 4 and len(json.loads(original_text)["projects"]) == 3
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 1
        open_learn_python(page)
        wait_learn_progress(page)
        after = read_idb(page)
        assert after["state"]["text"] == original_text, "returning IndexedDB is not rewritten or merged from the obsolete legacy copy"
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == old, "the obsolete legacy archive is still untouched"
        open_backup(page)
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == [] and "No complete global backup was produced" in page.inner_text("#backupStatus")
        assert page.errors == []
    finally:
        ctx.close()


def test_genuine_legacy_profile_stays_usable_then_migrates_cleanly_on_recovery(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    legacy = json.dumps(true_legacy_doc())
    seed = f"""(() => {{
      try {{
        if (!sessionStorage.getItem('qa13.seed.legacy')) {{
          sessionStorage.setItem('qa13.seed.legacy', '1');
          localStorage.setItem({json.dumps(IDB_OFF_KEY)}, '1');
          localStorage.setItem({json.dumps(LEGACY_KEY)}, {json.dumps(legacy)});
        }}
      }} catch {{}}
    }})();"""
    ctx.add_init_script(seed)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 1
        open_learn_python(page)
        learn = learn_text(page)
        assert "Not started" not in learn and "4 passed" in learn, learn
        open_python_workspace(page)
        wait_until(page, "document.getElementById('main')?.innerText.includes('IndexedDB')", timeout=10000)
        main = page.inner_text("#main")
        assert "IndexedDB" in main and ("older" in main.lower() or "local storage" in main.lower())
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        edit = "# qa13 true legacy edit\n"
        page.fill("#pyCode", edit)
        wait_until(page, "(() => { try { const d = JSON.parse(localStorage.getItem('skilltrail.python.v1')); return JSON.stringify(d).includes('qa13 true legacy edit'); } catch { return false; } })()", timeout=15000)
        wait_until(page, "(document.getElementById('pySaved')?.innerText || '').toLowerCase().includes('older storage')", timeout=10000)
        assert "Saved on this device" not in page.inner_text("#pySaved"), page.inner_text("#pySaved")
        act(page, "py-home")
        page.wait_for_selector('[data-action="py-backup"]')
        with page.expect_download() as info:
            act(page, "py-backup")
        native_path = tmp_path / "legacy-native.json"
        info.value.save_as(native_path)
        native = json.loads(native_path.read_text(encoding="utf-8"))
        assert any(edit.strip() in r.get("code", "") for e in native["data"]["exercises"].values() for r in e["revisions"])
        assert len(native["data"]["attempts"]) == 4

        open_backup(page)
        assert page.locator("#pythonBackupCaveat").count() == 1
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == []
        env_v1 = save_download(page, '[data-action="global-export-v1"]', tmp_path, "legacy-v1.json")
        assert len(env_v1["sections"]["python"]["data"]["attempts"]) == 4
        assert any(edit.strip() in r.get("code", "") for e in env_v1["sections"]["python"]["data"]["exercises"].values() for r in e["revisions"])
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('not a confirmed complete backup')", timeout=15000)
        m = meta(page)
        assert m["quality"]["globalV1"]["complete"] is False and "globalV1" not in m["confirmed"]

        page.evaluate("(k) => localStorage.removeItem(k)", IDB_OFF_KEY)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        stored = read_idb(page)
        doc = json.loads(stored["state"]["text"])
        assert len(doc["attempts"]) == 4
        assert any(edit.strip() in r.get("code", "") for e in doc["exercises"].values() for r in e["revisions"])
        assert stored["meta"]["verified"] is True
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY))
        assert marker["to"] == "indexeddb"
        assert edit.strip() in page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
        open_backup(page)
        env_v2 = save_download(page, '[data-action="global-export"]', tmp_path, "legacy-recovered-v2.json")
        assert len(env_v2["sections"]["python"]["data"]["attempts"]) == 4
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')", timeout=15000)
        assert meta(page)["quality"]["globalV2"]["complete"] is True
        assert page.errors == []
    finally:
        ctx.close()


def test_storage_unavailable_from_start_empty_is_degraded_and_work_survives_recovery(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    seed = f"""(() => {{
      try {{
        if (!sessionStorage.getItem('qa13.seed.blank')) {{
          sessionStorage.setItem('qa13.seed.blank', '1');
          localStorage.setItem({json.dumps(IDB_OFF_KEY)}, '1');
        }}
      }} catch {{}}
    }})();"""
    ctx.add_init_script(seed)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        assert page.get_attribute("#today", "data-today-state") == "attention"
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 1
        open_learn_python(page)
        learn = learn_text(page)
        assert "Not started" not in learn, learn
        assert "Progress unavailable" in learn or "Could not be read" in learn
        open_python_workspace(page)
        act(page, "py-open-py0.ctr")
        page.wait_for_selector("#pyCode")
        edit = "# qa13 unavailable-start edit\n"
        page.fill("#pyCode", edit)
        wait_until(page, "(() => { try { const d = JSON.parse(localStorage.getItem('skilltrail.python.v1')); return JSON.stringify(d).includes('qa13 unavailable-start edit'); } catch { return false; } })()", timeout=15000)
        wait_until(page, "(document.getElementById('pySaved')?.innerText || '').toLowerCase().includes('older storage')", timeout=10000)
        assert "Saved on this device" not in page.inner_text("#pySaved")
        act(page, "py-home")
        page.wait_for_selector('[data-action="py-backup"]')
        with page.expect_download() as info:
            act(page, "py-backup")
        path = tmp_path / "blank-fallback-native.json"
        info.value.save_as(path)
        native = json.loads(path.read_text(encoding="utf-8"))
        assert any(edit.strip() in r.get("code", "") for e in native["data"]["exercises"].values() for r in e["revisions"])
        open_backup(page)
        downloads = []
        page.on("download", lambda d: downloads.append(d))
        act(page, "global-export")
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
        assert downloads == [] and "No complete global backup was produced" in page.inner_text("#backupStatus")

        page.evaluate("(k) => localStorage.removeItem(k)", IDB_OFF_KEY)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "saved")
        stored = read_idb(page)
        doc = json.loads(stored["state"]["text"])
        assert any(edit.strip() in r.get("code", "") for e in doc["exercises"].values() for r in e["revisions"])
        open_learn_python(page)
        assert "Not started" not in learn_text(page)
        assert page.errors == []
    finally:
        ctx.close()


def test_real_blank_profile_with_indexeddb_keeps_complete_export(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "saved")
        open_learn_python(page)
        assert "Not started" in learn_text(page), "a real blank profile read from IndexedDB may say Not started"
        open_backup(page)
        assert page.locator("#pythonBackupCaveat").count() == 0
        env = save_download(page, '[data-action="global-export"]', tmp_path, "blank-v2.json")
        assert env["format"] == "skilltrail.academy.global-backup" and env["version"] == 2
        assert env["sections"]["python"]["data"]["attempts"] == []
        wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global backup complete')", timeout=15000)
        m = meta(page)
        assert m["quality"]["globalV2"]["complete"] is True and m["confirmed"]["globalV2"]
        assert page.errors == []
    finally:
        ctx.close()
