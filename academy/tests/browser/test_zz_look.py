"""Throwaway: what WebKit does at the start (never merged)."""
import http.server, functools, threading, time, pathlib
ACADEMY = pathlib.Path(__file__).resolve().parents[2]
class Flaky(http.server.SimpleHTTPRequestHandler):
    broken = True
    def log_message(self, *a): pass
    def do_GET(self):
        if Flaky.broken and self.path.endswith("/atlas/checks.mjs"):
            self.close_connection = True; self.connection.close(); return
        try: super().do_GET()
        except Exception: pass
def watch(page, seconds, js):
    t0 = time.time(); last = None
    while time.time() - t0 < seconds:
        try: now = page.evaluate(js)
        except Exception as e: now = "ERR " + str(e)[:80]
        if now != last: print(f"   {time.time()-t0:5.1f}s {now}", flush=True); last = now
        page.wait_for_timeout(100)
STATE = "[document.readyState, !!document.querySelector('#today'), document.querySelector('#start')?.innerText?.slice(0,60), performance.getEntriesByType('resource').length].join(' | ')"
def test_look(context, base_url):
    p = context.new_page()
    print("\nA. plain load"); p.goto(base_url, wait_until="commit"); watch(p, 12, STATE)
    print("B. route abort, then try again"); p.route("**/atlas/checks.mjs", lambda r: r.abort()); p.goto(base_url, wait_until="commit"); watch(p, 12, STATE)
    p.unroute("**/atlas/checks.mjs"); p.get_by_role("button", name="Try again").click(); watch(p, 40, STATE)
def test_look_server(browser):
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Flaky, directory=str(ACADEMY))); threading.Thread(target=s.serve_forever, daemon=True).start()
    ctx = browser.new_context(); p = ctx.new_page(); url = f"http://127.0.0.1:{s.server_port}/"
    print("\nC. the server cuts one file"); p.goto(url, wait_until="commit"); watch(p, 12, STATE)
    Flaky.broken = False; p.get_by_role("button", name="Try again").click(); watch(p, 40, STATE); ctx.close()
def test_look_wait(context, base_url):
    p = context.new_page(); p.route("**/atlas/checks.mjs", lambda r: None)
    print("\nD. waiting"); p.goto(base_url, wait_until="commit")
    watch(p, 9, "(() => { const m = document.querySelector('.wait-more'); return m ? [getComputedStyle(m).visibility, m.getAnimations().map((a) => a.playState + (a.currentTime > 2500 ? ' late' : '')).join(), document.timeline.currentTime > 0].join(' | ') : 'none'; })()")
