"""What a screen reader says: the figures of a sheet, and what a slider changes."""
from conftest import act
from test_lessons import open_lesson


def test_a_cell_says_its_reference_and_what_it_holds(page):
    open_lesson(page, "business", "fin.sheet")
    act(page, "l-tab-practice")
    cells = page.locator("table.sheet td:not(.answer)")
    shown = [t.strip() for t in cells.all_inner_texts()]
    names = [b.aria_snapshot() for b in cells.locator("button").all()]
    assert any(shown) and len(names) == len(shown)
    for text, name in zip(shown, names):
        assert (text or "empty") in name.replace("\\", ""), name
        assert "insert" in name, name


def test_each_slider_says_what_it_changes(page):
    open_lesson(page, "customer", "cust.ltv")
    labels = page.locator("#demo label > span").evaluate_all("(all) => all.map((s) => s.firstChild.textContent.trim())")
    assert labels
    for label in labels:
        assert page.get_by_role("slider", name=label, exact=True).count() == 1, label
