"""SENTIER V2 INTEGRATION 04 REVIEW 01 — SNT-L4-001 to SNT-L4-004 permanent tests.

Reproduces the four independent-review anomalies before their targeted fixes:
- SNT-L4-001 formula help bypassed by global-search activation.
- SNT-L4-002 global save indicator ignores Finance in-memory drafts and defaults unknown states to saved.
- SNT-L4-003 degraded/unconfirmed exports recorded as complete global backups.
- SNT-L4-004 historical theme import erases the local System mode.
"""
import datetime
import importlib.util
import json
import os
import pathlib
import time
from decimal import Decimal, ROUND_HALF_UP

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
LAST_EXPORT_KEY = "skilltrail.academy.device.lastExport"


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js_review", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def review_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def review_browser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        browser = kind.launch(**kwargs)
    except Exception as exc:
        pytest.skip(f"{request.param} not available: {str(exc).splitlines()[0][:120]}")
    yield browser
    browser.close()


def wait_until(page, expr, timeout=20000, interval=0.05):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            last = page.evaluate(expr)
            if last:
                return last
        except Exception as exc:
            last = exc
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expr}; last={last!r}")


def _page(browser, origins, init_scripts=()):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    for script in init_scripts:
        ctx.add_init_script(script)
    page = ctx.new_page()
    page.set_default_timeout(25000)
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(origins["academy"] + "/")
    page.wait_for_selector("#nav button")
    return ctx, page


def _state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3') || 'null')")


def _start_training(page):
    page.wait_for_selector('#today[data-today-loaded="true"]')
    page.locator('[data-action="session-1"]').click()
    page.locator('[data-action="start"]:visible').first.click()
    page.wait_for_selector("#answers")
    return _state(page)


def _start_deep_work(page):
    page.wait_for_selector('#today[data-today-loaded="true"]')
    page.locator('[data-action="session-2"]').click()
    page.locator('[data-action="start"]:visible').first.click()
    page.wait_for_selector("#answers")
    page.wait_for_selector("#decision")
    return _state(page)


def _cac_answer(state):
    d = state["pending"]["train"]["snapshot"]
    return f'{Decimal(repr(d["adSpend"] / d["newCustomers"])).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP):.2f}'


def _resume_training_and_submit(page):
    page.locator('#nav [data-nav="today"]').click()
    page.wait_for_selector("#today-resume")
    page.locator("#today-resume .btn.primary").click()
    page.wait_for_selector("#answers")
    state = _state(page)
    page.fill('#answers [name="paidMediaCAC"]', _cac_answer(state))
    page.locator("#answers button").click()
    page.wait_for_selector("#review")
    return page.inner_text("#review")


def _navigate(page, key):
    page.locator(f'#nav [data-nav="{key}"]').click()


def _export(page, action):
    with page.expect_download() as info:
        page.locator(f'[data-action="{action}"]:visible').first.click()
    download = info.value
    path = download.path()
    return pathlib.Path(path).read_text(encoding="utf-8")


def _meta(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", LAST_EXPORT_KEY)
    return json.loads(raw) if raw else None


def _old_iso(days):
    dt = datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)
    return dt.isoformat(timespec="milliseconds").replace("+00:00", "Z")


# ---------------------------------------------------------------------------
# SNT-L4-001 — formula help parity between Library and global search
# ---------------------------------------------------------------------------


