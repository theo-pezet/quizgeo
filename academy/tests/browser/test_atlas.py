"""ATLAS foundation (Module 0): local prototype, deterministic evaluation,
help/independent distinction, safe sandboxed preview, keyboard and responsive
behaviour. Runs in Chromium by default; PY_BROWSERS=firefox,webkit runs the
same tests in those engines too (Playwright WebKit, not Safari)."""
import os

import pytest

from conftest import act

BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
WORK_IDS = [
    "atlas.html-document",
    "atlas.html-headings",
    "atlas.html-sections-links",
    "atlas.html-accessibility",
    "atlas.css-selectors",
    "atlas.css-box-model",
    "atlas.company-page",
]


@pytest.fixture(scope="module", params=BROWSERS)
def atlas_browser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        b = kind.launch(**kwargs)
    except Exception as e:
        pytest.skip(f"{request.param} not available: {str(e).splitlines()[0][:120]}")
    b.kind = request.param
    yield b
    b.close()


@pytest.fixture
def apage(atlas_browser, base_url):
    # ATLAS is a local prototype disabled by default; tests explicitly opt in.
    ctx = atlas_browser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(base_url + "?atlas=1")
    p.wait_for_selector("#nav button")
    yield p
    ctx.close()


@pytest.fixture
def default_page(atlas_browser, base_url):
    ctx = atlas_browser.new_context(accept_downloads=True)
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.errors = []
    p.on("pageerror", lambda e: p.errors.append(str(e)))
    p.goto(base_url)
    p.wait_for_selector("#nav button")
    yield p
    ctx.close()


def open_atlas(p):
    act(p, "lab")
    p.locator('[data-action^="lab-"]', has_text="ATLAS").first.click()
    p.wait_for_selector('[data-action="atlas-open-atlas.html-document"]')


def open_work(p, work_id):
    open_atlas(p)
    act(p, f"atlas-open-{work_id}")
    p.wait_for_selector("#atlasHtml")


def solution(p, work_id):
    return p.evaluate(
        """async (id) => {
          const m = await import('/atlas/content.mjs');
          const w = m.atlasWorkItem(id);
          return { html: w.solutionHtml, css: w.solutionCss };
        }""",
        work_id,
    )


def fill_solution(p, work_id):
    sol = solution(p, work_id)
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"])


def preview_frame(p, ready_selector):
    """Return the sandboxed preview frame after its current srcdoc has parsed.

    Re-rendering replaces the iframe synchronously, but its new about:srcdoc
    document loads asynchronously: evaluating immediately can hit the initial
    empty document (no .card yet). Wait on a real element of the expected
    rendered document instead of adding an arbitrary sleep/timeout.
    """
    p.frame_locator("#atlasPreview").locator(ready_selector).first.wait_for()
    frame = next((f for f in p.frames if f != p.main_frame), None)
    assert frame is not None, "sandboxed ATLAS preview frame should exist"
    return frame


def test_atlas_disabled_by_default_and_no_direct_access(default_page):
    p = default_page
    assert "?atlas=1" not in p.url
    act(p, "lab")
    labs = p.inner_text("main")
    assert "Web Development" in labs and "Planned" in labs
    assert "ATLAS" not in labs
    assert p.locator('[data-action^="atlas-open-"]').count() == 0
    # Clicking the planned Web Development row only says it is planned.
    p.locator('[data-action^="lab-"]', has_text="Web Development").first.click()
    assert "Web Development is planned." in p.inner_text("#labNote")
    assert p.locator("#atlasHtml").count() == 0
    # A diverted action cannot open ATLAS or render its page.
    p.evaluate("""() => {
      const b = document.createElement('button');
      b.id = 'atlasDivertedAction';
      b.dataset.action = 'atlas-open-atlas.html-document';
      b.textContent = 'probe';
      document.body.appendChild(b);
      b.click();
    }""")
    assert p.locator("#atlasHtml").count() == 0
    assert "Build pages you can explain" not in p.inner_text("main")
    # The existing passport is unchanged and has no ATLAS section.
    act(p, "skill")
    assert p.locator("#atlasPassport").count() == 0
    assert "ATLAS · Web development" not in p.inner_text("main")
    assert p.evaluate("Object.keys(localStorage).filter((k) => k.toLowerCase().includes('atlas')).length") == 0
    assert p.errors == []


