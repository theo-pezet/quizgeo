"""Local three-origin server for ATLAS + experimental JavaScript workspace.

  Academy        http://127.0.0.1:<academyPort>        academy/ static files
  Python Runner  http://localhost:<pythonPort>         academy/python-runner/
  JS Runner      http://localhost:<jsPort>             hardened QuickJS prototype runner

The JavaScript Runner origin is distinct from BOTH the Academy origin and the
Python Runner origin. It serves the existing hardened prototype runner assets
(prototypes/atlas-js-isolation-poc/runner + shared/protocol.mjs) with strict
CSP headers; the experimental workspace is only activated on loopback with
?atlas=1&atlas-js=1 and a valid /atlas/js-runner-origin.json route. All sockets
bind exclusively to 127.0.0.1. No network, secret or personal data is used.

  python3 academy/tools/serve-atlas-js.py
  # open http://127.0.0.1:8775/?atlas=1&atlas-js=1
"""
import argparse
import functools
import http.server
import importlib.util
import json
import os
import pathlib
import posixpath
import re
import subprocess
import threading
import urllib.parse

ROOT = pathlib.Path(__file__).resolve().parents[1]
REPO = ROOT.parent
PY_RUNNER_DIR = ROOT / "python-runner"
JS_POC = REPO / "prototypes" / "atlas-js-isolation-poc"
JS_RUNNER_DIR = JS_POC / "runner"
JS_SHARED_DIR = JS_POC / "shared"
JS_CONTRACT = "atlas-js-execution-contract@1"


