"""ATLAS Module 12 (Git) in a real page. The commands are played in memory:
no JavaScript engine is needed, and nothing is asked from the network."""
import pytest

from conftest import act
from phone import open_item_on_phone
from test_atlas_forms import open_item, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["first", "staging", "read", "undo", "ignore", "branches", "conflict", "share", "back", "week", "lost", "computer"]
FITS = "document.documentElement.scrollWidth <= innerWidth"


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_fits_a_phone(jspage, name):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 320, "height": 800})
    open_item_on_phone(p, "git-" + name)
    run_tests(p)
    assert p.locator("#formsVerdict", has_text="All checks passed.").count() == 0
    assert p.evaluate(FITS)
    write(p, solution(p, "git-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.evaluate(FITS)
    assert p.errors == []


def test_the_enter_key_plays_the_commands(jspage):  # noqa: F811
    p = jspage
    open_item(p, "git-first")
    terminal = p.locator("#gitTerminal")
    assert "not a git repository" in terminal.inner_text()
    p.fill("#formsCode", "")
    p.locator("#formsCode").press_sequentially("git init")
    assert "Initialized" not in terminal.inner_text()
    p.keyboard.press("Enter")
    terminal.locator("text=Initialized empty Git repository").wait_for()
    p.keyboard.type("git add .\ngit commit -m 'Add <b>two</b> pages'\n")
    p.locator("#gitCommits li", has_text="Add <b>two</b> pages").wait_for()
    assert p.locator("#gitCommits b").count() == 0
    assert p.locator("#gitFolder li", has_text="hours.txt").inner_text().split() == ["hours.txt", "saved"]
    # The last answer is in sight, and the terminal can be read with the keyboard.
    assert terminal.evaluate("(t) => t.scrollTop + t.clientHeight >= t.scrollHeight - 2")
    assert terminal.get_attribute("tabindex") == "0"
    # A wrong command is a red line with its reason, never a broken page.
    p.keyboard.type("git comit")
    p.keyboard.press("Control+Enter")
    p.locator("#gitTerminal .refused", has_text="Did you mean git commit?").wait_for()
    assert p.errors == []


def test_saved_work_help_place_and_passport(jspage):  # noqa: F811
    p = jspage
    asked = []
    open_item(p, "git-undo")
    p.on("request", lambda r: asked.append(r.url))
    p.click("[data-action='atlas-forms-hint']")
    p.locator("#formsHelp .forms-hints li").wait_for()
    write(p, solution(p, "git-undo"))
    p.click("#formsTest")
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert asked == [], "playing Git commands asks nothing from the network"
    p.reload()
    open_atlas(p)
    entry = p.locator("[data-atlas-module='atlas.module-12']")
    assert "1 of 12 passed" in entry.inner_text()
    order = p.locator("[data-atlas-module]").evaluate_all("(l) => l.map((e) => e.dataset.atlasModule)")
    assert order[-2:] == ["atlas.module-11", "atlas.module-12"]
    p.click("[data-action='atlas-forms-open-atlas.forms-git-undo']")
    assert "git restore about.html" in p.input_value("#formsCode")
    p.locator("#gitCommits li", has_text="Lower the price of the oak lamp").wait_for()
    act(p, "skill")
    row = p.locator("#module12Passport [data-forms-skill='web.git-undo.apply']")
    assert "With guidance" in row.inner_text()
    assert p.errors == []


def test_the_words_of_git_lead_to_the_new_computer(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 1200, "height": 900})
    for words, found in (("git config", "A new computer"), ("please tell me who you are", "A new computer"), ("divergent branches", "A new computer"), ("hosting", "It worked on my computer"), ("lead form", "The page that asks for a quote")):
        p.click("#globalSearchBtn")
        p.fill("#globalSearchInput", words)
        p.locator("#globalSearchResults", has_text=found).wait_for()
        p.keyboard.press("Escape")
    assert p.errors == []
