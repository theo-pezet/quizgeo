"""The history of a Python exercise and of a project: put a version back."""
import pytest
from test_python import act, open_exercise, origins, page, pybrowser, run, wait_until  # noqa: F401

FULL = "() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }"


def new_project(p):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(p, "py-projects")
    p.fill("#pyNewName", "demo")
    act(p, "py-pjnew")
    p.wait_for_selector("#pyCode")
    p.locator("summary", has_text="History of").click()


def test_an_exercise_goes_back_to_an_earlier_version(page):  # noqa: F811
    p = page
    open_exercise(p)
    run(p, "print('first')")
    run(p, "print('second')")
    p.locator("#pyVersions summary").click()
    # The list is up to date without leaving the page.
    p.locator("#pyVersionList li", has_text="on screen").wait_for()
    p.locator("#pyVersionList button").first.click()
    assert p.input_value("#pyCode") == "print('first')"
    assert "Earlier version restored" in p.inner_text("#pyTests")
    wait_until(p, "document.getElementById('pySaved').textContent === 'Saved on this device'")
    p.reload()
    p.wait_for_selector("#nav button")
    open_exercise(p)
    assert p.input_value("#pyCode") == "print('first')"
    p.set_viewport_size({"width": 390, "height": 844})
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == [] and p.csp == []


def test_saved_is_never_said_before_the_database_confirms(page):  # noqa: F811
    p = page
    open_exercise(p)
    run(p, "print('first')")
    run(p, "print('second')")
    p.locator("#pyVersions summary").click()
    p.locator("#pyVersionList li", has_text="on screen").wait_for()
    # Read in the same task as the click: no write can be finished yet.
    said = p.evaluate("""() => { document.querySelector('#pyVersionList button').click();
      const el = document.getElementById('pySaved'); return [document.getElementById('pyCode').value, el.textContent, el.dataset.state]; }""")
    assert said == ["print('first')", "Saving…", "saving"]
    p.locator("#pySaved", has_text="Saved on this device").wait_for()


def test_what_was_just_typed_is_in_the_history(page):  # noqa: F811
    p = page
    open_exercise(p)
    run(p, "print('first')")
    p.locator("#pyVersions summary").click()
    p.fill("#pyCode", "print('typed just now')")
    act(p, "py-reset-py0.ctr")
    act(p, "py-resetyes-py0.ctr")
    p.locator("#pyVersions summary").click()
    p.locator("#pyVersionList button").first.click()
    assert p.input_value("#pyCode") == "print('typed just now')"


@pytest.mark.parametrize("full", [False, True])
def test_a_project_file_goes_back_only_when_the_code_is_saved(page, full):  # noqa: F811
    p = page
    new_project(p)
    p.fill("#pyCode", "# one")
    p.locator("[data-action^='py-pjrev-']").first.wait_for()
    if full:
        p.evaluate(FULL)
    # Typed, then replaced before the automatic save.
    p.evaluate("""() => { const e = document.getElementById('pyCode'); e.value = '# two'; e.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector("[data-action^='py-pjrev-']").click(); }""")
    if full:
        p.locator("#pySaved", has_text="nothing was replaced").wait_for()
        assert p.input_value("#pyCode") == "# two"
    else:
        p.locator("#pySaved", has_text="back on top").wait_for()
        p.wait_for_timeout(900)
        assert p.input_value("#pyCode") not in ("# one", "# two")
        act(p, "py-projects")
        p.locator("[data-action='py-pjopen-demo']").click()
        assert p.input_value("#pyCode") not in ("# one", "# two"), "the late save did not come back over it"
    assert p.errors == []


def test_a_review_does_not_start_over_code_that_is_not_saved(page):  # noqa: F811
    p = page
    open_exercise(p)
    run(p, p.input_value("#pyCode").replace("ctr = ...", "ctr = clicks / impressions * 100"), tests=True)
    act(p, "py-home")
    act(p, "py-reviews")
    review = p.locator('[data-action^="py-revstart-"]', has_text="Review with").first
    target = review.get_attribute("data-action")[len("py-revstart-"):].split("|")[0]
    p.evaluate("(id) => { const b = document.createElement('button'); b.id = 'zz'; b.dataset.action = 'py-open-' + id; document.querySelector('main').append(b); b.click(); }", target)
    p.locator(f"#pyCode[data-exercise='{target}']").wait_for()
    p.evaluate(FULL)
    p.fill("#pyCode", "# only on this screen")
    act(p, "py-home")
    act(p, "py-reviews")
    p.locator('[data-action^="py-revstart-"]', has_text="Review with").first.click()
    p.locator("#pyReviewRefused", has_text="nothing was replaced").wait_for()
    p.evaluate("(id) => { const b = document.createElement('button'); b.dataset.action = 'py-open-' + id; document.querySelector('main').append(b); b.click(); }", target)
    assert p.input_value("#pyCode") == "# only on this screen"
