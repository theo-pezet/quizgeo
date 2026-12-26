"""ATLAS Module 6 (quality, security and speed) in a real page, with the real isolated Runner."""
import pytest

from conftest import act
from test_atlas_forms import PREVIEW, forms, open_item, run, run_tests, solution, write
from test_atlas_js import _make_page, js_browser, js_origins, jspage, open_atlas  # noqa: F401

ITEMS = ["checks", "input", "links", "privacy", "speed", "lists", "back", "import", "reviews", "basket", "draft", "site", "online"]


@pytest.mark.parametrize("name", ITEMS)
def test_every_solution_passes_and_the_starter_does_not(jspage, name):  # noqa: F811
    p = jspage
    open_item(p, "quality-" + name)
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 0
    write(p, solution(p, "quality-" + name))
    p.click("#formsTest")
    p.wait_for_selector("#formsVerdict:has-text('All checks passed.')", timeout=30000)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    assert p.errors == []


def test_the_shop_code_is_shown_and_runs_after_mine(jspage):  # noqa: F811
    p = jspage
    open_item(p, "quality-speed")
    assert "module 6 · activity 5" in p.inner_text(".ws-head").lower()
    p.locator("summary", has_text="Code of the shop").click()
    p.get_by_text("function loadProduct(id)").wait_for()
    write(p, solution(p, "quality-speed").replace("known[id] === undefined", "true"))
    run(p)
    p.locator(PREVIEW + "#loads", has_text="Slow loads: 3").wait_for()
    write(p, solution(p, "quality-speed"))
    run(p)
    p.locator(PREVIEW + "#loads", has_text="Slow loads: 2").wait_for()
    # My saved code is mine only.
    p.wait_for_function("document.querySelector('#main').textContent.includes('Saved')")
    assert "shopLoads" not in p.input_value("#formsCode")
    assert p.errors == []


def test_errors_in_the_shop_code_are_explained_as_mine(jspage):  # noqa: F811
    p = jspage
    open_item(p, "quality-links")
    write(p, "const nothing = 1;")
    p.click("#formsRun")
    p.wait_for_selector("#formsError:has-text('Write function canOpen')")
    assert "line" not in p.inner_text("#formsError").lower()
    write(p, "function canOpen(address) {\n  return true;\n")
    p.click("#formsRun")
    p.wait_for_selector("#formsError:has-text('may be missing')")
    write(p, "function canOpen(address) {\n  return address.nothing.length;\n}")
    p.click("#formsRun")
    p.wait_for_selector("#formsError:has-text('line 2')")
    assert p.errors == []


def test_saved_and_shown_everywhere(jspage):  # noqa: F811
    p = jspage
    open_item(p, "quality-privacy")
    write(p, solution(p, "quality-privacy"))
    run_tests(p)
    p.wait_for_selector("#formsResultSaved[data-saved=saved]")
    saved = forms(p)
    assert saved["attempts"][0]["activityId"] == "atlas.forms-quality-privacy"
    assert "shopCustomers" not in str(saved["drafts"])
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "1 of 13 passed" in p.inner_text("#atlasQualityEntry") and "0 of 7 passed" in p.inner_text("#atlasListsEntry")
    act(p, "skill")
    assert p.locator("#qualityPassport [data-forms-skill='web.security-privacy.apply']").get_attribute("data-forms-evidence") == "independent"
    assert p.locator("#listsPassport").count() == 0
    act(p, "lab")
    act(p, "learn-tab-atlas")
    p.locator(".trail li", has_text="Module 6").get_by_text("1/13 activities passed").wait_for()
    assert p.errors == []


@pytest.mark.parametrize("width", [320, 390])
def test_phone_layout(js_browser, js_origins, width):  # noqa: F811
    """Long links must wrap in the learner's page, not widen it."""
    context = js_browser.new_context()
    p = _make_page(context, js_origins["academy"] + "/?atlas=1&atlas-js=1")
    try:
        open_item(p, "quality-links")
        write(p, solution(p, "quality-links"))
        run(p)
        p.locator(PREVIEW + "#links li").nth(2).wait_for()
        p.locator("summary", has_text="Code of the shop").click()
        p.set_viewport_size({"width": width, "height": 844})
        assert p.evaluate("document.documentElement.scrollWidth") <= width
        assert p.evaluate("(() => { const h = document.querySelector('#formsPreview'); return [...h.shadowRoot.querySelectorAll('ul, li, p')].filter((e) => e.scrollWidth > e.clientWidth + 1).length; })()") == 0
    finally:
        context.close()


def test_a_browser_reads_the_escaped_reviews_as_words(jspage):  # noqa: F811
    """The model's HTML, read by a real browser: the same words, and nothing else."""
    p = jspage
    back = p.evaluate("""async () => {
      const C = await import('/atlas/forms-curriculum.mjs');
      const item = C.getFormsItem('atlas.forms-quality-reviews');
      const reviewHtml = (o) => { const w = {}; item.model.load(w, [o]); return w['lines.items']; };
      return [1, 2, 3, 4, 5].flatMap((seed) => item.scenarios({ pick: (l) => l[seed % l.length], int: () => seed }).flatMap((s) => s.given)).map((o) => {
        const body = new DOMParser().parseFromString(reviewHtml(o), 'text/html').body, el = body.firstElementChild;
        return [body.querySelectorAll('*').length, el.attributes.length, el.title === o.name, el.textContent === o.text];
      });
    }""")
    assert len(back) > 50 and all(x == [1, 1, True, True] for x in back), back
