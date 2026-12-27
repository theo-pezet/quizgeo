"""The Web tab of the Library: the lesson of each web exercise, to search."""
from conftest import act
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401


def test_find_a_lesson_and_open_its_exercise(jspage):  # noqa: F811
    p = jspage
    p.locator('#nav [data-nav="library"]').click()
    p.locator("#lib-tab-web").click()
    assert p.locator("#webNotes > details").count() == 17
    p.fill("#webSearch", "preventDefault")
    first = p.locator("#webNotes > details").first
    assert first.get_attribute("open") is not None and "preventDefault" in first.inner_text()
    p.fill("#webSearch", "<img onerror=x>")
    assert "Nothing found" in p.inner_text("#webNotes") and p.locator("#webNotes img").count() == 0
    for word, editor in (("viewport", "#atlasHtml"), ("Math.round", "#atlasJsCode"), ("aria-expanded", "#formsCode")):
        p.fill("#webSearch", word)
        p.locator("#webNotes details[open] .linkish").first.click()
        p.locator(editor).wait_for()
        p.locator('#nav [data-nav="library"]').click()
        p.locator("#webSearch").wait_for()  # the Library comes back where it was
    p.set_viewport_size({"width": 390, "height": 844})
    p.locator("#webNotes > details > summary").first.click()
    p.locator("#webNotes > details[open] > details > summary").first.click()
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []


def test_search_finds_web_work_by_its_everyday_name(jspage):  # noqa: F811
    p = jspage
    act(p, "global-search-open")
    for asked, title in [
        ("RGPD", "Ask before you measure"), ("gdpr", "Yes to figures, no to adverts"), ("dropdown", "A menu under a button"), ("caching", "Ask once, remember the answer"),
        ("form abandonment", "Which field stops people?"),
        ("arrow function", "Ask any question to a list"), ("template literal", "A sentence with values inside"), ("ternary", "One result or the other"), ("debounce", "Ignore answers that come too late"),
        ("ci/cd", "A project that is not yours"), ("tdd", "Write tests that catch bugs"), ("git revert", "Undo what is already saved"), ("git stash", "Two works at the same time"),
        ("jwt", "Still signed in, on a phone that was lost"), ("2fa", "Somebody copied the list of customers"), ("vpn", "The site goes online"), ("jupyter", "The first evening on your own computer"),
        ("list comprehension", "The three best campaigns, fairly ranked"), ("inner join", "Those who never ordered"), ("random forest", "One question, then another"), ("validation croisée", "Five exams, not one"),
        ("underfitting", "Early stopping on validation loss only"), ("roc curve", "Choose a threshold on validation by business cost"), ("rest api", "What is in this answer?"), ("css variables", "One colour, written in six places"), ("dark mode", "The shop at night"),
        ("chain of thought", "Is the new prompt better?"), ("latency", "What does this chat cost?"), ("algorithm", "Sort by what you choose"), ("big o", "Repair: the report that takes all night"), ("binary search", "Open the book in the middle"), ("recursion", "Boxes inside boxes"), ("entonnoir", "Where do people leave?"), ("formule", "Your first formulas"), ("bounce rate", "Where do people leave?"), ("landing page", "The page where the advert arrives"), ("ga4", "Record what really happened"), ("consent mode", "Ask before you measure"), ("schema markup", "The price that nobody changed"), ("content marketing", "A good guide that nobody opens"), ("creative testing", "Two versions, fairly"), ("google analytics", "Record what really happened"), ("cta", "The page where the advert arrives"), ("xss", "A review that wants to be code"), ("open redirect", "Where do you go after signing in?"), ("regex", "What does this pattern find?"), ("mode sombre", "Settings"),
    ]:
        p.fill("#globalSearchInput", asked)
        p.locator("#globalSearchResults .search-result strong").get_by_text(title, exact=True).first.wait_for()
    assert p.errors == []


def test_every_other_name_of_the_search_leads_somewhere(jspage):  # noqa: F811
    """A synonym whose subject was renamed finds nothing, and no one is told."""
    p = jspage
    p.set_viewport_size({"width": 1200, "height": 900})
    subjects = p.evaluate("import('/search.mjs').then((m) => [...new Set(Object.values(m.SYNONYMS))])")
    p.click("#globalSearchBtn")
    dead = []
    for subject in subjects:
        p.fill("#globalSearchInput", subject)
        p.locator("#globalSearchStatus", has_text=f"“{subject}”").wait_for()
        if not p.locator("#globalSearchResults .search-result").count():
            dead.append(subject)
    assert len(subjects) > 150 and dead == []