def _load_serve_python():
    spec = importlib.util.spec_from_file_location("serve_python", ROOT / "tools" / "serve-python.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


serve_python = _load_serve_python()


def resolve_served_sha():
    override = os.environ.get("ATLAS_JS_SERVED_SHA", "").strip()
    if override:
        return override[:64]
    try:
        output = subprocess.check_output(
            ["git", "-C", str(REPO), "rev-parse", "HEAD"], stderr=subprocess.DEVNULL, text=True, timeout=5
        ).strip()
        if re.fullmatch(r"[0-9a-f]{40}", output):
            return output
    except Exception:
        pass
    return "unknown"


def academy_csp(python_runner_origin, js_runner_origin):
    return "; ".join([
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        f"frame-src {python_runner_origin} {js_runner_origin}",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
    ])


def js_runner_csp(academy_origin):
    return "; ".join([
        "default-src 'none'",
        "script-src 'self' 'wasm-unsafe-eval'",
        "worker-src 'self'",
        "connect-src 'self'",
        "img-src 'none'",
        "font-src 'none'",
        "media-src 'none'",
        "style-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        f"frame-ancestors {academy_origin}",
    ])


TYPES = {
    **http.server.SimpleHTTPRequestHandler.extensions_map,
    ".mjs": "text/javascript",
    ".js": "text/javascript",
    ".wasm": "application/wasm",
    ".json": "application/json",
    ".css": "text/css",
    ".html": "text/html; charset=utf-8",
}


def make_academy_handler(cfg):
    class AcademyHandler(http.server.SimpleHTTPRequestHandler):
        extensions_map = TYPES

        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Content-Security-Policy", academy_csp(cfg["pythonRunner"], cfg["jsRunner"]))
            super().end_headers()

        def _json(self, obj):
            body = json.dumps(obj).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = urllib.parse.urlsplit(self.path).path
            if path == "/python-runner" or path.startswith("/python-runner/"):
                return self.send_error(404, "The Python runner is served on its own origin only")
            if path == "/python/runner-origin.json":
                return self._json({"runnerOrigin": cfg["pythonRunner"]})
            if path == "/atlas/js-runner-origin.json":
                return self._json({
                    "runnerOrigin": cfg["jsRunner"],
                    "servedSha": cfg["servedSha"],
                    "contract": JS_CONTRACT,
                })
            return super().do_GET()

    return AcademyHandler


def make_python_runner_handler(cfg):
    class PythonRunnerHandler(http.server.SimpleHTTPRequestHandler):
        extensions_map = TYPES

        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Content-Security-Policy", serve_python.runner_csp(cfg["academy"]))
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            self.send_header("Cache-Control", "no-cache")
            super().end_headers()

        def _json(self, obj):
            body = json.dumps(obj).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = urllib.parse.urlsplit(self.path).path
            if path == "/config.json":
                return self._json({"hostOrigins": [cfg["academy"]], "packages": serve_python.packages_present()})
            if path == "/index.html":
                self.send_response(307)
                self.send_header("Location", "/")
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            return super().do_GET()

    return PythonRunnerHandler


def make_js_runner_handler(cfg):
    class JsRunnerHandler(http.server.SimpleHTTPRequestHandler):
        extensions_map = TYPES

        def log_message(self, *args):
            pass

        def end_headers(self):
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()")
            self.send_header("Content-Security-Policy", js_runner_csp(cfg["academy"]))
            super().end_headers()

        def translate_path(self, path):
            clean = urllib.parse.urlsplit(path).path
            if clean.startswith("/shared/"):
                rel = posixpath.normpath(clean[len("/shared/"):])
                if rel in (".", "") or rel.startswith("..") or "/" in rel or "\\" in rel or not rel.endswith(".mjs"):
                    return str(JS_SHARED_DIR / "__missing__")
                candidate = (JS_SHARED_DIR / rel).resolve()
                if candidate.parent != JS_SHARED_DIR.resolve():
                    return str(JS_SHARED_DIR / "__missing__")
                return str(candidate)
            return super().translate_path(path)

        def _json(self, obj):
            body = json.dumps(obj).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            path = urllib.parse.urlsplit(self.path).path
            if path == "/config.json":
                return self._json({"hostOrigin": cfg["academy"], "servedSha": cfg["servedSha"]})
            return super().do_GET()

    return JsRunnerHandler


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def start(academy_port=8775, python_runner_port=8776, js_runner_port=8777, bind="127.0.0.1"):
    """Start the three local origins; port 0 chooses a free port.

    Returns (academy_origin, python_runner_origin, js_runner_origin, servers).
    """
    if js_runner_port and python_runner_port and js_runner_port == python_runner_port:
        raise ValueError("The JavaScript Runner port must differ from the Python Runner port.")
    cfg = {"servedSha": resolve_served_sha()}
    servers = []
    for role, port, directory, factory in (
        ("academy", academy_port, ROOT, make_academy_handler),
        ("pythonRunner", python_runner_port, PY_RUNNER_DIR, make_python_runner_handler),
        ("jsRunner", js_runner_port, JS_RUNNER_DIR, make_js_runner_handler),
    ):
        handler = functools.partial(factory(cfg), directory=str(directory))
        servers.append(ReusableThreadingHTTPServer((bind, port), handler))
    academy, python_runner, js_runner = servers
    cfg["academy"] = f"http://127.0.0.1:{academy.server_port}"
    cfg["pythonRunner"] = f"http://localhost:{python_runner.server_port}"
    cfg["jsRunner"] = f"http://localhost:{js_runner.server_port}"
    # The handler classes read cfg dynamically at request time.
    for server in servers:
        threading.Thread(target=server.serve_forever, daemon=True).start()
    return cfg["academy"], cfg["pythonRunner"], cfg["jsRunner"], tuple(servers)


def stop(servers):
    for server in servers:
        try:
            server.shutdown()
        except Exception:
            pass
        try:
            server.server_close()
        except Exception:
            pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ATLAS local server with Python Runner and experimental JavaScript Runner origins")
    parser.add_argument("--academy-port", type=int, default=8775)
    parser.add_argument("--python-runner-port", type=int, default=8776)
    parser.add_argument("--js-runner-port", type=int, default=8777)
    args = parser.parse_args()
    academy, python_runner, js_runner, servers = start(args.academy_port, args.python_runner_port, args.js_runner_port)
    print(f"Served SHA: {resolve_served_sha()}", flush=True)
    print(f"Academy:       {academy}/", flush=True)
    print(f"ATLAS JS UI:   {academy}/?atlas=1&atlas-js=1", flush=True)
    print(f"Python Runner: {python_runner}/ (distinct local origin; do not open directly)", flush=True)
    print(f"JS Runner:     {js_runner}/ (distinct local origin; do not open directly)", flush=True)
    print("Loopback only. Press Ctrl+C to stop.", flush=True)
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        print("\nStopping...", flush=True)
    finally:
        stop(servers)