def test_atlas_disabled_on_simulated_hosted_origin_even_with_query(pw, base_url):
    """A non-local hosted origin cannot activate ATLAS with ?atlas=1."""
    import urllib.parse
    port = urllib.parse.urlparse(base_url).port
    try:
        browser = pw.chromium.launch(args=["--no-sandbox", "--host-resolver-rules=MAP skilltrail-qa.test 127.0.0.1"])
    except Exception as e:
        pytest.skip(f"chromium host-resolver simulation unavailable: {str(e).splitlines()[0][:120]}")
    try:
        p = browser.new_page()
        p.set_default_timeout(15000)
        p.errors = []
        p.on("pageerror", lambda e: p.errors.append(str(e)))
        p.goto(f"http://skilltrail-qa.test:{port}/?atlas=1")
        p.wait_for_selector("#nav button")
        act(p, "lab")
        labs = p.inner_text("main")
        assert "Web Development" in labs and "Planned" in labs
        assert "ATLAS" not in labs
        assert p.locator('[data-action^="atlas-open-"]').count() == 0
        p.evaluate("""() => {
          const b = document.createElement('button');
          b.dataset.action = 'atlas-open-atlas.html-document';
          document.body.appendChild(b);
          b.click();
        }""")
        assert p.locator("#atlasHtml").count() == 0
        assert "Build pages you can explain" not in p.inner_text("main")
        act(p, "skill")
        assert p.locator("#atlasPassport").count() == 0
        assert p.errors == []
    finally:
        browser.close()


def test_atlas_home_explains_prototype_roadmap_and_limits(apage):
    p = apage
    open_atlas(p)
    text = p.inner_text("main")
    assert "Build pages you can explain" in text
    assert "Foundation prototype — local only" in text
    assert "memory only" in text and "not included in Backup" in text
    assert "Public activation stays blocked" in text
    assert "Module 0 · HTML and CSS foundations" in text
    assert "HTML semantics and accessibility" in text
    assert "Professional projects" in text
    assert p.locator('[data-action^="atlas-open-"]').count() == 7
    assert "0 of 7 work items checked successfully" in p.inner_text("#atlasSessionSummary")
    # The lab catalog includes ATLAS as available and no longer lists a fake Web Development placeholder.
    act(p, "lab")
    labs = p.inner_text("main")
    assert "ATLAS" in labs and "Available" in labs
    assert "Web Development" not in labs
    assert p.errors == []


def test_atlas_all_work_items_starter_fails_and_solution_passes(apage):
    p = apage
    for work_id in WORK_IDS:
        open_work(p, work_id)
        assert p.locator("#atlasPreview").count() == 1
        assert p.locator("#atlasPreview").get_attribute("sandbox") == ""
        assert p.locator("#atlasPreview").get_attribute("title") == "ATLAS learner page preview"
        act(p, "atlas-check")
        assert p.inner_text("#atlasOutcomeTag") == "Not yet complete", work_id
        assert p.locator("#atlasChecks li.fail").count() >= 1, work_id
        assert p.locator("#atlasChecks li.pass").count() >= 1, work_id
        assert p.locator("#atlasDiagnostics").count() == 0, f"{work_id}: starter should be safe and supported"
        fill_solution(p, work_id)
        act(p, "atlas-check")
        assert p.inner_text("#atlasOutcomeTag") == "Solved on your own", f"{work_id}: {p.inner_text('#atlasFeedback')}"
        assert p.locator("#atlasChecks li.fail").count() == 0, f"{work_id}: {p.inner_text('#atlasChecks')}"
        assert p.locator("#atlasChecks li.pass").count() >= (13 if work_id == "atlas.company-page" else 4)
        assert p.locator("#atlasDiagnostics").count() == 0
        assert "No hint was opened" in p.inner_text("#atlasResultSummary")
        act(p, "atlas-home")
        assert p.locator('[data-action="atlas-open-atlas.html-document"]').count() == 1
        assert p.locator('[data-action^="atlas-open-"]').count() == 7
    assert p.errors == []


def test_atlas_hints_mark_guidance_and_never_count_as_independent(apage):
    p = apage
    open_work(p, "atlas.html-document")
    assert "No hint opened yet" in p.inner_text("#atlasHints")
    act(p, "atlas-hint")
    assert "Hint 1" in p.inner_text("#atlasHints")
    assert "Show hint 2 of 3" in p.inner_text("main")
    act(p, "atlas-hint")
    assert "Hint 2" in p.inner_text("#atlasHints")
    fill_solution(p, "atlas.html-document")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "2 hints opened before this check" in p.inner_text("#atlasResultSummary")
    assert "not independent success" in p.inner_text("#atlasResultSummary")
    # A fresh activity without help counts as independent.
    act(p, "atlas-home")
    act(p, "atlas-open-atlas.html-accessibility")
    fill_solution(p, "atlas.html-accessibility")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert "No hint was opened" in p.inner_text("#atlasResultSummary")
    # Hints after a successful check do not retroactively erase the past attempt,
    # but the next check is recorded with guidance.
    act(p, "atlas-hint")
    assert "Hint 1" in p.inner_text("#atlasHints")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved with guidance"
    assert "1 hint opened before this check" in p.inner_text("#atlasResultSummary")
    assert p.errors == []