def test_review_snt_l4_001_formula_help_from_library_and_search_keyboard_equivalent(review_browser, review_origins):
    def help_summary(event):
        return {k: event.get(k) for k in ("type", "label", "skills", "caseId")}

    # 1) Historical path: opening the formula from Library records the reference.
    ctx, page = _page(review_browser, review_origins)
    try:
        state = _start_training(page)
        attempt_id = state["pending"]["train"]["id"]
        assert state["helpEvents"] == []
        _navigate(page, "library")
        page.wait_for_selector("#formulaList")
        page.locator('#formulaList details[data-index="0"] > summary').click()
        wait_until(page, "document.querySelector('#formulaList details[data-index=\"0\"]')?.open === true")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).helpEvents.length === 1")
        lib_state = _state(page)
        assert len(lib_state["helpEvents"]) == 1
        lib_event = lib_state["helpEvents"][0]
        assert lib_event["type"] == "definition" and lib_event["label"] == "Paid-media CAC"
        assert lib_event["attemptId"] == attempt_id
        assert lib_event["skills"] == ["finance.paid-media-cac.apply"]
        lib_review = _resume_training_and_submit(page)
        assert "Solved with a reference" in lib_review and "Solved on your own" not in lib_review
        lib_attempt = _state(page)["attempts"][-1]
        lib_shape = help_summary(lib_event)
        assert lib_shape["caseId"] == lib_attempt["caseId"]
        assert page.errors == []
    finally:
        ctx.close()

    # 2) Global-search keyboard path: simple search records nothing; selecting the
    #    formula records exactly the same help event and no independent credit.
    ctx, page = _page(review_browser, review_origins)
    try:
        state = _start_training(page)
        attempt_id = state["pending"]["train"]["id"]
        page.locator("#globalSearchBtn").click()
        page.wait_for_selector("#globalSearch:not([hidden])")
        page.fill("#globalSearchInput", "Paid-media CAC")
        wait_until(page, "document.querySelector('#globalSearchResults .search-result strong')?.textContent === 'Paid-media CAC'")
        # Searching alone is not consulting the formula.
        assert _state(page)["helpEvents"] == []
        page.keyboard.press("ArrowDown")
        wait_until(page, "document.getElementById('globalSearchInput')?.getAttribute('aria-activedescendant') === 'search-result-0'")
        page.keyboard.press("Enter")
        wait_until(page, "document.getElementById('globalSearch').hidden")
        wait_until(page, "document.querySelector('#formulaList details[data-index=\"0\"]')?.open === true")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).helpEvents.length >= 1", 5000)
        search_state = _state(page)
        assert len(search_state["helpEvents"]) == 1, search_state["helpEvents"]
        search_event = search_state["helpEvents"][0]
        assert search_event["type"] == "definition" and search_event["label"] == "Paid-media CAC"
        assert search_event["attemptId"] == attempt_id
        assert search_event["skills"] == ["finance.paid-media-cac.apply"]
        assert help_summary(search_event)["caseId"] == lib_shape["caseId"] or search_event["caseId"] == _state(page)["pending"]["train"]["caseId"]
        assert help_summary(search_event)["type"] == lib_shape["type"]
        assert help_summary(search_event)["label"] == lib_shape["label"]
        assert help_summary(search_event)["skills"] == lib_shape["skills"]

        # Selecting the same formula from search again does not duplicate unjustifiably.
        page.locator("#globalSearchBtn").click()
        page.wait_for_selector("#globalSearch:not([hidden])")
        page.fill("#globalSearchInput", "Paid-media CAC")
        wait_until(page, "document.querySelector('#globalSearchResults .search-result strong')?.textContent === 'Paid-media CAC'")
        page.keyboard.press("ArrowDown")
        page.keyboard.press("Enter")
        wait_until(page, "document.getElementById('globalSearch').hidden")
        wait_until(page, "document.querySelector('#formulaList details[data-index=\"0\"]')?.open === true")
        page.wait_for_timeout(150)
        assert len(_state(page)["helpEvents"]) == 1

        search_review = _resume_training_and_submit(page)
        assert "Solved with a reference" in search_review and "Solved on your own" not in search_review
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-L4-002 — Finance in-memory drafts and unknown engine states
# ---------------------------------------------------------------------------


