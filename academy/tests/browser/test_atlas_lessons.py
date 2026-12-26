"""ATLAS Modules 2 and 3, one page per exercise, with the real isolated Runner.

Same records as the diagnostic JavaScript workspace (test_atlas_js.py): these
tests read what is really in IndexedDB and open the same work in both places.
"""
import pytest

from conftest import act
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas, wait_until  # noqa: F401
from test_atlas_js import atlas_db_state, open_js_workspace, select_activity  # noqa: F401

MODULE2 = ["variables-types", "operators-metrics", "conditions", "functions", "arrays-objects", "debugging", "order-engine"]
MODULE3 = ["dom-selecting", "dom-updating", "dom-classes", "dom-events", "dom-state", "dom-debugging", "dom-interactive-cart"]
PREVIEW = "#lessonPreview "


def item_of(p, name):
    return p.evaluate("async (id) => { const e = (await import('/atlas/js-lessons.mjs')).getLesson(id).item; return { solution: e.solutionCode, starter: e.starterCode, title: e.title }; }", f"atlas.js-{name}")


def open_lesson(p, name):
    open_atlas(p)
    p.locator(f"[data-action='atlas-lesson-open-atlas.js-{name}']").click()
    p.wait_for_selector(f"[data-lesson='atlas.js-{name}']")
    p.wait_for_selector("#lessonRun:not([disabled])")


def run_tests(p, state="saved"):
    p.click("#lessonTest")
    p.wait_for_selector(f"#lessonResultSaved[data-saved={state}]", timeout=30000)


def js_data(p):
    return p.evaluate(
        """() => new Promise((resolve, reject) => {
          const open = indexedDB.open('skilltrail-atlas');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result, get = db.transaction('kv').objectStore('kv').get('state');
            get.onsuccess = () => { db.close(); resolve(get.result ? JSON.parse(get.result.text).javascript : null); };
          };
        })"""
    )


@pytest.mark.parametrize("name", MODULE2 + MODULE3)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):
    p = jspage
    open_lesson(p, name)
    lesson = item_of(p, name)
    assert p.input_value("#atlasJsCode") == lesson["starter"]
    run_tests(p)
    assert "of" in p.inner_text("#lessonVerdict") and p.locator("#lessonResults li[data-passed=false]").count()
    assert p.locator("#lessonResults li[data-passed=false] .forms-why").first.inner_text().strip()
    p.fill("#atlasJsCode", lesson["solution"])
    run_tests(p)
    assert "All checks passed." in p.inner_text("#lessonVerdict")
    data = js_data(p)
    section = data["module3"] if name in MODULE3 else data
    assert [a["status"] for a in section["attempts"]] == ["failed", "passed"]
    assert section["attempts"][1]["assistance"] == "independent"
    act(p, "atlas-home")
    assert "Passed on your own" in p.locator(f"[data-action='atlas-lesson-open-atlas.js-{name}']").inner_text()
    assert p.errors == []


def test_run_example_calls_the_function_and_records_nothing(jspage):
    p = jspage
    open_lesson(p, "variables-types")
    p.fill("#atlasJsCode", item_of(p, "variables-types")["solution"].replace("return label", "console.log('checking', total);\n  return label"))
    p.click("#lessonRun")
    p.wait_for_selector("#lessonOutput")
    assert "productPriceLabel(12.5, 4, true)" in p.inner_text("#lessonOutput")
    assert p.locator("#lessonOutput dd").all_inner_texts() == ['"price=12.5, quantity=4, total=50, available=true"'] * 2
    assert p.inner_text("#lessonConsole") == "checking 50"
    p.select_option("#lessonExample", index=1)
    p.click("#lessonRun")
    p.locator("#lessonOutput code", has_text="(12.5, 4, true)").wait_for(state="detached")
    p.wait_for_selector("#lessonOutput")
    assert js_data(p)["attempts"] == []


