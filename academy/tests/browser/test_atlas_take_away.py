"""“Download my page”: every page, with its solution, opens in a real browser
without Academy or its Runner, and does what the exercise asks. The gestures are
real ones. It also checks the simulated page against a real one."""
import json
import pathlib
import subprocess
import zipfile

from conftest import act
from phone import unfold_and_click
from test_atlas_forms import open_item, solution, write
from test_atlas_js import js_browser, js_origins, jspage, open_atlas  # noqa: F401

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
TYPES = {"html": "text/html", "css": "text/css", "js": "text/javascript", "svg": "image/svg+xml"}
READ = """(keys) => keys.map((key) => {
  const [id, property, name] = key.split("."), el = document.getElementById(id), active = document.activeElement;
  if (!el) return null;
  const nameOf = (node) => (node.getAttribute("aria-label") ?? node.textContent).trim();
  const words = (node) => (node.nodeType === 3 ? node.data : node.localName === "button" ? " " : [...node.childNodes].map(words).join(""));
  if (!property) return el.textContent;
  if (property === "items") return [...el.children].map((li) => words(li).replace(/\\s+/g, " ").trim()).join(" | ");
  if (property === "focused") return el === active;
  if (property === "within") return el !== active && el.contains(active) ? nameOf(active) : null;
  if (property === "hidden") return el.closest("[hidden]") !== null;
  if (property === "invalid") return el.getAttribute("aria-invalid") === "true";
  if (property === "class") return el.classList.contains(name);
  if (["expanded", "selected", "pressed"].includes(property)) return el.hasAttribute("aria-" + property) ? el.getAttribute("aria-" + property) === "true" : null;
  if (property === "tabindex") return el.getAttribute("tabindex");
  if (property === "label") return el.getAttribute("aria-label");
  return el[property];
})"""


def gesture(page, action):
    kind, value = action["type"], action["value"]
    if kind == "key":
        return page.keyboard.press(value)
    target = page.locator(f'[id="{action["target"]}"], [data-ref="{action["target"]}"]').first
    if kind == "input":
        target.fill(value)
    elif kind == "change" and isinstance(value, bool):
        target.set_checked(value)
    elif kind == "change":
        target.select_option(value)
    elif kind == "submit":
        target.locator("input:not([type=checkbox])").first.press("Enter")
    elif kind == "press":
        # By its words on the screen, or by its name: a “×” may be called “Remove Oak lamp”.
        buttons = target.locator("> *").nth(value["item"] - 1).get_by_role("button")
        button = buttons.get_by_text(value["button"], exact=True).or_(buttons.and_(page.get_by_role("button", name=value["button"])))
        if button.count():  # sold out: there is nothing left to press
            button.first.click(force=True)
    elif kind == "focus":
        target.focus()
    else:
        target.click(force=True)  # a click on a disabled button is possible, and does nothing


def test_every_page_works_without_academy(js_browser):  # noqa: F811
    cases = json.loads(subprocess.run(["node", "tests/take-away-cases.mjs"], cwd=ACADEMY, capture_output=True, text=True, check=True, timeout=60).stdout)
    assert len({case["id"] for case in cases}) >= 69
    page = js_browser.new_page()
    page.set_default_timeout(3000)
    errors, wrong, current = [], [], {}
    page.on("pageerror", lambda e: errors.append(str(e)))

    def serve(route):
        name = route.request.url.split("/")[-1] or "index.html"
        body = current.get(name)
        route.fulfill(status=200 if body is not None else 404, body=body or "", content_type=TYPES.get(name.split(".")[-1], "text/plain") + "; charset=utf-8")

    page.route("http://my-page.test/**", serve)
    for case in cases:
        current = case["files"]
        errors.clear()
        page.goto("http://my-page.test/index.html")
        for i, step in enumerate(case["expected"]):
            if i:
                try:
                    gesture(page, case["actions"][i - 1])
                except Exception as e:  # noqa: BLE001 - reported with its exercise
                    wrong.append((case["id"], case["label"], i, case["actions"][i - 1], str(e).split("\n")[0]))
                    break
            seen = page.evaluate(READ, case["see"])
            gaps = [(key, want, got) for key, want, got in zip(case["see"], step[1:], seen) if want != "(any)" and want != got]
            if gaps or errors:
                wrong.append((case["id"], case["label"], i, i and case["actions"][i - 1], gaps, errors[:]))
                break
    page.close()
    assert wrong == [], f"{len(wrong)}: " + "\n".join(map(str, wrong[:40]))


