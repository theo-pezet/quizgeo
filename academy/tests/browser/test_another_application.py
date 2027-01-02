"""On a phone, the learner goes to another application right after the last key.

The phone stops the clock of the page, then may close it: the last keys must not
wait for the usual half second. (A tab closed on a computer within that half
second can still lose them: a write first checks that no other tab wrote.)
"""
from conftest import act
from test_atlas_js import js_browser, js_origins, jspage  # noqa: F401
from test_atlas_versions import open_work
from test_python import origins, pybrowser, wait_until  # noqa: F401
from test_python_first_lines import open_python


def other_application(p):
    p.evaluate("""() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    }""")


def kept(name):
    return f"""new Promise((ok) => {{ const r = indexedDB.open('{name}'); r.onsuccess = () => {{
      const db = r.result, q = db.transaction(db.objectStoreNames[0]).objectStore(db.objectStoreNames[0]).getAll();
      q.onsuccess = () => {{ db.close(); ok(JSON.stringify(q.result).includes('my last idea')); }}; }}; }})"""


def open_first(ctx, url):
    p = ctx.new_page()
    p.set_default_timeout(15000)
    p.goto(url)
    p.wait_for_selector("#nav button")
    open_python(p)
    act(p, "py-open-py0.first-print")
    p.wait_for_selector("#pyCode")
    return p


def test_another_application_right_after_the_last_key(pybrowser, origins):  # noqa: F811
    ctx = pybrowser.new_context()
    try:
        p = open_first(ctx, origins[0] + "/")
        p.wait_for_timeout(500)
        p.evaluate("window.setTimeout = () => 1")  # the clock stops
        p.fill("#pyCode", "print('my last idea')")
        other_application(p)
        wait_until(p, kept("skilltrail-python"), 5000)
        p.close()
        p = open_first(ctx, origins[0] + "/")
        assert p.input_value("#pyCode") == "print('my last idea')"
    finally:
        ctx.close()


def test_another_application_right_after_the_last_key_of_a_page(jspage):  # noqa: F811
    p = jspage
    open_work(p)
    p.wait_for_timeout(700)
    p.evaluate("window.setTimeout = () => 1")
    p.fill("#atlasHtml", "<h1>my last idea</h1>")
    other_application(p)
    wait_until(p, kept("skilltrail-atlas"), 5000)
