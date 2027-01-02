"""The short answer of an import adds up, with the settings of the file too."""
import re

from conftest import act
from test_lessons import fill_expected, open_lesson

SLOT = "ex:math.percentages/percent-of"


def adds_up(text):
    total = int(re.search(r"(\d+) items?", text).group(1))
    return total == sum(int(n) for n in re.findall(r"[A-Za-z]+ (\d+)[,)]", text[text.index("("):])), text


def test_the_items_of_an_import_add_up(page, base_url, browser, tmp_path):
    page.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'dark')")
    page.reload()
    page.wait_for_selector("#nav button")
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    fill_expected(page, SLOT)
    page.click("#item button.primary")
    act(page, "backup")
    with page.expect_download() as download:
        act(page, "global-export")
    file = tmp_path / "work.json"
    download.value.save_as(file)
    context = browser.new_context()
    other = context.new_page()
    other.goto(base_url)
    other.wait_for_selector("#nav button")
    act(other, "backup")
    other.set_input_files("#globalImportFile", str(file))
    other.locator("#globalPreviewSummary").wait_for()
    before = other.inner_text("#globalPreviewSummary")
    assert "Settings 1" in before, before
    ok, said = adds_up(before.split(".")[0])
    assert ok, said
    act(other, "global-import-confirm")
    other.locator("#globalOutcomeSummary").wait_for()
    after = other.inner_text("#globalOutcomeSummary")
    ok, said = adds_up(after.split(".")[0])
    assert ok and "Settings 1" in after, after
    context.close()
