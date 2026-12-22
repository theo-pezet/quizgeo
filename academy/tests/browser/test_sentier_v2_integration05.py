"""SENTIER V2 INTEGRATION 05 — SNT-L4-005 and final acceptance targeted gaps.

- SNT-L4-005: legacy export-date metadata without quality/confirmed is kept and
  displayed as completeness unknown, never promoted to a confirmed complete backup.
- SNT-01/SNT-15: mission recommendation and CAC recommendation drafts are not
  silently deleted by navigation, and reload limits are honestly presented.
"""
import datetime
import importlib.util
import json
import os
import pathlib
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
LAST_EXPORT_KEY = "skilltrail.academy.device.lastExport"


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js_integration05", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def i05_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def i05_browser(request, pw):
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


def wait_until(page, expr, timeout=15000, interval=0.05):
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


def _page(browser, origins):
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = ctx.new_page()
    page.set_default_timeout(25000)
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(origins["academy"] + "/")
    page.wait_for_selector("#nav button")
    return ctx, page


def _navigate(page, key):
    page.locator(f'#nav [data-nav="{key}"]').click()


def _export(page, action):
    with page.expect_download() as info:
        page.locator(f'[data-action="{action}"]:visible').first.click()
    path = info.value.path()
    return pathlib.Path(path).read_text(encoding="utf-8")


def _old_iso(days):
    return (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(days=days)).isoformat(timespec="milliseconds").replace("+00:00", "Z")


def _legacy_meta(downloads):
    return json.dumps({"schema": "skilltrail.academy.device-export-dates", "version": 1, "downloads": downloads})


def _meta(page):
    raw = page.evaluate("(key) => localStorage.getItem(key)", LAST_EXPORT_KEY)
    return json.loads(raw) if raw else None


def _open_qbr_recommend(page):
    act(page, "lab")
    page.wait_for_selector("#learn")
    act(page, "lab-0")
    page.wait_for_selector('[data-action="l-chapter-budgeting"]')
    act(page, "l-chapter-budgeting")
    page.wait_for_selector('[data-action="l-lesson-mission.qbr"]')
    act(page, "l-lesson-mission.qbr")
    page.wait_for_selector('[data-action="l-item-mission.qbr|recommend"]')
    act(page, "l-item-mission.qbr|recommend")
    page.wait_for_selector("#missionText")


def _open_deep_work(page):
    page.wait_for_selector('#today[data-today-loaded="true"]')
    page.locator('[data-action="session-2"]').click()
    page.locator('[data-action="start"]:visible').first.click()
    page.wait_for_selector("#answers")
    page.wait_for_selector("#decision")


def test_integration05_snt_l4_005_legacy_download_dates_are_unknown_not_confirmed(i05_browser, i05_origins):
    old_global = _old_iso(8)
    old_python = _old_iso(9)
    ctx, page = _page(i05_browser, i05_origins)
    try:
        raw_legacy = _legacy_meta({"globalV1": old_global, "pythonNative": old_python})
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, raw_legacy])
        page.reload()
        page.wait_for_selector("#nav button")
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        row = page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "8 days ago" in row and "UTC" in row
        assert "Completeness unknown" in row and "not counted as a confirmed complete backup" in row
        py_row = page.inner_text('#lastBackupScopes [data-export-scope="pythonNative"]')
        assert "9 days ago" in py_row and "Completeness unknown" in py_row
        summary = page.inner_text("#lastBackupSummary")
        assert "Last complete global backup download initiated" not in summary
        assert "No complete global backup download is recorded" in summary
        assert page.locator("#backupAgeReminder").count() == 0
        # Reading metadata must not rewrite or promote legacy dates.
        assert _meta(page) == json.loads(raw_legacy)

        # Recording an unrelated native export preserves the legacy date and does
        # not seed it into confirmed/quality metadata.
        _export(page, "global-export-python")
        wait_until(page, "JSON.parse(localStorage.getItem('skilltrail.academy.device.lastExport')).downloads.pythonNative !== '" + old_python + "'")
        meta = _meta(page)
        assert meta["downloads"]["globalV1"] == old_global
        assert "globalV1" not in (meta.get("quality") or {})
        assert "globalV1" not in (meta.get("confirmed") or {})
        assert "Last complete global backup download initiated" not in page.inner_text("#lastBackupSummary")
        assert page.locator("#backupAgeReminder").count() == 0
        row = page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "8 days ago" in row and "Completeness unknown" in row

        # Returning to Today does not invent a 7-day global reminder from the legacy date.
        _navigate(page, "today")
        page.wait_for_selector('#today[data-today-loaded="true"]')
        page.locator('[data-action="session-1"]').click()
        page.locator('[data-action="start"]:visible').first.click()
        page.wait_for_selector("#answers")
        act(page, "home")
        page.wait_for_selector('#today[data-today-state="returning"]')
        assert page.locator("#todayBackupReminder").count() == 0
        assert page.errors == []
    finally:
        ctx.close()

    # A genuine confirmation (quality + confirmed) is still honored.
    ctx, page = _page(i05_browser, i05_origins)
    try:
        genuine = json.dumps(
            {
                "schema": "skilltrail.academy.device-export-dates",
                "version": 1,
                "downloads": {"globalV1": old_global},
                "quality": {"globalV1": {"complete": True, "caveats": []}},
                "confirmed": {"globalV1": old_global},
            }
        )
        page.evaluate("([k, v]) => localStorage.setItem(k, v)", [LAST_EXPORT_KEY, genuine])
        page.reload()
        page.wait_for_selector("#nav button")
        _navigate(page, "backup")
        page.wait_for_selector("#exportPanel")
        row = page.inner_text('#lastBackupScopes [data-export-scope="globalV1"]')
        assert "Confirmed complete in its announced scope" in row
        assert "Last complete global backup download initiated" in page.inner_text("#lastBackupSummary")
        assert "8 days ago" in page.inner_text("#backupAgeReminder")
        assert page.errors == []
    finally:
        ctx.close()


