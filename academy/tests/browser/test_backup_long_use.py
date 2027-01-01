"""Half a year of practice: the whole backup still works, says what stays on the device, and can be read again."""
import json

from conftest import act
from test_global_v2 import gb_browser, new_page, open_backup, wait_until  # noqa: F401


def history():
    """300 exercises, one every half-day, 20 versions each: about 7 MB."""
    exercises = {}
    for e in range(300):
        day = e // 2
        at = f"2026-{6 + day // 30:02d}-{1 + day % 30:02d}T{8 + 6 * (e % 2):02d}"
        exercises[f"py0.long-{e}"] = {"head": f"r-{e}-19", "revisions": [{"id": f"r-{e}-{i}", "at": f"{at}:{i:02d}:00.000Z", "kind": "run" if i else "start", "code": f"# {e} {i} " + "x" * 1000} for i in range(20)]}
    return {"format": "skilltrail.python.backup", "version": 2, "exportedAt": "2026-12-01T10:00:00.000Z", "notice": "Python practice data from this browser. Not a certificate and not tamper-proof.",
            "data": {"schema": "skilltrail.python", "version": 2, "exercises": exercises, "attempts": [], "help": [], "projects": {}}}


def revisions(data):
    return sum(len(e["revisions"]) for e in data["exercises"].values())


def test_a_long_history_still_gives_a_whole_backup(gb_browser, base_url, tmp_path):  # noqa: F811
    source = tmp_path / "python.json"
    source.write_text(json.dumps(history()), encoding="utf-8")
    ctx, p = new_page(gb_browser, base_url)
    try:
        act(p, "lab")
        p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
        p.wait_for_selector("#pyImport", state="attached")
        p.set_input_files("#pyImport", str(source))
        wait_until(p, "document.getElementById('pyImportResult')?.textContent.includes('6000 code versions')", 60000)
        open_backup(p)
        with p.expect_download(timeout=60000) as dl:
            act(p, "global-export")
        whole = tmp_path / "whole.json"
        dl.value.save_as(whole)
        wait_until(p, "document.getElementById('backupStatus').textContent.includes('Global backup complete')")
        assert "older versions of your Python code stay on this device only" in p.inner_text("#backupStatus")
        with p.expect_download(timeout=60000) as dl:
            act(p, "global-export-python")
        alone = tmp_path / "alone.json"
        dl.value.save_as(alone)
        assert revisions(json.loads(alone.read_text(encoding="utf-8"))["data"]) == 6000
        kept = revisions(json.loads(whole.read_text(encoding="utf-8"))["sections"]["python"]["data"])
        assert 3000 < kept < 6000
        assert p.errors == []
    finally:
        ctx.close()
    ctx, p = new_page(gb_browser, base_url)
    try:
        open_backup(p)
        p.set_input_files("#globalImportFile", str(whole))
        wait_until(p, f"document.getElementById('globalImportPreview').textContent.includes('{kept} code/file revisions')", 60000)
        act(p, "global-import-confirm")
        wait_until(p, "document.getElementById('globalOutcome')?.textContent.includes('Global import complete.')", 60000)
    finally:
        ctx.close()
