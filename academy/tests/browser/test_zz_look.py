"""Throwaway: why “Try again” fails in WebKit (never merged)."""
import http.server, functools, threading, time, pathlib, pytest
ACADEMY = pathlib.Path(__file__).resolve().parents[2]
class Flaky(http.server.SimpleHTTPRequestHandler):
    how = "cut"; broken = True; log = []; cc = None
    def log_message(self, *a): pass
    def end_headers(self):
        if Flaky.cc: self.send_header("Cache-Control", Flaky.cc)
        super().end_headers()
    def do_GET(self):
        if self.path.endswith("/atlas/checks.mjs"):
            Flaky.log.append((round(time.time() % 1000, 1), "broken" if Flaky.broken else "ok", self.headers.get("Cache-Control"), self.headers.get("Sec-Fetch-Dest")))
            if Flaky.broken:
                if Flaky.how == "cut": self.close_connection = True; self.connection.close(); return
                self.send_error(503); return
        try: super().do_GET()
        except Exception: pass
STATE = "document.querySelector('#today') ? 'OPEN' : document.querySelector('#start')?.dataset.failed ? 'FAILED' : 'waiting'"
def settle(p, s=8):
    end = time.time() + s; v = "?"
    while time.time() < end:
        try: v = p.evaluate(STATE)
        except Exception: v = "?"
        if v in ("OPEN", "FAILED"): p.wait_for_timeout(300); return v
        p.wait_for_timeout(100)
    return v
WAYS = {
  "reload": "location.reload()",
  "again": "location.href = location.pathname + '?again=' + Date.now()",
  "fetch reload": "fetch('atlas/checks.mjs', {cache: 'reload'}).then((r) => { window.S = r.status; location.reload() })",
  "fetch no-store": "fetch('atlas/checks.mjs', {cache: 'no-store'}).then((r) => { window.S = r.status; location.reload() })",
}
@pytest.mark.parametrize("cc", [None, "public, max-age=0, must-revalidate"])
@pytest.mark.parametrize("how", ["cut", "503"])
@pytest.mark.parametrize("way", list(WAYS))
def test_look(browser, way, how, cc):
    Flaky.how, Flaky.broken, Flaky.log, Flaky.cc = how, True, [], cc
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Flaky, directory=str(ACADEMY))); threading.Thread(target=s.serve_forever, daemon=True).start()
    ctx = browser.new_context(); p = ctx.new_page(); said = []
    p.on("console", lambda m: said.append(m.text[:110])); p.on("pageerror", lambda e: said.append("PE " + str(e)[:110]))
    p.goto(f"http://127.0.0.1:{s.server_port}/", wait_until="commit"); out = [settle(p)]
    Flaky.broken = False
    for _ in range(3):
        p.evaluate("(js) => { setTimeout(js === 0 ? 0 : () => { " + WAYS[way] + " }, 0) }", 1); p.wait_for_timeout(700); out.append(settle(p))
        if out[-1] == "OPEN": break
    print(f"\nWAY {way} | {how} | {cc} -> {out} | {Flaky.log} | {said[:4]}", flush=True); ctx.close(); s.shutdown()
