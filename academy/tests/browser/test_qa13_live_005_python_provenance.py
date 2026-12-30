"""QA13-LIVE-005: independent local modifications of a pending or reconciled
fallback copy are detected by content fingerprint, never merged automatically,
and cannot bypass the unresolved state through a new outage or write."""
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
    idb_state_doc,
    open_exercise,
    read_idb,
    wait_saved,
    wait_today,
)

HASH_TEXT = """async (text) => {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}"""

TAMPER_LOCAL = """() => {
  const raw = localStorage.getItem('skilltrail.python.v1');
  const doc = JSON.parse(raw);
  doc.exercises['py0.roas-action'] = {
    head: 'rev-injected', revisions: [{ id: 'rev-injected', at: '2027-04-01T10:00:00.000Z', kind: 'run', code: "print('injected-provenance')" }],
  };
  doc.attempts.push({
    id: 'att-injected', exerciseId: 'py0.roas-action', version: 1, at: '2027-04-01T10:01:00.000Z', seed: 1, mode: 'tests',
    passed: 1, total: 1, ok: true, passedTests: ['test_roas_value'], failed: [], evaluationRef: 'py0.roas-action@1',
  });
  const text = JSON.stringify(doc);
  localStorage.setItem('skilltrail.python.v1', text);
  return text;
}"""


def write_alpha_session(ctx, origins):
    page = _make_page(ctx, origins["academy"] + URL_PATH)
    wait_today(page)
    wait_saved(page, "saved")
    open_python_workspace(page)
    open_exercise(page, "py0.ctr")
    page.fill("#pyCode", "print('alpha-provenance')")
    wait_until(page, "(() => { try { const s = document.getElementById('saveIndicator')?.dataset.saveState; return s === 'saved' && document.getElementById('pySaved')?.innerText.includes('Saved on this device'); } catch { return false; } })()", timeout=10000)
    page.wait_for_timeout(250)
    state = read_idb(page)
    assert code_of(json.loads(state["state"]["text"]), "py0.ctr") == "print('alpha-provenance')"
    assert (state.get("meta") or {}).get("migratedFrom") is None
    assert page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY) is None
    assert page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY) is None
    page.evaluate("(k) => localStorage.setItem(k, '1')", IDB_OFF_KEY)
    page.close()


def write_beta_outage_session(ctx, origins):
    page = _make_page(ctx, origins["academy"] + URL_PATH)
    wait_today(page)
    wait_saved(page, "storage-error")
    open_python_workspace(page)
    wait_saved(page, "storage-error")
    open_exercise(page, "py0.pacing")
    page.fill("#pyCode", "print('beta-provenance')")
    wait_until(page, "(() => { try { return JSON.stringify(JSON.parse(localStorage.getItem('skilltrail.python.v1'))).includes('beta-provenance'); } catch { return false; } })()", timeout=10000)
    wait_until(page, "(document.getElementById('pySaved')?.innerText || '').toLowerCase().includes('older storage')", timeout=10000)
    local_text = page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY)
    marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
    assert marker["state"] == "pending"
    return page, local_text, marker


def remove_idb_off_and_close(page):
    page.evaluate("(k) => localStorage.removeItem(k)", IDB_OFF_KEY)
    page.close()


def open_python_workspace(page):
    # Retry if an asynchronous rerender detaches the workspace button.
    last = None
    for _ in range(3):
        try:
            act(page, "lab")
            page.wait_for_selector("#learn", timeout=10000)
            page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click(timeout=5000)
            page.wait_for_selector('[data-action="py-backup"]', timeout=15000)
            return
        except Exception as exc:
            last = exc
            page.wait_for_timeout(250)
    raise last


def assert_no_complete_export(page, tmp_path):
    click_until(page, '#nav [data-nav="backup"]', "#exportPanel", timeout=15000)
    assert page.locator("#pythonBackupCaveat").count() == 1
    downloads = []
    page.on("download", lambda d: downloads.append(d))
    act(page, "global-export")
    wait_until(page, "document.getElementById('backupStatus')?.innerText.includes('Global export failed')", timeout=15000)
    assert downloads == [], "a complete global v2 backup must not be downloaded while provenance is unresolved"
    assert "No complete global backup was produced" in page.inner_text("#backupStatus")