def test_live_page_reacts_to_clicks(jspage):
    p = jspage
    open_lesson(p, "dom-interactive-cart")
    p.fill("#atlasJsCode", item_of(p, "dom-interactive-cart")["solution"])
    p.click("#lessonRun")
    p.wait_for_selector("#lessonPreview[data-live=true]")
    p.locator(PREVIEW + "#add-item").click()
    p.locator(PREVIEW + "#cart-status", has_text="1 item in cart.").wait_for()
    p.locator(PREVIEW + "#add-item").click()
    p.locator(PREVIEW + "#cart-total", has_text="Total: 80 €").wait_for()
    p.locator(PREVIEW + "#reset-cart").click()
    p.locator(PREVIEW + "#cart-status", has_text="Cart is empty.").wait_for()
    assert p.errors == []


def test_text_from_the_code_is_never_markup(jspage):
    p = jspage
    open_lesson(p, "dom-selecting")
    p.fill("#atlasJsCode", "document.querySelector('#shop-title').textContent = '<img src=x onerror=alert(1)>';\nconsole.log('<b>hi</b>');\n")
    p.click("#lessonRun")
    p.locator(PREVIEW + "#shop-title", has_text="<img src=x onerror=alert(1)>").wait_for()
    assert p.locator(PREVIEW + "img").count() == 0 and p.locator("#lessonConsole b").count() == 0
    run_tests(p)
    assert p.locator("#lessonResults img").count() == 0


def test_errors_name_the_line_and_record_nothing(jspage):
    p = jspage
    open_lesson(p, "conditions")
    p.fill("#atlasJsCode", "function shippingFee(subtotal, isMember) {\n  return subtotal => 1;\n}\n")
    p.click("#lessonTest")
    p.wait_for_selector("#lessonError")
    assert "Nothing was recorded" in p.inner_text("#lessonMessage")
    p.locator("#lessonError button").click()
    assert p.evaluate("(() => { const e = document.getElementById('atlasJsCode'); return e.value.slice(e.selectionStart, e.selectionEnd); })()") == "  return subtotal => 1;"
    p.fill("#atlasJsCode", "function shippingFee(subtotal, isMember) {\n  while (true) {}\n}\n")
    p.click("#lessonTest")
    p.locator("#lessonError", has_text="did not finish within 1 second").wait_for()
    p.fill("#atlasJsCode", "function shippingFee(subtotal, isMember) {\n  return missing;\n}\n")
    p.click("#lessonRun")
    p.locator("#lessonError", has_text="missing").wait_for()
    assert js_data(p)["attempts"] == []


def test_help_is_recorded_and_changes_the_result(jspage):
    p = jspage
    open_lesson(p, "conditions")
    act(p, "atlas-lesson-hint")
    act(p, "atlas-lesson-hint")
    p.wait_for_selector("text=Show hint 3 of 3")
    act(p, "atlas-lesson-solution")
    p.wait_for_selector("#lessonSolution")
    p.fill("#atlasJsCode", item_of(p, "conditions")["solution"])
    run_tests(p)
    data = js_data(p)
    assert [(e["kind"], e["hintIndex"]) for e in data["assistanceEvents"]] == [("hint-opened", 1), ("hint-opened", 2), ("solution-consulted", None)]
    assert data["attempts"][0]["assistance"] == "with-help" and len(data["attempts"][0]["assistanceEventIds"]) == 3
    act(p, "atlas-home")
    assert "Passed with guidance" in p.locator("[data-action='atlas-lesson-open-atlas.js-conditions']").inner_text()


def test_work_is_shared_with_the_diagnostic_workspace_and_survives_a_reload(jspage):
    p = jspage
    # Open the other editor first, so that it already holds older code.
    open_js_workspace(p)
    select_activity(p, "atlas.js-functions")
    act(p, "atlas-home")
    open_lesson(p, "functions")
    p.fill("#atlasJsCode", "// from the lesson\n")
    act(p, "atlas-home")
    act(p, "atlas-js-open")
    p.wait_for_selector("#atlasJsEditorPanel")
    select_activity(p, "atlas.js-functions")
    assert p.input_value("#atlasJsCode") == "// from the lesson\n"
    p.fill("#atlasJsCode", "// from the workspace\n")
    act(p, "atlas-home")
    open_lesson(p, "functions")
    assert p.input_value("#atlasJsCode") == "// from the workspace\n"
    p.fill("#atlasJsCode", "// after\n")
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    p.reload()
    p.wait_for_selector("#nav button")
    open_lesson(p, "functions")
    assert p.input_value("#atlasJsCode") == "// after\n"
    p.click("#lessonHistoryPanel summary")
    act(p, "atlas-lesson-start")
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    assert p.input_value("#atlasJsCode") == item_of(p, "functions")["starter"]
    p.locator("[data-action^='atlas-lesson-restore-']").nth(1).click()
    # The editor changes once the save is confirmed.
    wait_until(p, "document.getElementById('atlasJsCode').value === '// after\\n'")
    assert p.errors == []