def test_atlas_stays_in_memory_only_and_reload_clears_session(apage):
    p = apage
    baseline = p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))")
    open_work(p, "atlas.css-box-model")
    starter = p.evaluate("import('/atlas/content.mjs').then(m => m.atlasWorkItem('atlas.css-box-model').starterHtml)")
    fill_solution(p, "atlas.css-box-model")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert p.evaluate("Object.keys(localStorage).filter((k) => k.includes('atlas')).length") == 0
    assert p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))") == baseline
    p.reload()
    p.wait_for_selector("#nav button")
    open_atlas(p)
    assert "0 of 7 work items checked successfully" in p.inner_text("#atlasSessionSummary")
    act(p, "atlas-open-atlas.css-box-model")
    assert p.input_value("#atlasHtml") == starter
    assert p.locator("#atlasOutcomeTag").count() == 0
    assert p.errors == []


def test_atlas_preview_reflects_solution_css_in_sandbox(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    fill_solution(p, "atlas.css-box-model")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    styles = frame.evaluate("""() => {
      const card = document.querySelector('.card');
      const s = getComputedStyle(card);
      const body = getComputedStyle(document.body);
      return { boxSizing: s.boxSizing, padding: s.paddingTop, border: s.borderTopWidth, margin: s.marginTop, bodyColor: body.color };
    }""")
    assert styles["boxSizing"] == "border-box"
    assert styles["padding"] == "24px"
    assert styles["border"] == "1px"
    assert styles["margin"] == "24px"
    assert styles["bodyColor"] == "rgb(32, 40, 43)"
    assert frame.locator("text=Plan your visit").count() == 1
    assert p.errors == []


def test_atlas_cascade_declaration_order_matches_evaluation_and_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    # padding-top 40px is cancelled by the later padding: 0 in the same rule.
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"].replace("padding: 24px;", "padding-top: 40px;\n  padding: 0;"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text=".card padding").count() == 1
    frame = preview_frame(p, ".card")
    styles = frame.evaluate("""() => {
      const s = getComputedStyle(document.querySelector('.card'));
      return { top: s.paddingTop, right: s.paddingRight, bottom: s.paddingBottom, left: s.paddingLeft };
    }""")
    assert styles == {"top": "0px", "right": "0px", "bottom": "0px", "left": "0px"}
    # Legitimate alternative: repeated padding, last declaration wins in both evaluator and real preview.
    p.fill("#atlasCss", sol["css"].replace("padding: 24px;", "padding: 4px;\n  padding: 24px;"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).paddingTop") == "24px"
    assert p.errors == []


def test_atlas_invisible_inherited_text_is_refused_and_visible_in_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"] + "\nbody { font-size: 0; }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text="No contradictory CSS").count() == 1
    frame = preview_frame(p, ".card")
    size = frame.evaluate("""() => ({
      body: getComputedStyle(document.body).fontSize,
      card: getComputedStyle(document.querySelector('.card')).fontSize,
      hasText: document.querySelector('.card').textContent.includes('Plan your visit'),
    })""")
    assert size == {"body": "0px", "card": "0px", "hasText": True}
    # Legitimate alternative: positive inherited size renders and passes.
    p.fill("#atlasCss", sol["css"] + "\nbody { font-size: 16px; }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).fontSize") == "16px"
    assert p.errors == []


def test_atlas_transparent_colours_are_refused_and_reflected_in_preview(apage):
    p = apage
    open_work(p, "atlas.css-box-model")
    sol = solution(p, "atlas.css-box-model")
    p.fill("#atlasHtml", sol["html"])
    p.fill("#atlasCss", sol["css"].replace("border: 1px solid #d6dde0;", "border: 2px solid rgba(0,0,0,0);"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text=".card visible border").count() == 1
    frame = preview_frame(p, ".card")
    border = frame.evaluate("""() => {
      const s = getComputedStyle(document.querySelector('.card'));
      return { width: s.borderTopWidth, style: s.borderTopStyle, color: s.borderTopColor };
    }""")
    assert border == {"width": "2px", "style": "solid", "color": "rgba(0, 0, 0, 0)"}
    # Visible alpha > 0 border passes and renders its real colour.
    p.fill("#atlasCss", sol["css"].replace("border: 1px solid #d6dde0;", "border: 2px solid rgba(0,0,0,0.2);"))
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    frame = preview_frame(p, ".card")
    assert frame.evaluate("getComputedStyle(document.querySelector('.card')).borderTopColor") == "rgba(0, 0, 0, 0.2)"
    # Link colour rgba(...,0) in css-selectors is refused and rendered transparent.
    open_work(p, "atlas.css-selectors")
    sel = solution(p, "atlas.css-selectors")
    p.fill("#atlasHtml", sel["html"])
    p.fill("#atlasCss", sel["css"] + "\na { color: rgba(0,0,0,0); }\n")
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    assert p.locator("#atlasChecks li.fail", has_text="a visible color").count() == 1
    frame = preview_frame(p, ".site-header")
    assert frame.evaluate("getComputedStyle(document.querySelector('a')).color") == "rgba(0, 0, 0, 0)"
    assert p.errors == []


def test_atlas_body_class_shared_between_evaluation_and_preview(apage):
    p = apage
    open_work(p, "atlas.css-selectors")
    sel = solution(p, "atlas.css-selectors")
    html = sel["html"].replace("<body>", '<body class="design">')
    css = sel["css"].replace("body {", "body.design {").replace("color: #20282b;", "color: #123456;")
    p.fill("#atlasHtml", html)
    p.fill("#atlasCss", css)
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    assert p.locator("#atlasChecks li.fail").count() == 0
    frame = preview_frame(p, ".site-header")
    state = frame.evaluate("""() => ({
      bodyClass: document.body.className,
      bodyColor: getComputedStyle(document.body).color,
    })""")
    assert state == {"bodyClass": "design", "bodyColor": "rgb(18, 52, 86)"}
    assert p.errors == []


def test_atlas_keyboard_shortcut_responsive_and_accessible_controls(apage):
    p = apage
    open_atlas(p)
    p.set_viewport_size({"width": 320, "height": 720})
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    act(p, "atlas-open-atlas.css-selectors")
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    # Labels and keyboard activation of the editor/button.
    assert p.locator('label[for="atlasHtml"]').inner_text() == "HTML"
    assert p.locator('label[for="atlasCss"]').inner_text() == "CSS"
    p.locator("#atlasHtml").focus()
    fill_solution(p, "atlas.css-selectors")
    p.locator("#atlasHtml").focus()
    p.keyboard.press("Control+Enter")
    assert p.inner_text("#atlasOutcomeTag") == "Solved on your own"
    # Native button activates with Enter from the keyboard.
    p.locator('[data-action="atlas-hint"]').first.focus()
    p.keyboard.press("Enter")
    assert "Hint 1" in p.inner_text("#atlasHints")
    box = p.locator("#atlasPreview").bounding_box()
    assert box and box["width"] <= 320 and box["height"] > 0
    p.set_viewport_size({"width": 1280, "height": 900})
    p.locator('[data-action="atlas-home"]').first.click()
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert p.errors == []


def test_atlas_malicious_content_is_sanitized_and_cannot_escape_the_sandbox(apage):
    p = apage
    ctx = p.context
    base_url = p.url
    baseline_storage = p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))")
    requests, dialogs, downloads, popups = [], [], [], []
    p.on("request", lambda r: requests.append(r.url))
    p.on("dialog", lambda d: (dialogs.append(d.message), d.dismiss()))
    p.on("download", lambda d: downloads.append(d.suggested_filename))
    ctx.on("page", lambda pg: popups.append(pg.url))
    open_work(p, "atlas.html-document")
    requests.clear()
    payload_html = """<!doctype html>
<html>
  <head>
    <title>unsafe</title>
    <meta http-equiv="refresh" content="0;url=http://127.0.0.1:9/refresh">
    <link rel="stylesheet" href="http://127.0.0.1:9/link.css">
  </head>
  <body onload="window.__atlasXss=1">
    <script>window.__atlasXss=1; parent.postMessage('x','*');</script>
    <img src="http://127.0.0.1:9/img.png" onerror="window.__atlasXss=1">
    <svg onload="window.__atlasXss=1"><script>window.__atlasXss=1</script></svg>
    <iframe src="http://127.0.0.1:9/frame"></iframe>
    <object data="http://127.0.0.1:9/object"></object>
    <form action="http://127.0.0.1:9/form"><input name="q"><button formaction="http://127.0.0.1:9/button">Go</button></form>
    <a id="ext" href="http://127.0.0.1:9/ext" onclick="window.__atlasXss=1">External</a>
    <a id="js" href="javascript:alert(1)">JS</a>
    <a id="internal" href="#ok">Internal</a>
    <section id="ok" onclick="window.__atlasXss=1" style="background:url(http://127.0.0.1:9/bg.png)">Safe text</section>
  </body>
</html>"""
    payload_css = """body { color: #20282b; background: url(http://127.0.0.1:9/bg.png); }
@import url("http://127.0.0.1:9/import.css");
a { color: expression(alert(1)); }
@font-face { font-family: Evil; src: url("http://127.0.0.1:9/f.woff2"); }
"""
    p.fill("#atlasHtml", payload_html)
    p.fill("#atlasCss", payload_css)
    act(p, "atlas-check")
    assert p.inner_text("#atlasOutcomeTag") == "Not yet complete"
    diag = p.inner_text("#atlasDiagnostics")
    assert "removed" in diag and "unsafe HTML" in diag and "@import" in diag and "event attributes" in diag
    assert p.locator("#atlasChecks li.fail").count() >= 1
    assert p.locator("#atlasChecks li.fail", has_text="Safe, supported HTML and CSS").count() == 1
    # No request to the synthetic targets, no dialog, popup or download.
    assert not [u for u in requests if "127.0.0.1:9" in u or "evil" in u], requests
    assert dialogs == [] and downloads == [] and popups == []
    assert p.evaluate("window.__atlasXss") is None
    assert p.url == base_url
    assert p.evaluate("Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]))") == baseline_storage
    frame = preview_frame(p, "#ok")
    # The frame has its own strict CSP and contains only sanitized markup.
    csp = frame.evaluate("document.querySelector('meta[http-equiv=\"Content-Security-Policy\"]').content")
    assert "default-src 'none'" in csp and "script-src 'none'" in csp
    frame_state = frame.evaluate("""() => ({
      html: document.documentElement.outerHTML,
      text: document.body.innerText,
      dangerous: document.querySelectorAll('script,iframe,img,svg,form,input,button,object,embed').length,
      events: document.querySelectorAll('[onclick],[onload],[onerror],[onmouseover]').length,
      styled: document.querySelectorAll('[style]').length,
      links: [...document.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href')]),
      internalHref: document.querySelector('#internal')?.getAttribute('href'),
      safeText: document.querySelector('#ok')?.textContent,
      background: getComputedStyle(document.body).backgroundImage,
      color: getComputedStyle(document.body).color,
      xss: window.__atlasXss,
    })""")
    assert " ".join(frame_state["text"].split()) == "External JS Internal Safe text"
    assert frame_state["dangerous"] == 0 and frame_state["events"] == 0 and frame_state["styled"] == 0
    assert frame_state["internalHref"] == "#ok"
    assert frame_state["safeText"] == "Safe text"
    assert frame_state["background"] == "none"
    assert frame_state["color"] == "rgb(32, 40, 43)"
    assert frame_state["xss"] is None
    assert "127.0.0.1:9" not in frame_state["html"] and "javascript:" not in frame_state["html"]
    assert "@import" not in frame_state["html"] and "expression" not in frame_state["html"]
    # Storage and parent DOM are unreachable from the sandboxed unique origin.
    isolation = frame.evaluate("""() => {
      const out = {};
      try { localStorage.setItem('x', '1'); out.storage = 'accessible'; } catch (e) { out.storage = e.name; }
      try { out.parentDoc = window.parent.document.body.textContent.slice(0, 20); } catch (e) { out.parentDoc = e.name; }
      try { out.cookie = document.cookie; } catch (e) { out.cookie = e.name; }
      return out;
    }""")
    assert isolation["storage"] == "SecurityError"
    assert isolation["parentDoc"] == "SecurityError"
    assert isolation["cookie"] in ("", "SecurityError")
    # Clicking the only surviving link is an internal fragment navigation; top URL is untouched.
    frame.evaluate("document.querySelector('#internal').click()")
    assert p.url == base_url
    assert dialogs == [] and downloads == [] and popups == []
    assert not [u for u in requests if "127.0.0.1:9" in u], requests
    assert p.errors == []
