"""QA13.1-LIVE-001: existing Python progress must never turn into Not started
while the full Python runtime replaces the lightweight summary. Runs in
Chromium by default; PY_BROWSERS=chromium,firefox,webkit runs all engines.
"""
import copy
import json
import pathlib
import re
import time

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, wait_until  # noqa: F401

FIXTURES = pathlib.Path(__file__).resolve().parents[1] / "fixtures" / "recovery"
PY_FIXTURE = json.loads((FIXTURES / "python-workspace-v2.json").read_text(encoding="utf-8"))["data"]
LEGACY_KEY = "skilltrail.python.v1"


def synthetic_python_doc():
    """4 successful attempts and 3 projects, synthetically built from the
    published valid recovery fixture (no personal data)."""
    data = copy.deepcopy(PY_FIXTURE)
    base_attempt = data["attempts"][0]
    attempts = []
    passed_exercises = ["py0.ctr", "py0.pacing", "py0.roas-action", "py0.first-print"]
    for i, exercise_id in enumerate(passed_exercises):
        attempt = copy.deepcopy(base_attempt)
        attempt.update({
            "id": f"synthetic-attempt-{i + 1}",
            "exerciseId": exercise_id, "version": 1, "seed": i + 1,
            "passed": 2, "total": 2, "ok": True,
            "passedTests": ["test_ctr_value", "test_printed"], "failed": [],
            "evaluationRef": f"{exercise_id}@1",
            "at": f"2027-01-10T10:0{i}:00.000Z",
        })
        attempt.pop("context", None)
        attempts.append(attempt)
    data["attempts"] = attempts
    base_project = data["projects"]["recovery-project"]
    projects = {}
    for idx, name in enumerate(["synthetic-project-a", "synthetic-project-b", "synthetic-project-c"]):
        project = copy.deepcopy(base_project)
        project["id"] = name
        for path, file in project["files"].items():
            for j, revision in enumerate(file["revisions"]):
                revision["id"] = f"{name}-{idx}-{path.replace('/', '-')}-{j}"
            file["head"] = file["revisions"][-1]["id"]
        projects[name] = project
    data["projects"] = projects
    return data


SEED_PYTHON = """async ([text]) => {
  await new Promise((ok, ko) => {
    const req = indexedDB.open('skilltrail-python', 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('kv')) req.result.createObjectStore('kv'); };
    req.onsuccess = () => {
      const db = req.result, tx = db.transaction('kv', 'readwrite');
      tx.objectStore('kv').put({ text, rev: 1 }, 'state');
      tx.objectStore('kv').put({ verified: true, verifiedAt: '2027-01-10T09:00:00.000Z' }, 'meta');
      tx.oncomplete = () => { db.close(); ok(); };
      tx.onerror = () => { db.close(); ko(tx.error); };
    };
    req.onerror = () => ko(req.error);
  });
}"""


def hold_python_ui(page):
    held = []
    page.route("**/python/ui.mjs*", lambda route: held.append(route))
    return held


def release(held):
    while held:
        route = held.pop(0)
        try:
            route.continue_()
        except Exception:
            pass


def wait_held(held, timeout=5):
    end = time.time() + timeout
    while time.time() < end:
        if held:
            return
        time.sleep(0.02)
    raise AssertionError("python/ui.mjs was not requested")


