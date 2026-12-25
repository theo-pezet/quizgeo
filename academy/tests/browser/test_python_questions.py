"""Reading questions, version 2 (D-048): answered on the page."""

from test_python import act, origins, page, pybrowser, saved  # noqa: F401


def _open(page, ex_id):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-open-" + ex_id)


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
