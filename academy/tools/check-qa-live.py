"""Check the deployed QA sites from outside, anonymously. Standard library only.

    python3 academy/tools/check-qa-live.py [--runner-only | --python-runner-only] [--wait SECONDS]

--wait retries the whole check until it passes or the time is up: a newly
enabled workers.dev address or custom domain can answer "error code: 1042"
or not resolve for a minute or two while Cloudflare propagates it.

What it checks (exit 1 on any failure; nothing is changed):
- Runner (public by design): pages and config served with the expected
  CSP (frame-ancestors = Academy QA only, 'wasm-unsafe-eval', no
  'unsafe-eval'), nosniff, CORP; JavaScript and WebAssembly MIME types;
  config.json lists only Academy QA as host; a verified wheel is served;
  no Academy file is present.
- Academy QA (protected): an anonymous request to the page AND to a data
  file is redirected to Cloudflare Access, never served; the Worker's
  workers.dev address does not serve Academy.
It cannot log in through Access (one-time PIN): the authenticated checks
(Academy's own headers, a Python run) are done in a browser.
"""
import json
import sys
import urllib.error
import urllib.request

HOST = "https://skilltrail-qa.theo-pezet.fr"
RUNNER = "https://skilltrail-qa-runner.fico0012.workers.dev"
JS_RUNNER = "https://skilltrail-qa-js-runner.fico0012.workers.dev"
ACADEMY_WORKERS_DEV = "https://skilltrail-qa.fico0012.workers.dev"
results = []


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):
        return None


opener = urllib.request.build_opener(NoRedirect)


def get(url, method="GET"):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": "skilltrail-qa-check/1"})
    try:
        r = opener.open(req, timeout=30)
        return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read() if method == "GET" else b""
    except urllib.error.HTTPError as e:
        return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read() if method == "GET" else b""
    except Exception as e:  # network error: recorded as a failure
        return 0, {}, str(e).encode()


def check(label, ok, detail=""):
    results.append((ok, label, detail))
    print(("PASS " if ok else "FAIL ") + label + ("" if ok else f" — {detail}"))


