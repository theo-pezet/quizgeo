"""Random walk through the whole Academy: clicks, typing and keys, with a seed.

Not a CI test (pytest does not collect it): it looks for what nobody thought of.
    python random_walk.py --seconds 90 --seeds 1 2 3 [--wide] [--days 10] [--work FOLDER]
--days moves the clock forward (reviews become due). --work starts from saved
work: finance.json, python.json and atlas.json, each the raw text of that store.
Reports script errors, broken texts (undefined, NaN…), pages without a title and
pages wider than the screen, each with the last actions that led there.
"""
import argparse
import pathlib
import random
import re
import time

from playwright.sync_api import sync_playwright

from test_atlas_js import serve_atlas_js

# Lesson texts that use these words on purpose, and what a learner's own page shows.
LESSONS = re.compile(r"stays undefined across|relative lift undefined|null/undefined|is\s+undefined|undefined\.name|=== undefined|\(undefined on zero|undefined when actual|undefined denominator|with undefined precision|report undefined metrics|mathematically undefined|You get undefined|gives undefined|or .undefined.|undefined (?:metric|rules|cases|result|precision)|“undefined”|full of undefined|€undefined|undefined means|xundefined|NaN")
BROKEN = re.compile(r"undefined|\[object Object\]|Infinity")
SKIP = "Download|Export|Delete|Erase|Import|Backup file"
VALUES = ["", "0", "-1", "12,5", "1e9", "abc", "<b>x</b>", "999999999999", "  7 "]
CLICK = """([pick, skip]) => {
  const all = [...document.querySelectorAll('button,a[href^="#"],summary')].filter((e) => e.offsetParent && !e.disabled && !new RegExp(skip, 'i').test(e.innerText));
  const main = all.filter((e) => e.closest('#main,dialog'));
  const list = pick < 0.85 && main.length ? main : all;
  if (!list.length) return 'nothing';
  const e = list[Math.floor(((pick * 9973) % 1) * list.length)];
  const name = (e.dataset.action || e.innerText).slice(0, 50);
  e.click();
  return name;
}"""
TEXT = """() => {
  const copy = document.body.cloneNode(true);
  copy.querySelectorAll('pre,code,textarea,script,.cm-editor').forEach((e) => e.remove());
  const names = [...document.querySelectorAll('[aria-label],[title],[placeholder]')].map((e) => `${e.ariaLabel ?? ''} ${e.title ?? ''} ${e.placeholder ?? ''}`);
  return [copy.innerText, ...names].join('\\n');
}"""


def act_at_random(p, r):
    kind = r.random()
    if kind < 0.05:
        key = r.choice(["Tab", "Enter", "Escape", "ArrowRight", "ArrowDown", "Space"])
        p.keyboard.press(key)
        return f"key {key}"
    fields = p.locator("#main input:visible, #main textarea:visible, #main select:visible").all()[:30] if kind < 0.25 else []
    if not fields:
        return p.evaluate(CLICK, [r.random(), SKIP])
    field = r.choice(fields)
    tag, sort = field.evaluate("(e) => [e.tagName, e.type || '']")
    if tag == "SELECT":
        field.evaluate("(e, i) => { e.selectedIndex = i % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); }", r.randrange(20))
    elif sort in ("checkbox", "radio"):
        field.click()
    elif sort == "range":
        field.press(r.choice(["ArrowRight", "ArrowLeft", "Home", "End"]))
    elif sort == "number":
        field.fill(r.choice(["0", "1"]))
    elif sort != "file":
        field.fill(r.choice(VALUES))
    return f"field {tag} {sort}"


