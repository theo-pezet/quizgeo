"""Moving to another device: the page says in plain words what the file brings."""
from conftest import act
from test_lessons import fill_expected, open_lesson

SLOT = "ex:math.percentages/percent-of"


def test_the_file_is_explained_before_and_after(page, browser, base_url, tmp_path):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    fill_expected(page, SLOT)
    page.click("#item button.primary")  # one result, and the lesson read counts as help
    act(page, "backup")
    with page.expect_download() as download:
        act(page, "global-export")
    file = tmp_path / "work.json"
    download.value.save_as(file)

    context = browser.new_context(viewport={"width": 390, "height": 844})
    other = context.new_page()
    other.goto(base_url)
    other.wait_for_selector("#nav button", state="attached")
    other.locator('[data-action="more"]:visible, [data-action="backup"]:visible').first.click()
    if not other.locator("#globalImportFile").count():
        act(other, "backup")
    for first in (True, False):
        other.set_input_files("#globalImportFile", str(file))
        summary = other.locator("#globalPreviewSummary")
        summary.wait_for()
        text = summary.inner_text()
        assert "Nothing you have here is erased or replaced." in text
        assert ("(Finance 2" in text and "This file adds" in text) if first else "Everything in this file is already on this device." in text, text
        assert ("0 duplicates" if first else "2 duplicates") in other.inner_text("#globalPreviewBox") and "00 duplicates" not in other.inner_text("#globalPreviewBox")
        assert other.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if first:
            other.locator("#globalPreviewBox").screenshot(path=str(tmp_path / "before.png"))
        act(other, "global-import-confirm")
        done = other.locator("#globalOutcomeSummary")
        done.wait_for()
        assert ("now on this device (Finance 2" if first else "already on this device") in done.inner_text(), done.inner_text()
        if first:
            other.locator("#globalOutcome").screenshot(path=str(tmp_path / "after.png"))
    context.close()
