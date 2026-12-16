"""Local server for Academy with its Python workspace (two origins).

  Academy  http://127.0.0.1:8765   the academy/ folder (never the runner)
  Runner   http://localhost:8766   academy/python-runner/, with its CSP

The runner must live on a different origin from Academy: that is what keeps
learner code away from Academy's saves (PYTHON-WORKSPACE.md §2). Both
addresses are secure contexts for the browser (service worker, isolation).

    ./academy/python-runner/fetch-pyodide.sh     # once
    python3 academy/tools/serve-python.py        # then open http://127.0.0.1:8765

Options: --isolated (COOP/COEP: gentle Stop without restarting Python),
--academy-port, --runner-port. Used by the browser tests too (start()).
"""
import argparse, functools, http.server, json, pathlib, threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
RUNNER_DIR = ROOT / "python-runner"
TYPES = {".mjs": "text/javascript", ".js": "text/javascript", ".wasm": "application/wasm", ".py": "text/plain; charset=utf-8", ".json": "application/json"}


def runner_csp(academy_origin):
    return "; ".join([
        "default-src 'none'",
        "script-src 'self' 'wasm-unsafe-eval'",
        "worker-src 'self'",
        "connect-src 'self'",
        "img-src 'self'",
        "style-src 'self'",
        f"frame-ancestors {academy_origin}",
        "base-uri 'none'",
        "form-action 'none'",
    ])


def academy_csp(runner_origin):
    # Proposed policy for Academy itself (also in academy/_headers.example):
    # only its own scripts, the runner as the only frame, no other connection.
    return "; ".join([
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",  # a few style="" attributes
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        f"frame-src {runner_origin}",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
    ])


SCIENTIFIC = ["numpy", "pandas", "matplotlib", "scipy", "tzdata"]


def packages_present():
    """Scientific packages whose wheel (and its dependencies') is next to the runtime."""
    lock_file = RUNNER_DIR / "pyodide" / "pyodide-lock.json"
    if not lock_file.exists():
        return []
    lock = json.loads(lock_file.read_text())["packages"]
    def complete(name, seen=()):
        p = lock.get(name)
        return bool(p) and (RUNNER_DIR / "pyodide" / p["file_name"]).exists() and all(d in seen or complete(d, seen + (name,)) for d in p["depends"])
    return [n for n in SCIENTIFIC if complete(n)]


def make_handler(role, cfg, isolated):
    class H(http.server.SimpleHTTPRequestHandler):
        extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

        def log_message(self, *a):
            pass

        def end_headers(self):
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            if role == "runner":
                self.send_header("Content-Security-Policy", runner_csp(cfg["academy"]))
                self.send_header("Cross-Origin-Resource-Policy", "cross-origin" if isolated else "same-origin")
                self.send_header("Cache-Control", "no-cache")
            else:
                self.send_header("Content-Security-Policy", academy_csp(cfg["runner"]))
                self.send_header("Cache-Control", "no-cache")
            if isolated:
                self.send_header("Cross-Origin-Opener-Policy", "same-origin")
                self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
            super().end_headers()

        def _json(self, obj):
            body = json.dumps(obj).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = self.path.split("?")[0]
            if role == "runner" and path == "/config.json":
                return self._json({"hostOrigins": [cfg["academy"]], "packages": packages_present()})
            if role == "runner" and path == "/index.html":
                # Same as the hosted runner (Cloudflare static assets redirect
                # /index.html to /): keeps local runs as strict as production.
                self.send_response(307)
                self.send_header("Location", "/")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            if role == "academy":
                if path.startswith("/python-runner/"):
                    return self.send_error(404, "The runner is served on its own origin only")
                if path == "/python/runner-origin.json":
                    return self._json({"runnerOrigin": cfg["runner"]})
            return super().do_GET()

    return H


def start(academy_port=8765, runner_port=8766, isolated=False, bind="127.0.0.1"):
    """Port 0 picks a free port. Returns (academy origin, runner origin, servers)."""
    cfg = {}
    servers = []
    for role, port, directory in (("academy", academy_port, ROOT), ("runner", runner_port, RUNNER_DIR)):
        handler = functools.partial(make_handler(role, cfg, isolated), directory=str(directory))
        servers.append(http.server.ThreadingHTTPServer((bind, port), handler))
    cfg["academy"] = f"http://127.0.0.1:{servers[0].server_port}"
    cfg["runner"] = f"http://localhost:{servers[1].server_port}"
    for s in servers:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    return cfg["academy"], cfg["runner"], servers


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--academy-port", type=int, default=8765)
    ap.add_argument("--runner-port", type=int, default=8766)
    ap.add_argument("--isolated", action="store_true")
    a = ap.parse_args()
    if not (RUNNER_DIR / "pyodide" / "pyodide.asm.wasm").exists():
        print("Pyodide is missing: run ./academy/python-runner/fetch-pyodide.sh first (the Finance Lab works without it).")
    academy, runner, _ = start(a.academy_port, a.runner_port, a.isolated)
    print(f"Academy: {academy}/   (Python runner: {runner})   Ctrl+C to stop.", flush=True)
    threading.Event().wait()
