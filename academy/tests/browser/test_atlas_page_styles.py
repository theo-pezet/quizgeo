"""The correctors of Modules 0, 0A, 1 and 1B read the CSS themselves. A real
browser must see the same page: same elements, same rules that win, same colours."""
import json
import pathlib
import subprocess

from test_atlas_js import js_browser  # noqa: F401

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
COMPARE = """([want, colours]) => {
  const gaps = [], all = [...document.querySelectorAll(want.tags[0] === "body" ? "body, body *" : "body *")].filter((e) => e.localName !== "style");
  const tags = all.map((e) => e.localName);
  if (JSON.stringify(tags) !== JSON.stringify(want.tags)) return [["elements", tags.join(" "), want.tags.join(" ")]];
  const seen = (e) => { const style = getComputedStyle(e); return Object.fromEntries([...style].map((name) => [name, style.getPropertyValue(name)])); };
  const numbers = (value) => (value.match(/[\\d.]+/g) ?? []).map(Number);
  const far = (a, b) => a.some((x, i) => Math.abs(x - b[i]) > 1.5);
  // Rules of the page itself, without the layer of the preview.
  const ruled = (e) => [...document.styleSheets].flatMap((s) => [...s.cssRules]).flatMap((r) => (r.media ? (matchMedia(r.media.mediaText).matches ? [...r.cssRules] : []) : [r])).slice(want.base).some((r) => e.matches(r.selectorText));
  all.forEach((e, i) => {
    if (tags[i] === "body") return; // the preview gives it colours and margins of its own
    // WebKit keeps the first size of the root for an option it never draws, until it reads it again.
    if (tags[i] === "option") e.style.setProperty("--again", "1");
    const read = want.read[i], own = colours ? read.own : read, written = e.getAttribute("style"), before = seen(e);
    // Written again on the element, what the corrector read must change nothing.
    for (const [name, value] of own) e.style.setProperty(name, value, "important");
    const after = seen(e);
    if (written === null || tags[i] === "option") e.removeAttribute("style");
    for (const name in before) if (before[name] !== after[name]) gaps.push([tags[i], name, before[name], after[name]]);
    if (!colours) { if (ruled(e) !== own.length > 0) gaps.push([tags[i], "a rule is not seen", JSON.stringify(own)]); return; }
    if (["select", "option", "optgroup"].includes(tags[i])) return; // each browser has its own
    if (["radio", "checkbox"].includes(e.type)) return; // no text to colour: Firefox gives them the colour of the page, Chrome black
    if (read.color && far(read.color, numbers(before.color))) gaps.push([tags[i], "color", before.color, read.color.join()]);
    if (["input", "button", "textarea"].includes(tags[i])) return;
    let node = e, shown = "rgb(255, 255, 255)";
    for (; node; node = node.parentElement) { const value = getComputedStyle(node).backgroundColor; if (!/, 0\\)$/.test(value) && value !== "transparent") { shown = value; break; } }
    if (read.background && far(read.background, numbers(shown))) gaps.push([tags[i], "background", shown, read.background.join()]);
  });
  return gaps;
}"""


def test_the_correctors_read_a_page_as_the_browser_does(js_browser):  # noqa: F811
    cases = json.loads(subprocess.run(["node", "tests/page-style-cases.mjs"], cwd=ACADEMY, capture_output=True, text=True, check=True, timeout=60).stdout)
    assert len(cases["modules01"]) >= 100 and len(cases["pages"]) >= 130
    gaps = []
    for index, width in enumerate(cases["widths"]):
        page = js_browser.new_page(viewport={"width": width, "height": 800})
        for part in ("modules01", "pages"):
            for case in cases[part]:
                page.emulate_media(color_scheme=case.get("scheme", "light"))
                page.set_content(case["html"])
                found = page.evaluate(COMPARE, [{"tags": case["tags"], "read": case["read"][index], "base": 1}, part == "pages"])
                gaps += [(case["id"], width, *gap) for gap in found]
        page.close()
    assert gaps == [], (len(gaps), gaps[:8])


def test_a_rule_for_everything_wins_over_the_plain_look(js_browser):  # noqa: F811
    """“* { margin: 0; padding: 0 }” is the first line of many style sheets (D-329)."""
    made = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
      import { renderPreviewDocument } from "./atlas/render.mjs"; import { pagePreview } from "./atlas/page-engine.mjs";
      const css = "* { padding: 0; font-size: 20px; }";
      console.log(JSON.stringify([renderPreviewDocument({ html: "<main><p>Lamp</p></main>", css }).srcdoc, pagePreview(`<style>${css}</style><main><p>Lamp</p><button>Add</button></main>`)].map((x) => (typeof x === "string" ? x : x.srcdoc))));
    """], cwd=ACADEMY, capture_output=True, text=True, check=True).stdout)
    page = js_browser.new_page()
    for html in made:
        page.set_content(html)
        assert page.evaluate("[getComputedStyle(document.body).paddingTop, getComputedStyle(document.body).backgroundColor, ...[...document.querySelectorAll('button')].map((b) => getComputedStyle(b).fontSize)].join()").startswith("0px,rgb(255, 255, 255)")
    assert page.evaluate("getComputedStyle(document.querySelector('button')).fontSize") == "20px"
    page.close()