LOAD = """async ({ finance, python, atlas }) => {
  if (finance) localStorage.setItem('skilltrail.academy.finance.v3', finance);
  for (const [name, text] of [['skilltrail-python', python], ['skilltrail-atlas', atlas]]) {
    if (!text) continue;
    const db = await new Promise((ok, no) => { const q = indexedDB.open(name, 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
    const t = db.transaction('kv', 'readwrite'), s = t.objectStore('kv');
    const [state, meta] = await Promise.all(['state', 'meta'].map((k) => new Promise((ok) => { const q = s.get(k); q.onsuccess = () => ok(q.result); })));
    s.put({ rev: 1, ...state, text }, 'state');
    if (name === 'skilltrail-atlas' && !meta) { const now = new Date().toISOString(), doc = JSON.parse(text); s.put({ schema: doc.schema, version: doc.version, rev: 1, createdAt: now, updatedAt: now }, 'meta'); }
    await new Promise((ok) => (t.oncomplete = ok));
    db.close();
  }
}"""
FORWARD = """(() => { const Real = Date, more = DAYS * 86400e3;
  globalThis.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + more); } static now() { return Real.now() + more; } }; })()"""


def saved_work(folder):
    files = {name: pathlib.Path(folder) / f"{name}.json" for name in ("finance", "python", "atlas")}
    return {name: f.read_text(encoding="utf-8") for name, f in files.items() if f.exists()}


def walk(browser, url, seed, seconds, wide, days=0, work=None):
    r, found, trail, titles = random.Random(seed), {}, [], set()
    context = browser.new_context(viewport={"width": 1280, "height": 800} if wide else {"width": 390, "height": 844})
    p = context.new_page()
    p.set_default_timeout(1500)
    p.on("pageerror", lambda e: found.setdefault(f"script error: {str(e)[:200]}", trail[-8:]))
    p.on("dialog", lambda d: d.dismiss())
    if days:
        p.add_init_script(FORWARD.replace("DAYS", str(days)))
    p.goto(url)
    if work:
        p.wait_for_selector("#nav button", state="attached", timeout=10000)
        p.evaluate(LOAD, saved_work(work))
        p.reload()
        p.wait_for_selector("#nav button", state="attached", timeout=10000)
        p.wait_for_timeout(1500)
        print("starts with:", p.inner_text("#main")[:160].replace("\n", " / "))
    end, steps = time.time() + seconds, 0
    while time.time() < end:
        steps += 1
        try:
            trail.append(act_at_random(p, r))
            p.wait_for_timeout(r.choice([15, 40, 120]))
            text = LESSONS.sub("~", p.evaluate(TEXT))
            broken = BROKEN.search(text)
            if broken:
                found.setdefault("text: " + text[max(0, broken.start() - 60):broken.end() + 30].replace("\n", " / "), trail[-6:])
            title = p.evaluate("document.querySelector('#main h1')?.innerText ?? null")
            titles.add(title)
            if title is None:
                found.setdefault("no page title", trail[-4:])
            wider = p.evaluate("document.documentElement.scrollWidth - innerWidth")
            if wider > 0:
                found.setdefault(f"{wider} px too wide: {title}", trail[-4:])
        except Exception as error:  # a field may disappear while it is used
            if "Timeout" not in str(error):
                found.setdefault(f"walk: {str(error)[:160]}", trail[-5:])
        if steps % 45 == 0:
            p.reload()
            p.wait_for_selector("#nav button", state="attached", timeout=10000)
    context.close()
    print(f"seed {seed}: {steps} actions, {len(titles)} pages, {len(found)} finding(s)")
    for what, how in found.items():
        print(f"  * {what}\n      after {how}")
    return found


if __name__ == "__main__":
    args = argparse.ArgumentParser()
    args.add_argument("--seconds", type=int, default=90)
    args.add_argument("--seeds", type=int, nargs="+", default=[1])
    args.add_argument("--wide", action="store_true")
    args.add_argument("--days", type=int, default=0)
    args.add_argument("--work")
    args.add_argument("--browser", default="chromium")
    a = args.parse_args()
    academy, _, _, servers = serve_atlas_js.start(0, 0, 0)
    try:
        with sync_playwright() as pw:
            browser = getattr(pw, a.browser).launch()
            bad = [walk(browser, f"{academy}/?atlas=1&atlas-js=1", seed, a.seconds, a.wide, a.days, a.work) for seed in a.seeds]
            browser.close()
    finally:
        serve_atlas_js.stop(servers)
    raise SystemExit(1 if any(bad) else 0)