def test_review_snt_l4_002_finance_drafts_validation_page_changes_and_unknown_states(review_browser, review_origins):
    # 1) CAC answer draft: not saved before submission, validation error stays
    #    Not saved, saved confirmation after a real submit.
    ctx, page = _page(review_browser, review_origins)
    try:
        _start_training(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")
        page.fill('#answers [name="paidMediaCAC"]', "not-a-number")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        assert "Not saved" in page.inner_text("#saveIndicator .save-full")
        page.locator("#answers button").click()
        page.wait_for_selector("#error:not(:empty)")
        assert page.get_attribute("#saveIndicator", "data-save-state") == "notsaved"
        assert "Saved on this device" not in page.inner_text("#saveIndicator")
        page.fill('#answers [name="paidMediaCAC"]', _cac_answer(_state(page)))
        page.locator("#answers button").click()
        page.wait_for_selector("#review")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        assert "Saved on this device" in page.inner_text("#saveIndicator .save-full")
        assert page.errors == []
    finally:
        ctx.close()

    # 2) Recommendation draft: unsaved while typing, saved after Save recommendation.
    ctx, page = _page(review_browser, review_origins)
    try:
        _start_deep_work(page)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")
        page.fill("#decision", "Unsaved recommendation draft")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        act(page, "note")
        wait_until(page, "document.getElementById('saved')?.textContent.includes('Saved locally')", 5000)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 5000)
        page.fill("#decision", "Second unsaved recommendation version")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        assert page.errors == []
    finally:
        ctx.close()

    # 3) Spreadsheet draft: in-memory only, still Not saved after a page change,
    #    and no longer lost/unsaved after a real reload (draft itself is gone).
    ctx, page = _page(review_browser, review_origins)
    try:
        _navigate(page, "learn")
        page.wait_for_selector("#learn")
        act(page, "lab-0")
        page.wait_for_selector('[data-action="l-chapter-business"]')
        act(page, "l-chapter-business")
        act(page, "l-lesson-fin.sheet")
        act(page, "l-tab-practice")
        page.wait_for_selector("table.sheet")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'")
        page.locator(".sheetcell").first.fill("=B2")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        _navigate(page, "library")
        page.wait_for_selector("#formulaList")
        assert page.get_attribute("#saveIndicator", "data-save-state") == "notsaved"
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        assert page.errors == []
    finally:
        ctx.close()

    # 4) Unknown/missing engine states are never interpreted as confirmed saved.
    ctx, page = _page(review_browser, review_origins)
    try:
        out = page.evaluate(
            """async () => {
              const mod = await import('/academy.mjs');
              if (typeof mod.interpretEngineSaveStatus !== 'function') return { missingExport: true };
              return {
                missing: mod.interpretEngineSaveStatus(undefined, 'Python workspace'),
                unknown: mod.interpretEngineSaveStatus({ state: 'mystery', text: 'Saved on this device' }, 'Python workspace'),
                empty: mod.interpretEngineSaveStatus({}, 'ATLAS'),
                saving: mod.interpretEngineSaveStatus({ state: 'saving' }, 'Python workspace'),
                saved: mod.interpretEngineSaveStatus({ state: 'saved' }, 'Python workspace'),
              };
            }"""
        )
        assert not out.get("missingExport"), "interpretEngineSaveStatus export missing"
        for key in ("missing", "unknown", "empty"):
            assert out[key]["state"] == "notsaved", (key, out[key])
            assert "Saved on this device" not in out[key]["text"]
        assert out["saving"]["state"] == "saving" and "Saved on this device" not in out["saving"]["text"]
        assert out["saved"]["state"] == "saved"
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-L4-003 — degraded/unconfirmed downloads are not complete backups
# ---------------------------------------------------------------------------


