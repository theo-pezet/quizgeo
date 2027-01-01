"""The passport dates what was practised and leads back to what is not complete yet."""
import re

from conftest import act
from test_lessons import fill_expected

DATE = r"Last practised \d{1,2} \w{3,4} \d{4}"


def test_a_wrong_answer_leads_back_to_its_exercise_until_it_is_right(page):
    p = page
    p.set_viewport_size({"width": 390, "height": 844})
    act(p, "l-lesson-math.ratios")
    act(p, "l-tab-practice")
    act(p, "l-item-math.ratios|share")
    fill_expected(p, "ex:math.ratios/share", wrong=True)
    p.click("#item button.primary")
    p.locator("#review").wait_for()
    p.locator('#tabbar [data-nav="passport"]').click()
    again = p.locator("#passportRework")
    again.wait_for()
    assert again.locator("button").count() == 1 and "Fractions and ratios" in again.inner_text()
    row = p.locator('#passport-finance tr[data-practised="true"]:not([data-group])').first.inner_text()
    assert "Not solved yet" in row and re.search(DATE, row), row
    cell = p.locator('#passport-finance tr[data-practised="true"] td[data-label="Best evidence"]').first
    assert cell.locator("> *").count() == 1, "the date stays in the column of the evidence"
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    again.locator("button").click()
    # The correction is shown first, with a new case one button away.
    p.locator("#review").wait_for()
    act(p, "l-next-math.ratios|share")
    fill_expected(p, "ex:math.ratios/share")
    p.click("#item button.primary")
    p.locator("#review").wait_for()
    p.locator('#tabbar [data-nav="passport"]').click()
    p.locator("#passportSummary").wait_for()
    assert p.locator("#passportRework").count() == 0
    assert p.errors == []


def test_an_old_quick_check_leads_to_the_quick_check_of_today(page):
    """Older versions named one question ("check-<id>"); passing the quick check settles it."""
    p = page
    p.evaluate("""async () => {
        const { load, beginItem, submitItem, slotOf } = await import("./progress.mjs");
        const { lessonById } = await import("./content/index.mjs");
        const check = lessonById["math.ratios"].checks[0];
        const s = load({}).state;
        beginItem(s, "math.ratios", "check-" + check.id);
        const slot = slotOf("math.ratios", "check-" + check.id);
        const right = s.pending[slot].snapshot.fields[0].expected;
        submitItem(s, slot, { choice: String(right ? 0 : 1) });
        localStorage.setItem("skilltrail.academy.finance.v3", JSON.stringify(s));
    }""")
    p.reload()
    p.locator('#nav [data-nav="passport"]').click()
    again = p.locator("#passportRework button")
    again.wait_for()
    assert again.get_attribute("data-action") == "l-item-math.ratios|check"