def test_pending_fallback_divergence_is_not_merged_and_blocks_completion_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        write_alpha_session(ctx, js_origins)
        page, beta_text, pending_marker = write_beta_outage_session(ctx, js_origins)
        tampered_text = page.evaluate(TAMPER_LOCAL)
        assert tampered_text != beta_text
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY)) == pending_marker
        remove_idb_off_and_close(page)

        # Recovery with IndexedDB available: divergence detected, no merge, source preserved, complete refused.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        assert page.locator("#todayIssues li[data-today-issue='python:error']").count() == 1
        stored = read_idb(page)
        doc = json.loads(stored["state"]["text"])
        assert code_of(doc, "py0.ctr") == "print('alpha-provenance')"
        assert code_of(doc, "py0.pacing") is None, "neither verified-looking part of the diverged local source is merged"
        assert code_of(doc, "py0.roas-action") is None
        assert doc["attempts"] == []
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == tampered_text
        marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert marker["state"] == "conflict"
        assert marker["expectedHash"] == pending_marker["textHash"]
        assert marker["foundHash"] == page.evaluate(HASH_TEXT, tampered_text)
        assert_no_complete_export(page, tmp_path)

        # Runtime displays the saved document only and says it is not reconciled.
        open_python_workspace(page)
        wait_saved(page, "storage-error")
        open_exercise(page, "py0.ctr")
        assert page.input_value("#pyCode") == "print('alpha-provenance')"
        assert "not reconciled" in page.inner_text("#pySaved") or "not reconciled" in page.inner_text("#main").lower() or "not confirmed" in page.inner_text("#main").lower()
        assert page.errors == []
        page.close()
        # A new page / second restart stays stable and still does not merge.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        doc2 = json.loads(read_idb(page)["state"]["text"])
        assert code_of(doc2, "py0.ctr") == "print('alpha-provenance')"
        assert code_of(doc2, "py0.pacing") is None and code_of(doc2, "py0.roas-action") is None
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == tampered_text
        assert page.evaluate("(k) => localStorage.getItem(k)", MARKER_KEY) is None
        assert page.errors == []
    finally:
        ctx.close()


def test_reconciled_divergence_cannot_be_bypassed_by_a_new_outage_or_write_3engines(js_browser, js_origins, tmp_path):
    ctx = js_browser.new_context(accept_downloads=True)
    ctx.add_init_script(CONDITIONAL_IDB_OFF)
    try:
        write_alpha_session(ctx, js_origins)
        page, beta_text, _pending_marker = write_beta_outage_session(ctx, js_origins)
        remove_idb_off_and_close(page)

        # First legitimate reconciliation.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "saved")
        state_good = read_idb(page)
        doc_good = json.loads(state_good["state"]["text"])
        assert code_of(doc_good, "py0.ctr") == "print('alpha-provenance')"
        assert code_of(doc_good, "py0.pacing") == "print('beta-provenance')"
        good_marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert good_marker["state"] == "reconciled"
        assert good_marker["textHash"] == page.evaluate(HASH_TEXT, beta_text)

        # An independent local edit after reconciliation, marker untouched.
        tampered_text = page.evaluate(TAMPER_LOCAL)
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY)) == good_marker
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        doc_detected = json.loads(read_idb(page)["state"]["text"])
        assert code_of(doc_detected, "py0.pacing") == "print('beta-provenance')"
        assert code_of(doc_detected, "py0.roas-action") is None
        assert len(doc_detected["attempts"]) == 0
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == tampered_text
        conflict_marker = json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY))
        assert conflict_marker["state"] == "conflict"
        assert conflict_marker["expectedHash"] == good_marker["textHash"]
        assert conflict_marker["foundHash"] == page.evaluate(HASH_TEXT, tampered_text)
        assert_no_complete_export(page, tmp_path)
        state_text_after_detection = read_idb(page)["state"]["text"]

        # A new outage must not turn the conflict back into writable pending work.
        page.evaluate("(k) => localStorage.setItem(k, '1')", IDB_OFF_KEY)
        page.close()
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        open_python_workspace(page)
        wait_saved(page, "storage-error")
        assert "IndexedDB" in page.inner_text("#main")
        open_exercise(page, "py0.pacing")
        page.fill("#pyCode", "print('gamma-during-outage')")
        page.wait_for_timeout(900)
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == tampered_text, "the conflicting local copy is not overwritten or repended"
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY)) == conflict_marker
        assert "Saved on this device" not in page.inner_text("#pySaved")
        remove_idb_off_and_close(page)

        # Restoring IndexedDB still refuses to merge the uncertain source or claim completion.
        page = _make_page(ctx, js_origins["academy"] + URL_PATH)
        wait_today(page)
        wait_saved(page, "storage-error")
        assert read_idb(page)["state"]["text"] == state_text_after_detection
        assert page.evaluate("(k) => localStorage.getItem(k)", LEGACY_KEY) == tampered_text
        assert json.loads(page.evaluate("(k) => localStorage.getItem(k)", FALLBACK_KEY)) == conflict_marker
        assert_no_complete_export(page, tmp_path)
        page.reload(wait_until="domcontentloaded")
        wait_today(page)
        wait_saved(page, "storage-error")
        assert read_idb(page)["state"]["text"] == state_text_after_detection
        assert code_of(json.loads(read_idb(page)["state"]["text"]), "py0.roas-action") is None
        assert page.errors == []
    finally:
        ctx.close()