def test_editing_or_leaving_during_the_tests(jspage):
    p = jspage
    open_lesson(p, "arrays-objects")
    p.fill("#atlasJsCode", item_of(p, "arrays-objects")["solution"])
    run_tests(p)
    p.locator("#atlasJsCode").press("End")
    p.keyboard.type("// changed")
    assert "You changed the code since these tests." in p.inner_text("#lessonResults")
    assert p.get_attribute("#lessonResultsPanel", "data-outcome") == "none"
    before = len(js_data(p)["attempts"])
    # Both clicks in one task: the page is left before the first answer.
    p.evaluate("() => { document.getElementById('lessonTest').click(); document.querySelector('[data-action=atlas-home]').click(); }")
    open_lesson(p, "conditions")
    p.wait_for_timeout(500)
    assert len(js_data(p)["attempts"]) == before and p.locator("#lessonVerdict").count() == 0
    assert p.errors == []


def too_wide(p, width):
    """Empty when the page fits, else the elements that cause it (to read in a CI log).

    Hiding a cause makes the page fit again. This also finds what an engine
    lays out inside a control, which no element's own box shows.
    """
    return p.evaluate(
        """(width) => {
          const root = document.documentElement;
          const fits = () => root.scrollWidth <= width;
          if (fits()) return [];
          const name = (e) => `${e.localName}#${e.id}.${e.className} ${Math.round(e.getBoundingClientRect().width)}px`;
          const out = [`scrollWidth ${root.scrollWidth}, innerWidth ${innerWidth}`];
          const attempt = (e, css) => {
            const before = e.getAttribute("style");
            e.style.cssText += ";" + css;
            const width = root.scrollWidth;
            before === null ? e.removeAttribute("style") : e.setAttribute("style", before);
            return width;
          };
          let level = [document.body];
          while (level.length) {
            const causes = level.flatMap((e) => [...e.children]).filter((e) => attempt(e, "display:none !important") < root.scrollWidth);
            for (const e of causes) {
              out.push(`${name(e)}: hidden ${attempt(e, "display:none !important")}, clip ${attempt(e, "overflow:clip !important")}, overflow ${attempt(e, "overflow:hidden !important")}, contain ${attempt(e, "contain:paint !important")}, position ${attempt(e, "position:relative !important")}`);
            }
            level = causes;
          }
          return out;
        }""",
        width,
    )


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        for name in ("conditions", "dom-state"):
            p.set_viewport_size({"width": 1280, "height": 800})
            open_lesson(p, name)
            p.set_viewport_size({"width": width, "height": 800})
            assert too_wide(p, width) == []
            editor = p.locator("#atlasJsCode").bounding_box()
            side = p.locator("#lessonWorkspace .atlas-side").bounding_box()
            results = p.locator("#lessonResultsPanel").bounding_box()
            assert editor["y"] < side["y"] < results["y"]
            for button in p.locator("#lessonActions button").all():
                assert button.bounding_box()["height"] >= 43.9
    finally:
        context.close()


def test_today_learn_and_search_know_modules_3_and_4(jspage):
    p = jspage
    open_lesson(p, "dom-classes")
    p.fill("#atlasJsCode", "// marker\n")
    wait_until(p, "document.getElementById('atlasSaveStatus')?.dataset.saveState === 'saved'")
    act(p, "home")
    p.wait_for_selector('#today[data-today-loaded="true"]')
    resume = p.inner_text("#today-resume")
    assert "Changing visual states" in resume and "Module 3 JavaScript draft" in resume and "not tested yet" in resume
    p.locator("#today-resume .btn.primary").click()
    p.wait_for_selector("[data-lesson='atlas.js-dom-classes']")
    assert p.input_value("#atlasJsCode") == "// marker\n"
    p.fill("#atlasJsCode", item_of(p, "dom-classes")["solution"])
    run_tests(p)
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 3").get_by_text("1/7 activities passed").wait_for()
    assert p.locator(".trail li", has_text="Module 4").count() == 1
    p.keyboard.press("Control+k")
    p.fill("#globalSearchInput", "Harbor & Pine checkout")
    p.locator("#globalSearchResults .search-result", has_text="Harbor & Pine checkout").first.click()
    p.wait_for_selector("[data-forms-item='atlas.forms-checkout']")
    assert p.errors == []


