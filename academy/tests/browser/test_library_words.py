"""Library > Words: the words of the job, their French name and their lesson."""
from conftest import saved
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_lessons import CONTRAST, open_lesson


def words(p):
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-words").click()


def test_a_word_is_found_and_leads_to_its_lesson(page):
    words(page)
    before = saved(page)["helpEvents"] if saved(page) else []
    page.fill("#wordSearch", "panier moyen")
    row = page.locator("#tradeWords tr[data-academy-word]")
    assert row.count() == 1 and "Average order value" in row.inner_text()
    assert row.locator('[lang="fr"]').inner_text() == "panier moyen"
    page.fill("#wordSearch", "zzz")
    assert "Nothing found" in page.inner_text("#tradeWords")
    assert (saved(page)["helpEvents"] if saved(page) else []) == before
    page.fill("#wordSearch", "churn")
    page.locator('tr[data-academy-word="Churn"] .linkish').click()
    assert "etention" in page.locator("h1").inner_text()
    assert page.errors == []


def test_found_from_the_search_everywhere(page):
    page.keyboard.press("Control+k")
    page.fill("#globalSearchInput", "seuil de rentabilité")
    page.locator("#globalSearchResults .search-result", has_text="Break-even").first.wait_for()
    page.fill("#globalSearchInput", "minimum detectable effect")
    page.locator("#globalSearchResults .search-result", has_text="MDE").first.click()
    hit = page.locator("tr.search-hit")
    assert hit.get_attribute("data-academy-word") == "MDE" and hit.is_visible()


def test_readable_on_a_phone_and_in_the_dark(page):
    words(page)
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.evaluate("[...document.querySelectorAll('.tablewrap')].every((x) => x.scrollWidth <= x.clientWidth + 1)")
    assert page.evaluate(CONTRAST) == []
    page.evaluate("document.body.classList.add('dark')")
    assert page.evaluate(CONTRAST) == []


def test_a_lesson_and_a_mission_explain_the_words_they_use(page):
    open_lesson(page, "acquisition", "acq.first-order")
    box = page.locator(".wordshere")
    assert "LTV" in box.locator("summary").inner_text()
    box.locator("summary").click()
    assert "Lifetime value" in box.inner_text() and "valeur vie client" in box.inner_text()
    page.set_viewport_size({"width": 390, "height": 844})
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    assert page.evaluate(CONTRAST) == []
    page.set_viewport_size({"width": 1280, "height": 900})
    open_lesson(page, "executive", "mission.quarter")
    assert page.locator(".wordshere").count() == 1
    assert page.errors == []


def test_a_word_of_code_leads_to_its_activity(jspage):  # noqa: F811
    words(jspage)
    jspage.fill("#wordSearch", "balise")
    row = jspage.locator('tr[data-academy-word="Tag"]')
    assert row.count() == 1
    row.locator(".linkish").click()
    jspage.locator("#formsCode, .forms-editor").first.wait_for()
    words(jspage)
    jspage.fill("#wordSearch", "embedding")
    assert jspage.locator("#tradeWords .linkish").inner_text() == "Same meaning, other words"
    assert jspage.errors == []


def test_without_the_web_lab_the_word_stays(page):
    words(page)
    row = page.locator('tr[data-academy-word="Selector"]')
    assert "sélecteur" in row.inner_text() and row.locator(".linkish").count() == 0
