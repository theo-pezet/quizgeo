"""ATLAS Modules 4 to 8 accept modern JavaScript, in the real isolated Runner."""
from phone import open_item_on_phone
from test_atlas_forms import PREVIEW, forms, open_item, run, run_tests, write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401

CODE = """const form = document.querySelector("#signup");
const field = (id) => document.querySelector(`#${id}`);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { value } = field("name");
});
"""


def test_arrow_functions_and_templates_pass_and_a_refusal_says_what_to_do(jspage):
    p = jspage
    open_item(p, "reading")
    write(p, CODE)
    p.click("#formsRun")
    p.locator("#formsOutput", has_text="Take each value by its name").wait_for()
    write(p, CODE.replace('const { value } = field("name");', 'field("confirmation").textContent = `Thank you, ${field("name").value}. News will go to ${field("email").value}.`;'))
    run(p)
    p.fill(PREVIEW + "#name", "Ada")
    p.fill(PREVIEW + "#email", "ada@example.com")
    p.keyboard.press("Enter")
    p.locator(PREVIEW + "#confirmation", has_text="Thank you, Ada. News will go to ada@example.com.").wait_for()
    run_tests(p)
    assert p.locator("#formsResults li[data-passed=true]").count() == 2
    assert len(forms(p)["attempts"]) == 1


def test_the_reference_opens_without_counting_as_help_and_fits_a_phone(jspage):
    p = jspage
    p.set_viewport_size({"width": 320, "height": 700})
    open_item_on_phone(p, "reading")
    p.click("#formsShorter summary")
    p.locator("#formsShorter", has_text="(a) => a.price").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.locator("#formsShorter").screenshot(path="/tmp/shorter.png")
    assert not (forms(p) or {}).get("assistance")
