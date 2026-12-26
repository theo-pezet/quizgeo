"""Reading questions, version 2 (D-048): answered on the page."""

from phone import unfold_and_click
from test_python import act, origins, page, pybrowser, saved  # noqa: F401


def _open(page, ex_id):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    unfold_and_click(page, "py-open-" + ex_id)


def test_right_answers_are_accepted_wherever_they_are(page):
    _open(page, "py5.review-dashboard")
    right = page.evaluate(
        "import('/python/content/index.mjs').then(m => m.exerciseById['py5.review-dashboard'].questions.map(q => [q.id, q.answer]))"
    )
    assert len({place for _, place in right}) > 1
    for qid, place in right:
        page.locator(f'#pyQuestions input[name="{qid}"][value="{place}"]').check()
    act(page, "py-answer-py5.review-dashboard")
    assert f"{len(right)} / {len(right)} right" in page.inner_text("#pyStatus")
    assert page.inner_text("#pyQuestions").count("✓ Right.") == len(right)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    doc = saved(page, lambda s: s["attempts"])
    assert doc["attempts"][-1]["evaluationRef"] == "py5.review-dashboard@2"
    assert page.errors == []


def test_reading_exercise_on_a_phone(page):
    """The page speaks about questions, not code; nothing shows “undefined”."""
    page.set_viewport_size({"width": 390, "height": 844})
    _open(page, "py2.traceback-chain")
    tabs = page.locator(".ws-panes [role=tab]").all_inner_texts()
    assert tabs == ["Task", "Questions", "Result"]
    assert page.get_by_text("See the tests").count() == 0
    act(page, "py-pane-main")
    page.locator('#pyQuestions input[name="q_where"][value="0"]').check()

    act(page, "py-answer-py2.traceback-chain")
    message = page.locator("#pyAnswerMsg")
    assert message.is_visible() and "Still open: 2, 3" in message.inner_text()
    assert page.evaluate("document.activeElement.name") == "q_what"

    act(page, "py-pane-brief")
    act(page, "py-hint-py2.traceback-chain")
    assert page.locator('#pyQuestions input[name="q_where"][value="0"]').is_checked(), "a hint keeps the answers"
    act(page, "py-solution-py2.traceback-chain")
    solution = page.locator(".pysolution")
    assert "conv is None" in solution.inner_text() and solution.locator("li").count() == 3
    assert "undefined" not in page.locator("#pyWorkspace").text_content()
    assert page.errors == []


BROKEN = """() => [...document.querySelectorAll("#main *")]
  .filter((e) => !e.children.length && /^(undefined|null|NaN|\\[object .*\\])$/.test(e.textContent.trim()) && !e.closest("code"))
  .map((e) => e.outerHTML.slice(0, 80))"""


def test_every_exercise_page_is_complete_with_its_hints_and_solution(page):
    """Every activity, all help open, at phone width: no hole in the text, no page wider than the screen."""
    click = lambda name: page.evaluate("a => document.querySelector(`[data-action=\"${a}\"]`).click()", name)
    page.set_viewport_size({"width": 390, "height": 844})
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    ids = page.evaluate("import('/python/content/index.mjs').then(m => m.EXERCISES.map(e => e.id))")
    assert len(ids) > 90
    for ex_id in ids:
        if not page.locator(f'[data-action="py-open-{ex_id}"]').count():
            click("py-home")
        click("py-open-" + ex_id)
        for _ in range(3):
            click("py-hint-" + ex_id)
        click("py-solution-" + ex_id)
        assert page.locator(".pyhints li").count() == 3, ex_id
        assert page.locator(".pysolution").text_content().strip(), ex_id
        assert page.evaluate(BROKEN) == [], ex_id
        for pane in ("brief", "main", "out"):
            click("py-pane-" + pane)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), f"{ex_id} {pane}"
    assert page.errors == []


def test_a_wrong_choice_says_why_it_is_wrong(page):
    page.set_viewport_size({"width": 390, "height": 844})
    _open(page, "py3.pd-predict")
    act(page, "py-pane-main")
    fields = page.locator("#pyQuestions fieldset")
    for i in range(fields.count()):
        fields.nth(i).locator("input").nth(0).check()
    act(page, "py-answer-py3.pd-predict")
    first = fields.nth(0).locator("p").all_inner_texts()
    assert first[0].startswith("✗ Not quite. That would count the missing amount as 0.") and first[1].startswith("mean() skips NaN")
    assert fields.nth(1).locator("p").all_inner_texts()[0].startswith("✓ Right.") and fields.nth(1).locator("p").count() == 1
    assert page.evaluate("document.documentElement.scrollWidth") <= 390


def test_right_answers_read_in_the_correction_count_with_help(page):
    _open(page, "py9.fix-read")
    right = page.evaluate("import('/python/content/index.mjs').then(m => m.exerciseById['py9.fix-read'].questions.map(q => [q.id, q.answer]))")
    for qid, place in right:
        page.locator(f'#pyQuestions input[name="{qid}"][value="{(place + 1) % 4}"]').check()
    act(page, "py-answer-py9.fix-read")
    for qid, place in right:
        page.locator(f'#pyQuestions input[name="{qid}"][value="{place}"]').check()
    act(page, "py-answer-py9.fix-read")
    assert "Passed after reading the correction. From " in page.inner_text("#pyTests")
    act(page, "skill")
    text = page.inner_text("#pyPassport")
    assert "Shown with help" in text and "Shown on your own" not in text and "questions v1" in text
    assert page.errors == []


def test_an_option_with_code_reads_as_one_sentence(page):
    """The option is one block: a file name does not leave for a column of its own."""
    page.set_viewport_size({"width": 390, "height": 844})
    _open(page, "py9.file-computer")
    act(page, "py-pane-main")
    label = page.locator('#pyQuestions label', has_text="has a mistake in its first line")
    assert label.locator("code").count() == 1
    assert label.evaluate("l => [...l.children].map(c => c.tagName).join()") == "INPUT,SPAN"
    assert label.locator("code").evaluate("c => c.getClientRects().length") == 1
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