def take(p, folder):
    with p.expect_download() as info:
        p.click('[data-action="atlas-take-page"]')
    name = info.value.suggested_filename
    with zipfile.ZipFile(info.value.path()) as pack:
        assert pack.testzip() is None
        pack.extractall(folder)
    return name, folder / name.removesuffix(".zip")


def opened(p, page_folder):
    """The page, opened from the disk as a person does."""
    page, errors = p.context.new_page(), []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto((page_folder / "index.html").as_uri())
    return page, errors


def test_download_a_page_with_javascript(jspage, tmp_path):  # noqa: F811
    p = jspage
    open_item(p, "list-shop")
    write(p, solution(p, "list-shop") + "\n// typed just now")
    name, folder = take(p, tmp_path)
    assert name == "list-shop.zip" and sorted(f.name for f in folder.iterdir()) == ["README.txt", "index.html", "script.js", "style.css"]
    assert (folder / "script.js").read_text(encoding="utf-8").endswith("// typed just now\n")
    page, errors = opened(p, folder)
    page.get_by_role("button", name="Add Harbor table").click()
    assert "Harbor table" in page.locator("#cart").inner_text()
    assert page.evaluate("getComputedStyle(document.querySelector('main')).paddingLeft") == "16px"
    assert errors == [] and p.errors == []


def test_download_a_page_of_the_learner_with_its_picture(jspage, tmp_path):  # noqa: F811
    p = jspage
    open_item(p, "page-product")
    write(p, solution(p, "page-product"))
    _, folder = take(p, tmp_path)
    page, errors = opened(p, folder)
    page.wait_for_function("document.querySelector('img').naturalWidth === 600")
    assert page.locator("h1").inner_text() == "Pier lamp"
    assert page.evaluate("getComputedStyle(document.querySelector('#product')).display") == "grid"
    assert errors == [] and p.errors == []


def test_download_a_first_document_and_the_cart(jspage, tmp_path):  # noqa: F811
    p = jspage
    open_atlas(p)
    act(p, "atlas-open-atlas.company-page")
    p.fill("#atlasHtml", "<!doctype html>\n<html lang=\"en\"><head><title>Mine</title></head><body><h1>Mine</h1></body></html>")
    p.fill("#atlasCss", "h1 { color: rgb(1, 2, 3); }")
    _, folder = take(p, tmp_path)
    page, errors = opened(p, folder)
    assert page.title() == "Mine" and page.evaluate("getComputedStyle(document.querySelector('h1')).color") == "rgb(1, 2, 3)"
    act(p, "atlas-home")
    unfold_and_click(p, "atlas-lesson-open-atlas.js-dom-interactive-cart")
    p.fill("#atlasJsCode", "document.querySelector('#add-item').addEventListener('click', function () {\n  document.querySelector('#cart-status').textContent = 'It works';\n});")
    _, folder = take(p, tmp_path)
    page, more = opened(p, folder)
    page.click("#add-item")
    assert page.locator("#cart-status").inner_text() == "It works"
    assert errors == more == [] and p.errors == []


def test_no_button_where_there_is_no_page(jspage):  # noqa: F811
    p = jspage
    open_item(p, "git-first")
    assert p.locator('[data-action="atlas-take-page"]').count() == 0
