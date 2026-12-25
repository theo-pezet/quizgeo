"""Two tabs: only one saves, and the learner can choose which one."""

from conftest import act, saved
from test_lessons import fill_expected, open_lesson

SLOT = "ex:math.percentages/percent-of"


def second(context, base_url):
    page = context.new_page()
    page.set_default_timeout(8000)
    page.set_viewport_size({"width": 390, "height": 844})
    page.goto(base_url)
    page.locator("#warning", has_text="Another tab is active").wait_for()
    return page


def practise(page):
    open_lesson(page, "math", "math.percentages")
    act(page, "l-tab-practice")


def writable(page):
    page.wait_for_selector("#saveIndicator[data-save-state=saved]", state="attached")
    assert page.inner_text("#warning").strip() == ""


def test_the_new_tab_takes_over_and_the_old_one_stops_saving(page, context, base_url):
    practise(page)
    fill_expected(page, SLOT)
    page.click("#item button.primary")
    before = len(saved(page)["attempts"])
    assert before == 1
    other = second(context, base_url)
    assert "locks" not in other.inner_text("#warning")
    assert other.evaluate("document.documentElement.scrollWidth <= innerWidth")
    other.get_by_role("button", name="Use this tab").click()
    writable(other)
    page.locator("#warning", has_text="Another tab is active").wait_for()
    assert page.evaluate("document.querySelector('#saveIndicator').dataset.saveState") == "readonly"
    assert len(saved(other)["attempts"]) == before
    # And back again.
    page.get_by_role("button", name="Use this tab").click()
    writable(page)
    other.locator("#warning", has_text="Another tab is active").wait_for()


def test_an_answer_not_checked_is_never_dropped_silently(page, context, base_url):
    practise(page)
    page.locator("#item input:visible").first.fill("12")
    other = second(context, base_url)
    other.get_by_role("button", name="Use this tab").click()
    other.locator("#warning", has_text="not saved, such as an answer").wait_for()
    assert page.locator("#item input:visible").first.input_value() == "12", "the other tab is untouched"
    other.get_by_role("button", name="Use this tab anyway").click()
    writable(other)


def test_the_tab_that_asks_goes_before_one_that_only_waits(page, context, base_url):
    waiting = second(context, base_url)
    asking = second(context, base_url)
    asking.get_by_role("button", name="Use this tab").click()
    writable(asking)
    assert "Another tab is active" in waiting.inner_text("#warning")
    asking.close()
    # Either of the two waiting tabs may get the lock.
    resume = '[data-action="resume-writing"]'
    for _ in range(80):
        holder = next((tab for tab in (waiting, page) if tab.locator(resume).is_visible()), None)
        if holder:
            break
        page.wait_for_timeout(100)
    assert holder, "one of the waiting tabs is offered to save"
    other = page if holder is waiting else waiting
    assert not other.locator(resume).is_visible()
    # Holding the lock without writing: it still lets the tab that asks pass.
    other.get_by_role("button", name="Use this tab").click()
    writable(other)


def test_a_tab_that_does_not_answer_is_said_so(page, context, base_url):
    page.evaluate("window.BroadcastChannel.prototype.postMessage = () => {}")
    other = second(context, base_url)
    other.evaluate("window.BroadcastChannel.prototype.postMessage = () => {}")
    other.get_by_role("button", name="Use this tab").click()
    other.locator("#warning", has_text="did not answer. Close it").wait_for()
    page.close()
    other.locator('[data-action="resume-writing"]').wait_for()