def test_integration05_mission_recommendation_survives_navigation_and_states_reload_limit(i05_browser, i05_origins):
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_qbr_recommend(page)
        assert page.locator("#missionDraftNotice").count() == 1
        notice = page.inner_text("#missionDraftNotice").lower()
        assert "unsaved" in notice and "tab" in notice and ("reload" in notice or "closing" in notice)
        draft = "Unsaved mission recommendation kept only in this tab."
        page.fill("#missionText", draft)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        # Navigation must not silently delete the mission recommendation draft.
        _navigate(page, "today")
        page.wait_for_selector('#today[data-today-loaded="true"]')
        assert page.get_attribute("#saveIndicator", "data-save-state") == "notsaved"
        _open_qbr_recommend(page)
        assert page.input_value("#missionText") == draft
        # Reload limit is explicit: the notice warned, and only the saved note remains.
        page.reload()
        page.wait_for_selector("#nav button")
        _open_qbr_recommend(page)
        assert page.input_value("#missionText") == ""
        assert "Unsaved" in page.inner_text("#missionDraftNotice") or "unsaved" in page.inner_text("#missionDraftNotice")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)

        # Saved recommendations persist across navigation and reload.
        saved_text = "Saved recommendation: keep budget, run a holdout test, review margin."
        page.fill("#missionText", saved_text)
        page.click("#missionNote button.primary")
        wait_until(page, "document.getElementById('missionSaved')?.textContent.includes('Saved')")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        _navigate(page, "today")
        page.wait_for_selector('#today[data-today-loaded="true"]')
        page.reload()
        page.wait_for_selector("#nav button")
        _open_qbr_recommend(page)
        assert page.input_value("#missionText") == saved_text
        assert any(n["caseId"] == "mission.qbr@1" and n["text"] == saved_text for n in page.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).notes"))
        assert page.errors == []
    finally:
        ctx.close()


def test_integration05_cac_recommendation_survives_navigation_and_states_reload_limit(i05_browser, i05_origins):
    ctx, page = _page(i05_browser, i05_origins)
    try:
        _open_deep_work(page)
        assert page.locator("#recommendationDraftNotice").count() == 1
        notice = page.inner_text("#recommendationDraftNotice").lower()
        assert "unsaved" in notice and "tab" in notice and ("reload" in notice or "closing" in notice)
        draft = "Unsaved CAC recommendation: do not double spend before contribution and holdout data."
        page.fill("#decision", draft)
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'notsaved'", 5000)
        _navigate(page, "today")
        page.wait_for_selector("#today-resume")
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#decision")
        assert page.input_value("#decision") == draft
        # Reload discards the in-memory draft (explicitly documented), and the
        # indicator no longer claims `Not saved`.
        page.reload()
        page.wait_for_selector("#nav button")
        page.wait_for_selector("#today-resume")
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#decision")
        assert page.input_value("#decision") == ""
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        assert page.locator("#recommendationDraftNotice").count() == 1

        saved_text = "Saved CAC recommendation: hold spend until contribution covers CAC."
        page.fill("#decision", saved_text)
        act(page, "note")
        wait_until(page, "document.getElementById('saved')?.textContent.includes('Saved locally')")
        wait_until(page, "document.getElementById('saveIndicator')?.dataset.saveState === 'saved'", 10000)
        page.reload()
        page.wait_for_selector("#nav button")
        page.wait_for_selector("#today-resume")
        page.locator("#today-resume .btn.primary").click()
        page.wait_for_selector("#decision")
        assert page.input_value("#decision") == saved_text
        assert page.errors == []
    finally:
        ctx.close()
