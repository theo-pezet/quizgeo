"""“This changes nothing”: a real browser is asked. The page is drawn with the
line and without it: same picture. With the advice followed, the picture moves."""
import json
from pathlib import Path
from urllib.parse import quote

from phone import open_item_on_phone
from test_atlas_forms import write
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_atlas_start import check

EXAMPLES = json.loads((Path(__file__).parents[1] / "atlas-no-effect.json").read_text())
LAMP = "data:image/svg+xml," + quote("<svg xmlns='http://www.w3.org/2000/svg' width='80' height='80'><rect width='80' height='80' fill='teal'/><circle cx='40' cy='10' r='9' fill='gold'/></svg>")


def test_a_browser_agrees(browser):
    p = browser.new_page(viewport={"width": 600, "height": 400})
    try:
        def draw(html, css):
            p.set_content(f"<!doctype html><style>{css}</style>" + html.replace('"lamp.svg"', f'"{LAMP}"'))
            assert p.evaluate("[...document.images].every((i) => i.naturalWidth > 0)")
            return p.screenshot(animations="disabled")

        for e in EXAMPLES:
            assert e["line"] in e["css"], e["css"]
            without = draw(e["html"], e["css"].replace(e["line"], ""))
            assert draw(e["html"], e["css"]) == without, e["css"]
            if e["right"]:
                assert draw(e["html"], e["right"]) != without, e["right"]
    finally:
        p.close()


def test_the_learner_reads_it_after_a_failed_check(jspage):  # noqa: F811
    p = jspage
    p.set_viewport_size({"width": 390, "height": 844})
    open_item_on_phone(p, "start-colours")
    code = p.locator("#formsCode").input_value()
    assert "</style>" in code
    write(p, code.replace("</style>", ".nowhere { color: teal; }\n</style>"))
    check(p)
    p.locator("#logicSlip", has_text="No tag of the page fits “.nowhere”").wait_for()
    assert p.evaluate("document.documentElement.scrollWidth") <= 390
    assert p.errors == []
