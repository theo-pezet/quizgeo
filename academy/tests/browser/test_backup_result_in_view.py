"""Backup page on a phone: what a button did is on screen, wherever the button was."""
from conftest import act

TOP = "(id) => Math.round(document.getElementById(id).getBoundingClientRect().top)"


def test_the_result_of_a_restore_and_of_an_export_is_seen(page, tmp_path):
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "backup") if page.locator('[data-action="backup"]:visible').count() else page.evaluate("document.querySelector('[data-action=backup]').click()")
    page.wait_for_selector("#exportPanel")
    with page.expect_download() as d:
        act(page, "global-export")
    page.wait_for_selector("#backupStatus:has-text('download started')")
    saved = tmp_path / "backup.json"
    d.value.save_as(saved)

    page.set_input_files("#globalImportFile", str(saved))
    confirm = page.locator('[data-action="global-import-confirm"]')
    confirm.scroll_into_view_if_needed()
    # A copy of the current work first: the import button stays where it is.
    with page.expect_download():
        act(page, "backup-export-before-import")
    page.wait_for_selector("#backupStatus:has-text('download started')")
    assert confirm.evaluate("(b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }")

    confirm.click()
    page.wait_for_selector("#globalOutcome")
    assert 0 <= page.evaluate(TOP, "globalOutcome") <= 600
    assert page.evaluate("document.activeElement.id") == "globalOutcome"

    with page.expect_download():
        page.locator('[data-action="global-export-python"]').last.click()
    page.wait_for_selector("#backupStatus:has-text('Python-only backup')")
    page.wait_for_timeout(200)
    assert 0 <= page.evaluate(TOP, "backupStatus") <= 600
    assert page.errors == []
