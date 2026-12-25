"""After a success, Today offers what comes next, not only the exercise already done."""
import re

from conftest import act
from test_lessons import fill_expected, open_lesson


def test_today_offers_the_next_exercise_after_a_success(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    page.locator("#item button.primary").wait_for()
    act(page, "home")
    assert not page.locator("#today-resume .next-step").count(), "nothing is done yet"
    page.locator("#today-resume .btn.primary").click()
    fill_expected(page, "ex:math.percentages/percent-of")
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    act(page, "home")
    following = page.locator("#today-resume .next-step")
    assert re.match(r"Next: .+ →", following.inner_text())
    colour = "e => getComputedStyle(e).backgroundColor"
    assert following.evaluate(colour) != page.locator("#today-resume .btn.primary").evaluate(colour), "only one button leads"
    following.click()
    page.locator("#item").wait_for()
    assert page.locator('[aria-label="Exercise"] [aria-pressed="true"]').inner_text() != page.locator('[aria-label="Exercise"] button').first.inner_text()


def test_the_formula_of_the_day_comes_from_practised_work_and_counts_as_help(page):
    assert not page.locator("#formulaOfTheDay").count(), "nothing practised yet: a first formula is offered"
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    fill_expected(page, "ex:math.percentages/percent-of")
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    act(page, "home")
    assert "Percentages" in page.inner_text("#formulaOfTheDay")
    formula = page.locator("#formulaOfTheDay ~ details")
    assert "base × rate" not in page.locator(".featurevisual").inner_text(), "hidden until asked for"
    formula.locator("summary").click()
    assert "base × rate" in formula.inner_text()
    labels = page.evaluate("JSON.parse(localStorage.getItem('skilltrail.academy.finance.v3')).helpEvents.map((e) => e.label)")
    assert "Percentages formula" in labels


def test_each_pace_opens_real_work_once_a_lesson_is_practised(page):
    title = page.locator(".featurecopy h2")
    assert title.inner_text() == "Understand customer acquisition cost"
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")
    fill_expected(page, "ex:math.percentages/percent-of")
    page.click("#item button.primary")
    page.locator("#review").wait_for()
    for pace, wanted in (("0", "h1"), ("1", "#item"), ("2", "h1")):
        act(page, "home")
        act(page, "session-" + pace)
        name = title.inner_text()
        assert "acquisition cost" not in name
        page.locator(".featurecopy .btn").click()
        page.locator("#main " + wanted).first.wait_for()
        assert name in page.inner_text("#main")
    assert page.errors == []
