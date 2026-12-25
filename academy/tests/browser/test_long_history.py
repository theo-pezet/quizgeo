"""After months of practice the Passport stays short: latest results first, the rest folded."""
from conftest import act
from test_lessons import fill_expected, open_lesson

SLOT = "ex:math.percentages/percent-of"
KEY = "skilltrail.academy.finance.v3"


def test_old_results_are_folded(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    fill_expected(page, SLOT)
    page.click("#item button.primary")
    page.wait_for_function("(key) => JSON.parse(localStorage.getItem(key))?.attempts?.length === 1", arg=KEY)
    # The page reads the store again when it opens: copy the result 30 times there.
    page.evaluate(
        """(key) => { const s = JSON.parse(localStorage.getItem(key)); const [a] = s.attempts;
        for (let i = 1; i <= 30; i += 1) s.attempts.push({ ...a, id: `${a.id}-${i}` });
        localStorage.setItem(key, JSON.stringify(s)); }""",
        KEY,
    )
    page.reload()
    page.wait_for_selector("#nav button", state="attached")
    act(page, "skill")
    older = page.locator("#olderPractice")
    assert "11 older results" in older.inner_text()
    lines = page.locator("#olderPractice p")
    assert lines.count() == 11 and not lines.first.is_visible()
    older.locator("summary").click()
    assert lines.last.is_visible() and "Percentages" in lines.last.inner_text()
