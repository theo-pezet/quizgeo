"""The passport of Finance: one skill, one row, and words instead of codes."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson


def test_one_skill_is_counted_once_and_named_in_words(page):
    open_lesson(page, "business", "fin.gross-profit")
    act(page, "l-tab-practice")
    slot = [k for k in saved(page)["pending"] if k.startswith("ex:fin.gross-profit/")][-1]
    fill_expected(page, slot)
    page.click("#item button.primary")
    page.locator('#nav [data-nav="passport"]').click()
    finance = page.locator("#passport-finance")
    # The first paid order of CAC uses the same skill: it used to have a second row.
    practised = finance.locator('tr[data-practised="true"]:not([data-group]) th').all_inner_texts()
    assert len(practised) == len({t.split("\n")[0] for t in practised}) == 1, practised
    assert "1 skill practised" in page.locator("#passportSummary").inner_text()
    page.check("#passportAll")
    names = finance.locator("tbody tr:not([data-group]) th").all_inner_texts()
    assert len(names) > 200 and len(names) == len(set(names))
    history = page.locator(".panel", has=page.get_by_role("heading", name="Practice history")).inner_text()
    assert "Gross profit · Revenue − COGS · 1/1" in history and "@" not in history
