"""What a screen reader and a keyboard meet on a page: titles in order, and no text out of reach."""
from conftest import act
from phone import unfold_and_click
from test_lessons import open_lesson
from test_python import origins, page as python_page, pybrowser, wait_until  # noqa: F401

LEVELS = "[...document.querySelectorAll('#main h1, #main h2, #main h3, #main h4')].filter((e) => e.checkVisibility()).map((e) => +e.tagName[1])"
SCROLLS = "(e) => e.tagName === 'PRE' && e.scrollWidth > e.clientWidth + 2"


def test_no_title_level_is_skipped_in_practice(page):
    open_lesson(page, "acquisition", "acq.resale")
    act(page, "l-tab-practice")
    levels = page.evaluate(LEVELS)
    assert levels[0] == 1 and all(b <= a + 1 for a, b in zip(levels, levels[1:])), levels


def test_a_long_line_of_code_is_read_with_the_keyboard(python_page):  # noqa: F811
    p = python_page
    p.set_viewport_size({"width": 390, "height": 844})
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    unfold_and_click(p, "py-open-py9.stat-spread")
    wait_until(p, "!!document.getElementById('pyStatus')", 60000)
    p.evaluate("document.querySelectorAll('#main details').forEach((d) => { d.open = true; })")
    assert p.evaluate(f"[...document.querySelectorAll('#main pre')].some({SCROLLS})"), "the page has a line wider than a phone"
    p.evaluate("document.querySelector('#main h1').focus()")
    for _ in range(60):
        p.keyboard.press("Tab")
        if p.evaluate(f"({SCROLLS})(document.activeElement)"):
            break
    assert p.evaluate(f"({SCROLLS})(document.activeElement)"), "Tab never stops on the code"
    p.keyboard.press("ArrowRight")
    wait_until(p, "document.activeElement.scrollLeft > 0")


def test_an_opener_is_tall_enough_to_be_clicked(page):
    act(page, "book")
    heights = page.evaluate("[...document.querySelectorAll('#main summary')].filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect().height)")
    assert heights and min(heights) >= 24, min(heights)


def test_a_version_of_the_code_is_dated_by_the_clock_of_the_learner(pybrowser, origins):  # noqa: F811
    context = pybrowser.new_context(timezone_id="Asia/Tokyo")
    p = context.new_page()
    p.set_default_timeout(20000)
    p.goto(origins[0], timeout=40000)
    shown = p.evaluate("import('/ui-kit.mjs').then((m) => m.longTime('2027-01-01T23:30:00.000Z'))")
    assert shown.startswith("2 Jan 2027") and shown.endswith("08:30"), shown
    context.close()


def test_the_bar_at_the_bottom_never_hides_the_button_in_use(page):
    page.set_viewport_size({"width": 390, "height": 600})
    act(page, "lab")
    act(page, "lab-0")
    page.evaluate("document.querySelector('#main h1').focus()")
    hidden, stops = [], 0
    for _ in range(40):
        page.keyboard.press("Tab")
        page.wait_for_timeout(100)  # WebKit scrolls at its next drawing
        place = page.evaluate("""() => { const e = document.activeElement, r = e.getBoundingClientRect(), bar = document.getElementById('tabbar').getBoundingClientRect();
          return e.closest('#main') && r.height < 400 ? [e.innerText.slice(0, 40), Math.round(r.bottom - bar.top)] : null; }""")
        if place:
            stops += 1
            if place[1] > 0:
                hidden.append(place)
    assert stops > 8
    assert hidden == []