def test_review_snt_l4_003_degraded_and_unconfirmed_exports_not_complete(review_browser, review_origins):
    # 1) Writable tab with an unsaved Finance draft: export works, file is valid
    #    v1, but metadata/UI say initiated and not a confirmed complete backup.
    ctx, page = _page(review_browser, review_origins)
    try:
        _start_training(page)
        page.fill('#answers [name="paidMediaCAC"]', "12.34")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        text = _export(page, "global-export-v1")
        data = json.loads(text)
        assert data["version"] == 1 and list(data["sections"].keys()) == ["finance", "python", "preferences"]
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV1")
        meta = _meta(page)
        q = meta["quality"]["globalV1"]
        assert q["complete"] is False
        assert any("Finance has unsaved" in c for c in q["caveats"]), q
        assert "globalV1" not in (meta.get("confirmed") or {})
        status = page.inner_text("#backupStatus")
        assert "not a confirmed complete backup" in status and "Global backup complete" not in status
        panel = page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "Not a confirmed complete backup" in panel and "Finance has unsaved" in panel
        assert "Last complete global backup download initiated" not in page.inner_text("#lastBackupSummary")
        assert page.locator("#backupAgeReminder").count() == 0
        assert page.errors == []
    finally:
        ctx.close()

    # 2) Read-only tab: historical recovery export remains possible, but is not
    #    presented as a confirmed complete backup of current work.
    ctx = review_browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    try:
        p1 = ctx.new_page()
        p1.goto(review_origins["academy"] + "/")
        p1.wait_for_selector("#saveIndicator[data-save-state='saved']")
        page = ctx.new_page()
        page.set_default_timeout(25000)
        page.errors = []
        page.on("pageerror", lambda e: page.errors.append(str(e)))
        page.goto(review_origins["academy"] + "/")
        page.wait_for_selector("#nav button")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'readonly'")
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        text = _export(page, "global-export-v1")
        assert json.loads(text)["version"] == 1
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV1")
        meta = _meta(page)
        q = meta["quality"]["globalV1"]
        assert q["complete"] is False
        assert any("read-only" in c for c in q["caveats"]), q
        assert "globalV1" not in (meta.get("confirmed") or {})
        status = page.inner_text("#backupStatus")
        assert "not a confirmed complete backup" in status and "Global backup complete" not in status
        assert "Not a confirmed complete backup" in page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "Last complete global backup download initiated" not in page.inner_text("#lastBackupSummary")
        assert page.errors == []
    finally:
        ctx.close()

    # 3) A partial/degraded download does not reset the reminder based on the
    #    previous confirmed complete global download.
    ctx, page = _page(review_browser, review_origins)
    try:
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        _export(page, "global-export")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).quality.globalV1.complete === true")
        old = _old_iso(8)
        page.evaluate(
            """([key, old]) => {
              const m = JSON.parse(localStorage.getItem(key));
              m.downloads.globalV1 = old;
              m.confirmed.globalV1 = old;
              localStorage.setItem(key, JSON.stringify(m));
            }""",
            [LAST_EXPORT_KEY, old],
        )
        page.reload()
        page.wait_for_selector("#nav button")
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        assert "8 days ago" in page.inner_text("#backupAgeReminder")
        _navigate(page, "today")
        page.wait_for_selector('#today[data-today-loaded="true"]')
        _start_training(page)
        page.fill('#answers [name="paidMediaCAC"]', "12.34")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        _export(page, "global-export-v1")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.globalV1 !== '" + old + "'")
        meta = _meta(page)
        assert meta["quality"]["globalV1"]["complete"] is False
        assert meta["confirmed"]["globalV1"] == old
        assert "8 days ago" in page.inner_text("#backupAgeReminder")
        assert "Last complete global backup download initiated" in page.inner_text("#lastBackupSummary")
        assert "Not a confirmed complete backup" in page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert page.errors == []
    finally:
        ctx.close()


# ---------------------------------------------------------------------------
# SNT-L4-004 — historical theme import preserves the local System mode
# ---------------------------------------------------------------------------


def test_review_snt_l4_004_import_historical_theme_preserves_local_system_mode(review_browser, review_origins, tmp_path):
    # Produce a real global v1 backup carrying the historical Light preference.
    ctx, page = _page(
        review_browser,
        review_origins,
        init_scripts=["try { localStorage.setItem('skilltrail.academy.prefs.theme', 'light'); } catch (e) {}"],
    )
    try:
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        backup_text = _export(page, "global-export-v1")
        backup = json.loads(backup_text)
        assert backup["sections"]["preferences"]["data"].get("theme") == "light"
        backup_file = tmp_path / "review-l4-004-light-v1.json"
        backup_file.write_text(backup_text, encoding="utf-8")
        assert page.errors == []
    finally:
        ctx.close()

    # Target profile: explicit local System mode, no historical Light/Dark key.
    ctx, page = _page(review_browser, review_origins)
    try:
        page.evaluate(
            """() => {
              localStorage.removeItem('skilltrail.academy.prefs.theme');
              localStorage.setItem('skilltrail.academy.device.themeMode', 'system');
            }"""
        )
        page.emulate_media(color_scheme="dark")
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") is None

        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        page.locator("#globalImportFile").set_input_files(str(backup_file))
        page.wait_for_selector("#globalPreviewBox")
        page.locator('[data-action="global-import-confirm"]').click()
        page.wait_for_selector('#globalOutcome[data-outcome-state="complete"]')

        # Historical preference is recorded, System remains active and local.
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        assert page.evaluate("document.documentElement.dataset.theme") == "dark"

        # Live OS changes continue to drive System after the import.
        page.emulate_media(color_scheme="light")
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        page.emulate_media(color_scheme="dark")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")

        # Reload still uses System (dark OS here), not the imported Light key.
        page.reload()
        page.wait_for_selector("#nav button")
        wait_until(page, "document.documentElement.dataset.theme === 'dark'")
        assert page.evaluate("localStorage.getItem('skilltrail.academy.device.themeMode')") == "system"
        assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
        page.emulate_media(color_scheme="light")
        wait_until(page, "document.documentElement.dataset.theme === 'light'")
        assert page.errors == []
    finally:
        ctx.close()
