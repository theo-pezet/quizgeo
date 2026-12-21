"""SENTIER V2 INTEGRATION 01 — Lot 1 visual identity, browser checks.

Verifies the frozen Sentier V2 palette under light/dark, consistency between
the historical `.dark` class and `data-theme`, persisted preference and early
bootstrap, local OFL fonts, single orange primary action, keyboard focus ring,
computed AA contrast on the live screens, responsive widths and the isolation
of the learner's ATLAS preview from Academy theme tokens.

Runs in Chromium by default; set PY_BROWSERS=firefox,webkit to run the same
tests in other Playwright engines (WebKit Playwright is not Safari).
"""
import importlib.util
import json
import os
import pathlib
import time

import pytest

from conftest import act

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
BROWSERS = [b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b]
ACTION = "rgb(179, 64, 26)"       # light --action #B3401A
ACTION_DARK = "rgb(255, 122, 69)"  # dark --action #FF7A45
BRAND_SOFT_DARK = "rgb(58, 36, 25)"  # dark --brand-soft #3A2419
FOCUS_LIGHT = "rgb(46, 42, 107)"  # light --focus #2E2A6B
FOCUS_DARK = "rgb(173, 166, 255)"  # dark --focus #ADA6FF


def _load_server():
    spec = importlib.util.spec_from_file_location("serve_atlas_js", ACADEMY / "tools" / "serve-atlas-js.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_atlas_js = _load_server()


@pytest.fixture(scope="module")
def sentier_origins():
    academy, python_runner, js_runner, servers = serve_atlas_js.start(0, 0, 0)
    yield {"academy": academy, "pythonRunner": python_runner, "jsRunner": js_runner}
    serve_atlas_js.stop(servers)


@pytest.fixture(scope="module", params=BROWSERS)
def sentier_browser(request, pw):
    kind = getattr(pw, request.param)
    kwargs = {}
    if request.param == "chromium":
        kwargs["args"] = ["--no-sandbox"]
        if os.environ.get("CHROME_PATH"):
            kwargs["executable_path"] = os.environ["CHROME_PATH"]
    try:
        browser = kind.launch(**kwargs)
    except Exception as exc:
        pytest.skip(f"{request.param} not available: {str(exc).splitlines()[0][:120]}")
    browser.sentier_kind = request.param
    yield browser
    browser.close()


def _make_page(context, url):
    page = context.new_page()
    page.set_default_timeout(15000)
    page.errors = []
    page.requests = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.on("request", lambda r: page.requests.append(r.url))
    page.goto(url)
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(250)
    return page


@pytest.fixture
def spage(sentier_browser, sentier_origins):
    context = sentier_browser.new_context(accept_downloads=True)
    page = _make_page(context, sentier_origins["academy"] + "/?atlas=1&atlas-js=1")
    yield page
    context.close()


def wait_until(page, expr, timeout=15000, interval=0.05):
    end = time.time() + timeout / 1000
    last = None
    while time.time() < end:
        try:
            last = page.evaluate(expr)
            if last:
                return last
        except Exception as exc:
            last = exc
        time.sleep(interval)
    raise AssertionError(f"timed out waiting for {expr}; last={last!r}")


def click_until(page, css, selector, timeout=15000, attempts=6):
    last = None
    for _ in range(attempts):
        try:
            page.locator(css).first.click(timeout=3000)
            page.wait_for_selector(selector, timeout=timeout)
            return
        except Exception as exc:
            last = exc
            page.wait_for_timeout(150)
    raise AssertionError(f"could not reach {selector!r} after clicking {css!r}: {last}")


def open_lab(page, label):
    click_until(page, '[data-action="lab"]:visible', '[data-action^="lab-"]')
    if label:
        page.locator('[data-action^="lab-"]', has_text=label).first.click()
    else:
        act(page, "lab-0")


def open_finance_workspace(page):
    open_lab(page, "")
    act(page, "l-chapter-acquisition")
    act(page, "l-lesson-acq.cac")
    act(page, "mode-train")
    page.wait_for_selector("#answers")


def open_spreadsheet(page):
    open_lab(page, "")
    act(page, "l-chapter-business")
    act(page, "l-lesson-fin.sheet")
    act(page, "l-tab-practice")
    page.wait_for_selector("table.sheet")


def open_python_overview(page):
    open_lab(page, "Python Workspace")
    page.wait_for_selector('[data-action="py-open-py0.ctr"]')


def open_atlas_module(page):
    open_lab(page, "ATLAS")
    page.wait_for_selector('[data-action="atlas-open-atlas.css-box-model"]')


def open_atlas_html(page):
    open_atlas_module(page)
    act(page, "atlas-open-atlas.css-box-model")
    page.wait_for_selector("#atlasHtml")


def open_atlas_js(page):
    open_atlas_module(page)
    wait_until(page, "!!document.querySelector('#atlasJsEntryPanel [data-action=\"atlas-js-open\"]')", 15000)
    act(page, "atlas-js-open")
    page.wait_for_selector("#atlasJsCode")
    wait_until(page, "!document.getElementById('atlasJsRun')?.disabled")


def open_backup(page):
    act(page, "backup")
    page.wait_for_selector("#exportPanel")


def theme_state(page):
    return page.evaluate(
        """() => {
          const s = getComputedStyle(document.body);
          const rs = getComputedStyle(document.documentElement);
          return {
            dataTheme: document.documentElement.getAttribute('data-theme'),
            bodyDark: document.body.classList.contains('dark'),
            bg: s.backgroundColor, ink: s.color, fontFamily: s.fontFamily,
            varBg: rs.getPropertyValue('--bg').trim(), varSurface: s.getPropertyValue('--surface').trim(),
            varAction: s.getPropertyValue('--action').trim(), varInk: s.getPropertyValue('--ink').trim(),
            paper: s.getPropertyValue('--paper').trim(), accent: s.getPropertyValue('--accent').trim(),
            muted: s.getPropertyValue('--muted').trim(), soft: s.getPropertyValue('--soft').trim(), side: s.getPropertyValue('--side').trim(),
            radiusM: rs.getPropertyValue('--radius-m').trim(), space4: rs.getPropertyValue('--space-4').trim(),
          };
        }"""
    )


def visible_orange_buttons(page):
    return page.evaluate(
        """() => [...document.querySelectorAll('button, .btn')].filter((e) => {
          const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
          return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden' &&
            (s.backgroundColor === 'rgb(179, 64, 26)' || s.backgroundColor === 'rgb(255, 122, 69)');
        }).map((e) => ({ text: (e.innerText || '').trim(), action: e.dataset.action || e.id || '', bg: getComputedStyle(e).backgroundColor, color: getComputedStyle(e).color }))"""
    )


CONTRAST = """() => {
  const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
  const bg = e => { while (e) { const c = getComputedStyle(e).backgroundColor; if (c && !c.endsWith(', 0)') && c !== 'transparent') return c; e = e.parentElement } return 'rgb(255,255,255)' };
  const bad = [];
  for (const e of document.querySelectorAll('main *, nav *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden') continue;
    const a = lum(s.color), b = lum(bg(e)); const r = (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    const big = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (r < (big ? 3 : 4.5)) bad.push(e.tagName + ' ' + r.toFixed(2) + ' ' + e.textContent.trim().slice(0, 30));
  }
  return bad;
}"""


def test_sentier_tokens_fonts_theme_persistence_and_legacy_class(spage, sentier_origins):
    page = spage
    # Default light theme (Playwright prefers light) from the early bootstrap.
    state = theme_state(page)
    assert state["dataTheme"] == "light" and state["bodyDark"] is False
    assert state["bg"] == "rgb(251, 248, 242)" and state["ink"] == "rgb(31, 27, 46)"
    assert state["fontFamily"].split(",")[0].strip().strip('"') == "Nunito Sans"
    head = page.evaluate("(() => { const s = getComputedStyle(document.querySelector('h1')); return { font: s.fontFamily, weight: s.fontWeight }; })()")
    assert head["font"].split(",")[0].strip().strip('"') == "Nunito" and head["weight"] == "900"
    assert state["varBg"] == "#FBF8F2" and state["varSurface"] == "#FFFFFF" and state["varAction"] == "#B3401A" and state["varInk"] == "#1F1B2E"
    assert state["radiusM"] == "12px" and state["space4"] == "16px"
    assert (state["paper"], state["accent"], state["muted"], state["soft"], state["side"]) == ("#FFFFFF", "#B3401A", "#5E5A70", "#F4EEE3", "#F4EEE3")
    fonts = page.evaluate(
        """async () => {
          await Promise.all([
            document.fonts.load('900 24px Nunito'), document.fonts.load('400 15px "Nunito Sans"'), document.fonts.load('400 14px "JetBrains Mono"'),
          ]);
          await document.fonts.ready;
          return {
            nunito: document.fonts.check('900 24px Nunito'), nunitoSans: document.fonts.check('400 15px "Nunito Sans"'),
            jetbrains: document.fonts.check('400 14px "JetBrains Mono"'), status: document.fonts.status,
          };
        }"""
    )
    assert fonts == {"nunito": True, "nunitoSans": True, "jetbrains": True, "status": "loaded"}
    local_requests = [u for u in page.requests if "/fonts/" in u]
    assert local_requests and all(u.startswith(sentier_origins["academy"] + "/fonts/") for u in local_requests)
    assert all(u.startswith(("http://127.0.0.1:", "http://localhost:")) for u in page.requests)

    # Historical preference key preserved: dark after reload.
    page.evaluate("localStorage.setItem('skilltrail.academy.prefs.theme', 'dark')")
    page.reload()
    page.wait_for_selector("#nav button")
    dark = theme_state(page)
    assert dark["dataTheme"] == "dark" and dark["bodyDark"] is True
    assert dark["bg"] == "rgb(22, 20, 28)" and dark["ink"] == "rgb(243, 239, 232)"
    assert dark["varBg"] == "#16141C" and dark["varSurface"] == "#1F1C27" and dark["varAction"] == "#FF7A45" and dark["varInk"] == "#F3EFE8"
    assert (dark["paper"], dark["accent"], dark["muted"], dark["soft"], dark["side"]) == ("#1F1C27", "#FF7A45", "#ABA5B8", "#29253A", "#29253A")

    # Toggle writes the same key and updates both mechanisms; survives reload.
    before_keys = set(page.evaluate("Object.keys(localStorage)"))
    act(page, "theme")
    light = theme_state(page)
    assert light["dataTheme"] == "light" and light["bodyDark"] is False
    assert page.evaluate("localStorage.getItem('skilltrail.academy.prefs.theme')") == "light"
    after_keys = set(page.evaluate("Object.keys(localStorage)"))
    assert after_keys - before_keys <= {"skilltrail.academy.prefs.theme"}
    assert not any(k.startswith("skilltrail.academy.prefs.") and k != "skilltrail.academy.prefs.theme" for k in after_keys)
    page.reload()
    page.wait_for_selector("#nav button")
    assert theme_state(page)["dataTheme"] == "light" and theme_state(page)["bodyDark"] is False

    # Legacy `.dark` class alone still switches to the frozen dark tokens.
    page.evaluate("document.body.classList.add('dark')")
    legacy = theme_state(page)
    assert legacy["bg"] == "rgb(22, 20, 28)" and legacy["ink"] == "rgb(243, 239, 232)"
    assert legacy["paper"] == "#1F1C27" and legacy["accent"] == "#FF7A45"
    page.evaluate("document.body.classList.remove('dark')")
    assert theme_state(page)["bg"] == "rgb(251, 248, 242)"
    assert page.errors == []


def test_sentier_theme_bootstrap_before_application_module(sentier_browser, sentier_origins):
    context = sentier_browser.new_context()
    context.add_init_script("try { localStorage.setItem('skilltrail.academy.prefs.theme', 'dark'); } catch (e) {}")
    page = context.new_page()
    page.route("**/academy.mjs", lambda route: route.abort())
    page.goto(sentier_origins["academy"] + "/", wait_until="domcontentloaded")
    page.wait_for_timeout(300)
    state = page.evaluate(
        """() => ({ theme: document.documentElement.getAttribute('data-theme'), dark: document.body.classList.contains('dark'),
          bg: getComputedStyle(document.body).backgroundColor, ink: getComputedStyle(document.body).color,
          nav: !!document.querySelector('#nav button') })"""
    )
    assert state["theme"] == "dark" and state["dark"] is False and state["nav"] is False
    assert state["bg"] == "rgb(22, 20, 28)" and state["ink"] == "rgb(243, 239, 232)"
    context.close()

    # Saved light preference wins over a dark system setting (same key, values unchanged).
    context = sentier_browser.new_context(color_scheme="dark")
    context.add_init_script("try { localStorage.setItem('skilltrail.academy.prefs.theme', 'light'); } catch (e) {}")
    page = context.new_page()
    page.route("**/academy.mjs", lambda route: route.abort())
    page.goto(sentier_origins["academy"] + "/", wait_until="domcontentloaded")
    page.wait_for_timeout(200)
    state = page.evaluate("() => ({ theme: document.documentElement.getAttribute('data-theme'), bg: getComputedStyle(document.body).backgroundColor })")
    assert state == {"theme": "light", "bg": "rgb(251, 248, 242)"}
    context.close()


def test_sentier_single_primary_action_and_selected_states(spage):
    page = spage
    # Overview: one orange primary (programme card); feature CTA stays secondary.
    assert [b["text"] for b in visible_orange_buttons(page)] == ["Start: Fractions and ratios →"]
    feature = page.evaluate("(() => { const b = [...document.querySelectorAll('.feature .btn')].find(x => x.innerText.includes('Explore lesson')); const s = getComputedStyle(b); return { bg: s.backgroundColor, color: s.color }; })()")
    assert feature["bg"] == "rgb(255, 255, 255)" and feature["color"] == "rgb(31, 27, 46)"
    page.click('[data-action="mission"]:visible')
    page.wait_for_selector("#main h1")
    assert [b["text"] for b in visible_orange_buttons(page)] == ["Open mission"]
    open_finance_workspace(page)
    assert [b["text"] for b in visible_orange_buttons(page)] == ["Check answer"]
    open_atlas_html(page)
    orange = visible_orange_buttons(page)
    assert [b["text"] for b in orange] == ["Check my work"]
    assert orange[0]["color"] == "rgb(255, 255, 255)"
    fit = page.evaluate("(() => { const b = document.querySelector('#atlasPreviewWidths .btn.primary'); const s = getComputedStyle(b); return { text: b.innerText, bg: s.backgroundColor, color: s.color }; })()")
    assert fit["text"] == "Fit panel" and fit["bg"] == "rgb(252, 233, 223)" and fit["color"] == "rgb(138, 47, 18)"
    act(page, "atlas-preview-width-desktop")
    selected = page.evaluate("(() => { const b = document.querySelector('[data-action=\"atlas-preview-width-desktop\"]'); const s = getComputedStyle(b); return { bg: s.backgroundColor, color: s.color }; })()")
    assert selected == {"bg": "rgb(252, 233, 223)", "color": "rgb(138, 47, 18)"}
    assert [b["text"] for b in visible_orange_buttons(page)] == ["Check my work"]
    open_atlas_js(page)
    orange = visible_orange_buttons(page)
    assert [b["text"] for b in orange] == ["Run tests"]
    assert orange[0]["color"] == "rgb(255, 255, 255)"
    run_style = page.evaluate("(() => { const s = getComputedStyle(document.getElementById('atlasJsRun')); return { bg: s.backgroundColor, color: s.color }; })()")
    assert run_style == {"bg": "rgb(255, 255, 255)", "color": "rgb(31, 27, 46)"}
    open_backup(page)
    assert [b["text"] for b in visible_orange_buttons(page)] == ["Export all my Skilltrail data (global v2)"]
    assert page.errors == []


def test_sentier_keyboard_focus_ring_contrast_and_syntax_colours(spage):
    page = spage
    # Keyboard Tab shows the Sentier focus ring (3px, --focus).
    page.evaluate("document.activeElement?.blur?.()")
    page.keyboard.press("Tab")
    focus = page.evaluate(
        """() => { const el = document.activeElement; const s = getComputedStyle(el);
          return { tag: el.tagName, visible: el.matches(':focus-visible'), width: s.outlineWidth, style: s.outlineStyle, color: s.outlineColor }; }"""
    )
    assert focus["visible"] is True and focus["width"] == "3px" and focus["style"] == "solid" and focus["color"] == FOCUS_LIGHT

    def check_screens(theme):
        origin = "/".join(page.url.split("/")[:3])
        for name, nav in (
            ("home", lambda: act(page, "home")),
            ("missions", lambda: act(page, "mission")),
            ("backup", lambda: open_backup(page)),
            ("finance_workspace", lambda: open_finance_workspace(page)),
            ("python_overview", lambda: open_python_overview(page)),
            ("atlas_html", lambda: (page.goto(origin + "/?atlas=1&atlas-js=1"), page.wait_for_selector("#nav button"), page.wait_for_timeout(200), open_atlas_html(page))),
        ):
            nav()
            page.wait_for_timeout(150)
            bad = page.evaluate(CONTRAST)
            assert bad == [], f"{theme} {name}: {bad[:5]}"

    check_screens("light")
    act(page, "theme")
    assert theme_state(page)["dataTheme"] == "dark" and theme_state(page)["bodyDark"] is True
    check_screens("dark")
    page.evaluate("document.activeElement?.blur?.()")
    page.keyboard.press("Tab")
    dark_focus = page.evaluate("(() => { const s = getComputedStyle(document.activeElement); return { visible: document.activeElement.matches(':focus-visible'), width: s.outlineWidth, style: s.outlineStyle, color: s.outlineColor }; })()")
    assert dark_focus == {"visible": True, "width": "3px", "style": "solid", "color": FOCUS_DARK}

    # Editor syntax tokens use --c-* on --code-bg with computed AA contrast in both themes.
    expected = {
        "light": {
            "keyword": "rgb(122, 46, 158)", "string": "rgb(31, 122, 77)", "number": "rgb(179, 64, 26)",
            "comment": "rgb(111, 106, 126)", "fn": "rgb(46, 42, 107)",
        },
        "dark": {
            "keyword": "rgb(214, 166, 255)", "string": "rgb(126, 226, 176)", "number": "rgb(255, 176, 140)",
            "comment": "rgb(143, 137, 163)", "fn": "rgb(173, 166, 255)",
        },
    }
    for theme in ("light", "dark"):
        if theme_state(page)["dataTheme"] != theme:
            act(page, "theme")
        data = page.evaluate(
            """() => {
              const host = document.createElement('div'); host.className = 'cm-host';
              const editor = document.createElement('div'); editor.className = 'cm-editor';
              editor.innerHTML = '<span class="\u037cb">k</span><span class="\u037ce">s</span><span class="\u037cd">1</span><span class="\u037cm">c</span><span class="\u037cg">f</span>';
              host.append(editor); document.getElementById('main').append(host);
              const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
              const bg = getComputedStyle(editor).backgroundColor;
              const tokens = {};
              const ratios = {};
              for (const [key, selector] of [['keyword','.\u037cb'],['string','.\u037ce'],['number','.\u037cd'],['comment','.\u037cm'],['fn','.\u037cg']]) {
                const c = getComputedStyle(editor.querySelector(selector)).color;
                tokens[key] = c;
                const a = lum(c), b = lum(bg);
                ratios[key] = +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2));
              }
              host.remove();
              return { bg, tokens, ratios };
            }"""
        )
        assert data["tokens"] == expected[theme], (theme, data["tokens"])
        assert all(r >= 4.5 for r in data["ratios"].values()), (theme, data["ratios"])
    assert page.errors == []


def test_sentier_responsive_widths_no_horizontal_overflow(spage):
    page = spage
    screens = (
        ("home", lambda: act(page, "home")),
        ("missions", lambda: act(page, "mission")),
        ("backup", lambda: open_backup(page)),
        ("finance_workspace", lambda: open_finance_workspace(page)),
        ("spreadsheet", lambda: open_spreadsheet(page)),
        ("python_overview", lambda: open_python_overview(page)),
        ("atlas_html", lambda: open_atlas_html(page)),
        ("atlas_javascript", lambda: open_atlas_js(page)),
    )
    for name, nav in screens:
        nav()
        page.wait_for_timeout(120)
        for width, height in ((1440, 900), (900, 800), (390, 844), (320, 700)):
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(100)
            size = page.evaluate("() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth })")
            assert size["scrollWidth"] <= size["innerWidth"], f"{name} overflows at {width}px: {size}"
        page.set_viewport_size({"width": 1440, "height": 900})
    assert page.errors == []


def test_sentier_codemirror_real_syntax_tokens_light_and_dark(sentier_browser, sentier_origins):
    context = sentier_browser.new_context(viewport={"width": 1440, "height": 900})
    context.add_init_script("try { localStorage.setItem('skilltrail.academy.prefs.pyeditor', 'codemirror'); } catch (e) {}")
    page = context.new_page()
    page.set_default_timeout(15000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(sentier_origins["academy"] + "/")
    page.wait_for_selector("#nav button")
    open_python_overview(page)
    page.locator('[data-action="py-projects"]').click()
    page.fill("#pyNewName", "syntax-check")
    page.locator('[data-action="py-pjnew"]').click()
    page.wait_for_selector(".cm-editor .\u037cb")
    script = """() => {
      const ed = document.querySelector('.cm-editor');
      const lum = c => { const [r,g,b] = c.match(/[\\d.]+/g).slice(0,3).map(Number).map(v => { v/=255; return v<=0.03928 ? v/12.92 : ((v+0.055)/1.055)**2.4 }); return 0.2126*r+0.7152*g+0.0722*b };
      const bg = getComputedStyle(ed).backgroundColor;
      const read = (sel) => { const el = ed.querySelector(sel); return el ? getComputedStyle(el).color : null; };
      const tokens = { keyword: read('.\u037cb'), string: read('.\u037ce') };
      const ratios = Object.fromEntries(Object.entries(tokens).map(([k, c]) => {
        const a = lum(c), b = lum(bg); return [k, +(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2))];
      }));
      const sc = getComputedStyle(ed.querySelector('.cm-scroller'));
      return { bg, tokens, ratios, scrollerFont: sc.fontFamily, lineHeight: sc.lineHeight };
    }"""
    light = page.evaluate(script)
    assert light["bg"] == "rgb(255, 253, 249)"
    assert light["tokens"] == {"keyword": "rgb(122, 46, 158)", "string": "rgb(31, 122, 77)"}
    assert all(r >= 4.5 for r in light["ratios"].values()) and light["lineHeight"] == "22.4px"
    assert "JetBrains Mono" in light["scrollerFont"]
    page.locator('[data-action="theme"]:visible').first.click()
    page.wait_for_timeout(200)
    dark = page.evaluate(script)
    assert dark["bg"] == "rgb(26, 24, 34)"
    assert dark["tokens"] == {"keyword": "rgb(214, 166, 255)", "string": "rgb(126, 226, 176)"}
    assert all(r >= 4.5 for r in dark["ratios"].values())
    assert errors == []
    context.close()


def test_sentier_learner_preview_isolated_from_academy_theme(spage):
    page = spage
    open_atlas_html(page)
    page.frame_locator("#atlasPreview").locator(".page").first.wait_for()
    frame = next((f for f in page.frames if f != page.main_frame), None)
    assert frame is not None
    before = page.evaluate("() => { const f = document.getElementById('atlasPreview'); return { bg: getComputedStyle(f).backgroundColor }; }")
    learner_light = frame.evaluate("() => { const b = getComputedStyle(document.body); return { color: b.color, background: b.backgroundColor, font: b.fontFamily }; }")
    assert learner_light["color"] == "rgb(32, 40, 43)"
    assert "Nunito" not in learner_light["font"]
    assert before["bg"] == "rgb(255, 255, 255)"
    act(page, "theme")
    assert theme_state(page)["dataTheme"] == "dark" and theme_state(page)["bodyDark"] is True
    after = page.evaluate("() => { const f = document.getElementById('atlasPreview'); return { bg: getComputedStyle(f).backgroundColor }; }")
    learner_dark = frame.evaluate("() => { const b = getComputedStyle(document.body); return { color: b.color, background: b.backgroundColor, font: b.fontFamily }; }")
    assert after["bg"] == "rgb(255, 255, 255)"
    assert learner_dark == learner_light, "Academy dark theme must not leak into the learner preview document"
    assert page.errors == []