def open_learn_python(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    page.locator("#learn-tab-python").click()
    page.wait_for_selector("#learn-tab-python[aria-selected='true']")
    page.wait_for_selector("#learn-labpanel")
    return page.inner_text("#learn-labpanel")


def learn_text(page):
    page.wait_for_selector("#learn-labpanel")
    return page.inner_text("#learn-labpanel")


def assert_not_empty_not_started(text):
    assert "Not started" not in text, text
    assert not re.search(r"Python Workspace\s+0 passed\b", text), text


def wait_learn_progress(page, timeout=15000):
    wait_until(
        page,
        "(() => { const t = document.querySelector('#learn-labpanel')?.innerText || ''; return t.includes('4 passed') && t.includes('3 projects'); })()",
        timeout=timeout,
    )


def seed_existing_profile(page):
    page.evaluate(SEED_PYTHON, [json.dumps(synthetic_python_doc())])


def test_first_learn_with_existing_progress_never_shows_not_started(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        seed_existing_profile(page)
        held = hold_python_ui(page)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#nav button")
        open_learn_python(page)
        wait_held(held)
        page.wait_for_timeout(400)
        interim = learn_text(page)
        assert_not_empty_not_started(interim)
        release(held)
        wait_learn_progress(page)
        assert_not_empty_not_started(learn_text(page))
        assert page.errors == []
    finally:
        release(held) if "held" in locals() else None
        ctx.close()


def test_readonly_second_tab_keeps_existing_python_progress(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        writer = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        seed_existing_profile(writer)
        writer.reload(wait_until="domcontentloaded")
        writer.wait_for_selector("#nav button")
        writer.wait_for_timeout(350)
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        assert "Another tab" in page.inner_text("#warning")
        held = hold_python_ui(page)
        open_learn_python(page)
        wait_held(held)
        page.wait_for_timeout(400)
        assert_not_empty_not_started(learn_text(page))
        release(held)
        wait_learn_progress(page)
        assert page.errors == []
        assert writer.errors == []
        # The writer tab still has its own complete progress.
        writer.evaluate("location.reload()")
        writer.wait_for_selector("#nav button")
        open_learn_python(writer)
        wait_learn_progress(writer)
    finally:
        release(held) if "held" in locals() else None
        ctx.close()


def test_blank_profile_reaches_not_started_only_after_loading(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        held = hold_python_ui(page)
        open_learn_python(page)
        wait_held(held)
        release(held)
        wait_until(page, "document.querySelector('#learn-labpanel')?.innerText.includes('Not started')", timeout=10000)
        text = learn_text(page)
        assert not re.search(r"Python Workspace\s+0 passed\b", text), text
        assert page.errors == []
    finally:
        release(held) if "held" in locals() else None
        ctx.close()


def test_legacy_local_storage_is_migrated_and_progress_is_kept(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        doc_text = json.dumps(synthetic_python_doc())
        ctx.add_init_script(f"localStorage.setItem({json.dumps(LEGACY_KEY)}, {json.dumps(doc_text)});")
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        held = hold_python_ui(page)
        open_learn_python(page)
        wait_held(held)
        page.wait_for_timeout(400)
        assert_not_empty_not_started(learn_text(page))
        release(held)
        wait_learn_progress(page)
        assert page.evaluate("localStorage.getItem('skilltrail.python.v1')") == doc_text, "legacy save kept untouched"
        stored = page.evaluate("""() => new Promise((ok, ko) => {
          const req = indexedDB.open('skilltrail-python', 1);
          req.onsuccess = () => { const db = req.result, q = db.transaction('kv').objectStore('kv').get('state');
            q.onsuccess = () => { db.close(); ok(q.result?.text ?? null); }; q.onerror = () => { db.close(); ko(q.error); }; };
          req.onerror = () => ko(req.error);
        })""")
        stored_doc = json.loads(stored)
        assert len({a["exerciseId"] for a in stored_doc["attempts"] if a.get("ok")}) == 4
        assert len(stored_doc["projects"]) == 3
        assert page.errors == []
    finally:
        release(held) if "held" in locals() else None
        ctx.close()


def test_runtime_load_failure_keeps_progress_and_retry_restores_runtime(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        seed_existing_profile(page)
        page.route("**/python/ui.mjs*", lambda route: route.abort())
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#nav button")
        open_learn_python(page)
        wait_until(page, "document.querySelector('#learn-labpanel')?.innerText.includes('4 passed')", timeout=10000)
        assert_not_empty_not_started(learn_text(page))
        page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        page.wait_for_selector("#labLoadError")
        page.unroute("**/python/ui.mjs*")
        page.locator("#labLoadError [data-action='retry-load-lab-python']").click()
        page.wait_for_selector("#pyImport, [data-action='py-open-py0.ctr']")
        open_learn_python(page)
        wait_learn_progress(page)
        assert page.errors == []
    finally:
        ctx.close()


def test_export_during_runtime_transition_contains_all_progress(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        seed_existing_profile(page)
        held = hold_python_ui(page)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#nav button")
        open_learn_python(page)
        wait_held(held)
        downloads = []
        page.on("download", lambda download: downloads.append(download))
        page.locator('#nav [data-nav="backup"]').click()
        page.wait_for_selector("#exportPanel")
        page.locator('#exportPanel [data-action="global-export-python"]').click()
        page.wait_for_timeout(200)
        release(held)
        deadline = time.time() + 15
        while time.time() < deadline and not downloads:
            page.wait_for_timeout(100)
        assert downloads, "the Python export should finish after the runtime handover"
        payload = json.loads(downloads[0].path().read_text(encoding="utf-8"))
        data = payload["data"]
        assert len([a for a in data["attempts"] if a.get("ok")]) == 4, data["attempts"]
        assert len(data["projects"]) == 3, data["projects"].keys()
        assert page.errors == []
    finally:
        release(held) if "held" in locals() else None
        ctx.close()

def test_rapid_navigation_during_runtime_transition_keeps_progress(js_browser, js_origins):
    ctx = js_browser.new_context(accept_downloads=True)
    try:
        page = _make_page(ctx, js_origins["academy"] + "/?atlas=1&atlas-js=1")
        seed_existing_profile(page)
        held = hold_python_ui(page)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#nav button")
        open_learn_python(page)
        wait_held(held)
        page.locator('#nav [data-nav="today"]').click()
        page.wait_for_selector("#today")
        page.locator('#nav [data-nav="learn"]').click()
        page.wait_for_selector("#learn")
        page.locator("#learn-tab-python").click()
        page.wait_for_selector("#learn-tab-python[aria-selected='true']")
        page.wait_for_timeout(300)
        assert_not_empty_not_started(learn_text(page))
        release(held)
        wait_learn_progress(page)
        assert_not_empty_not_started(learn_text(page))
        assert page.errors == []
    finally:
        release(held) if "held" in locals() else None
        ctx.close()