def test_first_html_exercise_teaches_before_it_asks(jspage):  # noqa: F811
    p = jspage
    open_atlas(p)
    act(p, "atlas-open-atlas.html-document")
    p.wait_for_selector("#atlasHtml")
    lesson = p.inner_text("#atlasConceptPanel")
    assert "opening tag" in lesson and "Bibliothèque du port" in lesson
    assert "Module 0 · Activity 1 of 6".lower() in p.inner_text(".ws-head").lower()
    act(p, "atlas-check")
    first = p.locator("#atlasChecks li").first
    first.wait_for()
    assert "fail" in first.get_attribute("class"), "what is left to repair comes first"
    for width in (390, 320):
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
    assert p.errors == []


def test_the_lesson_comes_first_and_one_cause_is_explained_once(jspage):
    p = jspage
    lesson_open = lambda: p.get_attribute("#lessonConcept", "open") is not None  # noqa: E731
    open_lesson(p, "conditions")
    assert lesson_open() and p.locator("#lessonConcept p").first.is_visible()
    # The same crash everywhere: explained under the first check only.
    p.fill("#atlasJsCode", item_of(p, "conditions")["starter"].replace("{", "{\n  const box = null;\n  box.width;", 1))
    run_tests(p)
    reasons = p.locator("#lessonResults .forms-why").all_inner_texts()
    assert len(reasons) > 1 and "Your code stopped with an error." in reasons[0]
    assert all("Same problem as" in text for text in reasons[1:]), reasons
    # Once the work is started, the exercise opens on the task alone.
    p.reload()
    p.wait_for_selector("#nav button")
    open_lesson(p, "conditions")
    assert not lesson_open()
    open_lesson(p, "order-engine")
    assert not lesson_open(), "a project has no lesson of its own"
    assert p.errors == []


def test_a_test_stopped_by_an_error_says_what_to_do_and_where(jspage):
    p = jspage
    open_lesson(p, "arrays-objects")
    code = item_of(p, "arrays-objects")["starter"]
    name = code.split("function ")[1].split("(")[0]
    p.fill("#atlasJsCode", f"function {name}(items) {{\n  const n = 5;\n  return n.toUpperCase();\n}}\n")
    run_tests(p)
    why = p.locator("#lessonResults .forms-why, .forms-checks .forms-why").all_inner_texts()
    assert ".toUpperCase() works on a text." in why[0] and "not a function" in why[0], why
    assert "Go to line 3" in why[0]
    assert all("Same problem" in text for text in why[1:])
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 1280])
def test_the_project_shows_the_tools_of_a_data_check(jspage, width):
    p = jspage
    open_lesson(p, "order-engine")
    p.set_viewport_size({"width": width, "height": 800})
    tools = p.locator("#lessonTools")
    assert not tools.locator("dl").is_visible()
    tools.locator("summary").click()
    assert "typeof null is also" in tools.inner_text()
    assert too_wide(p, width) == []
    # Reading it is not a help: nothing is recorded.
    assert "with guidance" not in p.inner_text("#lessonWorkspace header + *")
    # The example runs in the real sandbox and prints what the page says.
    p.fill("#atlasJsCode", tools.locator("pre").inner_text() + "\n" + item_of(p, "order-engine")["solution"])
    p.click("#lessonRun")
    p.wait_for_function("() => document.querySelector('#lessonOutputs').innerText.includes('true false false')")
    p.set_viewport_size({"width": 1280, "height": 800})
    p.reload()
    p.wait_for_selector("#nav button")
    open_lesson(p, "functions")
    assert p.locator("#lessonTools").count() == 0
    assert p.errors == []