def run_checks():
    results.clear()
    # ---------- Runner ----------
    st, h, body = get(RUNNER + "/")
    csp = h.get("content-security-policy", "")
    check("runner / is served (200, HTML)", st == 200 and "text/html" in h.get("content-type", ""), f"{st} {h.get('content-type')}")
    check("runner CSP: frame-ancestors = Academy QA only", f"frame-ancestors {HOST};" in csp or csp.endswith(f"frame-ancestors {HOST}"), csp)
    check("runner CSP: wasm-unsafe-eval, no unsafe-eval, default-src 'none'", "'wasm-unsafe-eval'" in csp and "'unsafe-eval'" not in csp.replace("'wasm-unsafe-eval'", "") and "default-src 'none'" in csp, csp)
    check("runner: nosniff and CORP same-origin", h.get("x-content-type-options") == "nosniff" and h.get("cross-origin-resource-policy") == "same-origin", str(h))
    st, h, body = get(RUNNER + "/config.json")
    try:
        cfg = json.loads(body)
    except Exception:
        cfg = {}
    check("runner config.json: hostOrigins = [Academy QA]", st == 200 and cfg.get("hostOrigins") == [HOST], f"{st} {body[:200]!r}")
    check("runner config.json: scientific packages listed", set(cfg.get("packages", [])) >= {"numpy", "pandas", "scipy", "matplotlib", "tzdata"}, str(cfg.get("packages")))
    for path in ("/runner.mjs", "/worker.mjs", "/pyodide/pyodide.mjs", "/pyodide/pyodide.asm.mjs"):
        st, h, _ = get(RUNNER + path, "HEAD")
        check(f"runner {path}: JavaScript MIME", st == 200 and "javascript" in h.get("content-type", ""), f"{st} {h.get('content-type')}")
    st, h, _ = get(RUNNER + "/pyodide/pyodide.asm.wasm", "HEAD")
    check("runner pyodide.asm.wasm: application/wasm", st == 200 and h.get("content-type", "").startswith("application/wasm"), f"{st} {h.get('content-type')}")
    st, h, body = get(RUNNER + "/pyodide/pyodide-lock.json")
    try:
        wheel = json.loads(body)["packages"]["pandas"]["file_name"]
        st2, h2, _ = get(RUNNER + "/pyodide/" + wheel, "HEAD")
        check(f"runner serves the pandas wheel ({wheel})", st2 == 200, f"{st2}")
    except Exception as e:
        check("runner pyodide-lock.json readable", False, f"{st} {e}")
    for path in ("/academy.mjs", "/python/runner-origin.json", "/index.html.bak", "/version.json"):
        st, _, _ = get(RUNNER + path, "HEAD")
        check(f"runner does not serve {path}", st == 404, str(st))

    # ---------- JavaScript Runner (ATLAS, its own origin) ----------
    if "--python-runner-only" not in sys.argv:
        st, h, body = get(JS_RUNNER + "/")
        csp = h.get("content-security-policy", "")
        check("js-runner / is served (200, HTML)", st == 200 and "text/html" in h.get("content-type", ""), f"{st} {h.get('content-type')}")
        check("js-runner CSP: frame-ancestors = Academy QA only", csp.endswith(f"frame-ancestors {HOST}"), csp)
        check("js-runner CSP: wasm-unsafe-eval, no unsafe-eval, default-src 'none', connect-src 'self'", "'wasm-unsafe-eval'" in csp and "'unsafe-eval'" not in csp.replace("'wasm-unsafe-eval'", "") and "default-src 'none'" in csp and "connect-src 'self';" in csp, csp)
        check("js-runner: nosniff and CORP same-origin", h.get("x-content-type-options") == "nosniff" and h.get("cross-origin-resource-policy") == "same-origin", str(h))
        st, h, body = get(JS_RUNNER + "/config.json")
        try:
            cfg = json.loads(body)
        except Exception:
            cfg = {}
        check("js-runner config.json: hostOrigin = Academy QA", st == 200 and cfg.get("hostOrigin") == HOST, f"{st} {body[:200]!r}")
        for path in ("/runner.js", "/worker.js", "/guest-bootstrap.mjs", "/virtual-dom.mjs", "/shared/protocol.mjs", "/shared/js-subset.mjs", "/forms-runtime.mjs", "/forms-dom.mjs", "/forms-guest.mjs", "/shared/forms-protocol.mjs", "/vendor/quickjs/quickjs-core.mjs"):
            st, h, _ = get(JS_RUNNER + path, "HEAD")
            check(f"js-runner {path}: JavaScript MIME", st == 200 and "javascript" in h.get("content-type", ""), f"{st} {h.get('content-type')}")
        st, h, _ = get(JS_RUNNER + "/vendor/quickjs/emscripten-module.wasm", "HEAD")
        check("js-runner engine: application/wasm", st == 200 and h.get("content-type", "").startswith("application/wasm"), f"{st} {h.get('content-type')}")
        for path in ("/academy.mjs", "/csp-probe-worker.js", "/version.json", "/pyodide/pyodide.mjs"):
            st, _, _ = get(JS_RUNNER + path, "HEAD")
            check(f"js-runner does not serve {path}", st == 404, str(st))

    if "--runner-only" not in sys.argv and "--python-runner-only" not in sys.argv:
        # ---------- Academy (protected by Access) ----------
        for path in ("/", "/python/runner-origin.json", "/academy.mjs", "/version.json", "/atlas/hosted.mjs"):
            st, h, body = get(HOST + path)
            loc = h.get("location", "")
            check(f"Academy {path}: anonymous visitor redirected to Cloudflare Access", st in (302, 303) and ".cloudflareaccess.com" in loc, f"{st} location={loc[:120]} body={body[:80]!r}")
        st, h, body = get(ACADEMY_WORKERS_DEV + "/")
        check("Academy is not served on workers.dev", st != 200 or b"academy.mjs" not in body, f"{st} {body[:120]!r}")



import time

deadline = time.time() + (int(sys.argv[sys.argv.index("--wait") + 1]) if "--wait" in sys.argv else 0)
while True:
    run_checks()
    if all(r[0] for r in results) or time.time() >= deadline:
        break
    print(f"\n{sum(not r[0] for r in results)} check(s) failing; retrying in 20 s (propagation)…\n")
    time.sleep(20)

failed = [r for r in results if not r[0]]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
sys.exit(1 if failed else 0)
