"""The Monday report, from the raw export to the message."""
from conftest import act, saved


def fill(page, item):
    answers = page.evaluate("(id) => import('/content/mission-monday.mjs').then((m) => m.SOLUTIONS[id])", item)
    for key, formula in answers.items():
        page.fill(f'#item input[name="{key}"]', formula)


def test_the_report_from_the_export_to_the_message(page):
    page.locator('#nav [data-nav="missions"]').click()
    act(page, "l-lesson-mission.monday")
    assert "+107%" in page.locator("#main").inner_text()
    for item in ("clean", "weeks", "channels"):
        act(page, f"l-item-mission.monday|{item}")
        fill(page, item)
        page.click("#item button.primary")
        text = page.locator("#review").inner_text()
        assert "incorrect" not in text and "undefined" not in text and "NaN" not in text, text
    act(page, "l-item-mission.monday|read")
    for key, value in (("small", "400"), ("change", "-34.43"), ("share", "50")):
        page.fill(f'#item input[name="{key}"]', value)
    page.locator("#item input[type=radio]").nth(2).check()
    page.click("#item button.primary")
    results = [a for a in saved(page)["attempts"] if a["lessonId"] == "mission.monday"]
    assert len(results) == 4 and all(set(a["results"].values()) == {"correct"} for a in results)
    act(page, "l-item-mission.monday|recommend")
    assert "4/4" in page.locator("aside").inner_text()
    figures = page.locator("#missionFigures").inner_text() if page.locator("#missionFigures").count() else ""
    assert "46146" not in figures
    assert page.errors == []


def test_on_a_phone_the_sheet_stays_in_the_page_and_a_repeated_order_is_named(page):
    act(page, "mission")
    act(page, "l-lesson-mission.monday")
    act(page, "l-item-mission.monday|clean")
    page.set_viewport_size({"width": 390, "height": 844})
    fill(page, "clean")
    for r in range(2, 18):
        page.fill(f'#item input[name="G{r}"]', f'=IF(D{r}="paid",E{r},0)')
    page.click("#item button.primary")
    review = page.locator("#review")
    assert "twice counts twice" in review.inner_text()
    # What to repair comes first; the right cells are folded.
    assert review.locator("summary").all_inner_texts()[-1].endswith("right cells")
    assert "in small letters" not in review.inner_text()
    review.locator("summary").last.click()
    assert "in small letters" in review.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
