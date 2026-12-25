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
