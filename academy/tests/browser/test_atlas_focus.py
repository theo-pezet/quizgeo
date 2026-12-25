"""Academy follows the rules it teaches in Module 10: a key press never makes a
keyboard user lose their place.
"""
import pytest

from conftest import act
from test_atlas_forms import open_item, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401

FOCUS = "(() => { const e = document.activeElement; return !e || e === document.body ? 'lost' : e.id || e.textContent.trim(); })()"


def enter(p, selector):
    p.locator(selector).first.focus()
    p.keyboard.press("Enter")


def open_lesson(p):
    open_atlas(p)
    p.locator("[data-action^='atlas-lesson-open-']").first.click()
    p.wait_for_selector("#lessonRun:not([disabled])")


@pytest.mark.parametrize("kind", ["forms", "lesson"])
def test_run_test_and_help_keep_the_place(jspage, kind):  # noqa: F811
    p = jspage
    if kind == "forms":
        open_item(p, "access-questions")
        write(p, solution(p, "access-questions"))
    else:
        open_lesson(p)
    for button in ("Run", "Test"):
        enter(p, f"#{kind}{button}")
        wait_until(p, f"!document.querySelector('#{kind}Run').disabled && document.querySelector('#{kind}Stop').disabled && {FOCUS} === '{kind}{button}'")
    action = "atlas-forms" if kind == "forms" else "atlas-lesson"
    enter(p, f"[data-action='{action}-hint']")
    wait_until(p, f"document.activeElement === document.querySelector('#{kind}Help .forms-hints li:last-child')")
    enter(p, f"[data-action='{action}-hint']")
    wait_until(p, f"document.querySelectorAll('#{kind}Help .forms-hints li').length === 2 && document.activeElement === document.querySelector('#{kind}Help .forms-hints li:last-child')")
    enter(p, f"[data-action='{action}-solution']")
    wait_until(p, f"{FOCUS} === 'One solution'")
    assert p.errors == []


def test_help_never_takes_the_focus_from_the_code(jspage):  # noqa: F811
    p = jspage
    open_item(p, "access-questions")
    p.locator("#formsCode").focus()
    p.evaluate("document.querySelector(\"[data-action='atlas-forms-hint']\").click()")
    p.wait_for_selector("#formsHelp .forms-hints li")
    assert p.evaluate(FOCUS) == "formsCode"


@pytest.mark.parametrize("action, title", [("py-projects", "Your projects"), ("l-item-mission.delivery|recommend", "The delivery question")])
def test_a_new_page_always_gives_the_focus_to_something(jspage, action, title):  # noqa: F811
    p = jspage
    act(p, "mission")
    enter(p, f"[data-action='{action}']:visible")
    wait_until(p, f"{FOCUS} === {title!r}")
