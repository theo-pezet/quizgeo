"""“From a question to a number”: the learner chooses the measure, then reads
why a wrong one answers another question. On a phone, no figure is cut in two."""
from conftest import act, saved
from test_lessons import fill_expected, open_lesson

LESSON = "exec.question"
CUT = """() => { const cut = []; for (const cell of document.querySelectorAll(".datatable td, .datatable th")) {
  const text = cell.firstChild, range = document.createRange();
  for (const word of text.textContent.matchAll(/\\S+/g)) { range.setStart(text, word.index); range.setEnd(text, word.index + word[0].length); if (range.getClientRects().length > 1) cut.push(word[0]); } }
  return cut; }"""


def _open(page, item):
    open_lesson(page, "executive", LESSON)
    act(page, "l-tab-practice")
    act(page, f"l-item-{LESSON}|{item}")


def test_the_three_levels_are_solved(page):
    for item, fields in (("which", 2), ("asked", 1), ("three", 3)):
        _open(page, item)
        fill_expected(page, f"ex:{LESSON}/{item}")
        page.click("#item button.primary")
        assert f"{fields}/{fields} correct" in page.locator("#review").inner_text()
    assert len(saved(page)["attempts"]) == 3
    assert page.errors == []


def test_a_wrong_measure_says_which_question_it_answers(page):
    _open(page, "which")
    fields = saved(page)["pending"][f"ex:{LESSON}/which"]["snapshot"]["fields"]
    fill_expected(page, f"ex:{LESSON}/which")
    wrong = (fields[0]["expected"] + 1) % 4
    page.locator(f'#item input[name="choice"][value="{wrong}"]').check()
    page.click("#item button.primary")
    review = page.locator("#review").inner_text()
    assert "1/2 correct" in review and ("It answers" in review or "about something else" in review or "speaks about visits" in review)
    assert page.errors == []


def test_no_figure_is_cut_on_a_phone(page):
    _open(page, "three")
    for width in (390, 320):
        page.set_viewport_size({"width": width, "height": 844})
        assert page.locator(".datatable tbody tr").count() == 17
        assert page.evaluate(CUT) == []
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
