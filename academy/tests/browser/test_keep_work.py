"""A learner who never saved a copy is told once there is work to lose, and
can ask the browser not to delete it. The browser's answer is simulated."""
import pytest

from conftest import act

FINANCE = "skilltrail.academy.finance.v3"
ANSWER = """([kept, agrees]) => { Object.defineProperty(navigator, "storage", { configurable: true, value: { persisted: async () => kept, persist: async () => { window.asked = (window.asked || 0) + 1; return agrees; } } }); }"""


def practise(page, times):
    """Real saved answers, repeated under new ids."""
    page.evaluate(
        """async ([key, times]) => {
          const P = await import("/progress.mjs");
          const s = P.load({}).state;
          P.begin(s, "train");
          P.submit(s, "train", { paidMediaCAC: "1" });
          const one = s.attempts[0];
          while (s.attempts.length < times) s.attempts.push({ ...structuredClone(one), id: "again-" + s.attempts.length });
          localStorage.setItem(key, JSON.stringify(s));
        }""",
        [FINANCE, times],
    )
    page.reload()
    page.wait_for_selector("#today[data-today-loaded='true']")


def open_backup(page):
    if not page.locator("[data-action='backup']:visible").count():
        act(page, "more")
    act(page, "backup")


def test_first_backup_is_suggested_until_one_is_saved(page):
    page.set_viewport_size({"width": 390, "height": 844})
    practise(page, 9)
    assert page.locator("#todayFirstBackup").count() == 0
    practise(page, 10)
    notice = page.locator("#todayFirstBackup")
    assert "not saved a copy yet" in notice.inner_text()
    notice.locator("button").click()
    with page.expect_download():
        page.click("#exportPanel [data-action='global-export']")
    page.reload()
    page.wait_for_selector("#today[data-today-loaded='true']")
    assert page.locator("#todayFirstBackup").count() == 0


@pytest.mark.parametrize("agrees,text", [(True, "agreed not to delete"), (False, "did not agree")])
def test_the_browser_can_be_asked_to_keep_the_work(page, agrees, text):
    page.evaluate(ANSWER, [False, agrees])
    page.set_viewport_size({"width": 390, "height": 844})
    open_backup(page)
    page.wait_for_selector("#keepWork button")
    assert page.evaluate("window.asked") is None, "never asked before the learner chooses to"
    page.click("#keepWork button")
    page.wait_for_function("t => document.querySelector('#keepWork').innerText.includes(t)", arg=text)
    assert page.locator("#keepWork button").count() == 0
    assert page.evaluate("document.activeElement.id") == "keepWork"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def test_an_agreement_already_given_is_shown(page):
    page.evaluate(ANSWER, [True, True])
    open_backup(page)
    page.wait_for_selector("#keepWork p")
    assert "agreed not to delete" in page.inner_text("#keepWork")


def test_a_late_answer_leaves_the_chosen_file_alone(page):
    page.evaluate("""() => Object.defineProperty(navigator, "storage", { configurable: true, value: { persisted: () => new Promise((r) => { window.answer = r; }), persist: async () => true } })""")
    open_backup(page)
    page.wait_for_selector("#globalImportFile", state="attached")
    page.evaluate("window.input = document.querySelector('#globalImportFile')")
    page.evaluate("window.answer(false)")
    page.wait_for_selector("#keepWork button")
    assert page.evaluate("window.input === document.querySelector('#globalImportFile')")


PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
COMPUTER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


@pytest.mark.parametrize("agent, said", [(PHONE, True), (COMPUTER, False)])
def test_an_iphone_learner_knows_about_the_seven_days(browser, base_url, agent, said):
    context = browser.new_context(user_agent=agent, viewport={"width": 390, "height": 844})
    page = context.new_page()
    page.set_default_timeout(10000)
    page.goto(base_url)
    page.wait_for_selector("#nav button", state="attached")
    practise(page, 10)
    assert ("seven days" in page.inner_text("#todayFirstBackup")) == said
    act(page, "backup")
    page.wait_for_selector("#exportPanel")
    assert (page.locator("#weekNotice").count() == 1) == said
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    context.close()
