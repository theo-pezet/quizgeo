"""Local two-origin server for the ATLAS JS isolation PoC 01.

Prototype only; not part of Academy and not included in deployable artifacts.

  host   http://127.0.0.1:<hostPort>    synthetic host (stands in for Academy)
  runner http://localhost:<runnerPort> dedicated Runner origin + Worker + QuickJS

Both sockets bind exclusively to 127.0.0.1. The host and runner have different
origins (hostname), mirroring the Python Runner separation principle. Every
response carries role-specific CSP and security headers; the Runner CSP allows
only its own static files, WebAssembly compilation (no general unsafe-eval),
and framing by the configured host origin. /config.json is generated per run
and the /shared/ route exposes only the shared protocol file directory.

  python serve.py [--host-port 8790] [--runner-port 8791]
"""
import argparse
import functools
import http.server
import json
import os
import pathlib
import posixpath
import re
import socketserver
import subprocess
import sys
import threading
import urllib.parse
import webbrowser

HERE = pathlib.Path(__file__).resolve().parent
HOST_DIR = HERE / "host"
RUNNER_DIR = HERE / "runner"
SHARED_DIR = HERE / "shared"


def resolve_served_sha():
    """Return the commit SHA served by this local instance.

    Read from the local git checkout (no network); ATLAS_JS_SERVED_SHA can
    override it for an explicit label. Falls back to "unknown" without git.
    """
    override = os.environ.get("ATLAS_JS_SERVED_SHA", "").strip()
    if override:
        return override[:64]
    try:
        output = subprocess.check_output(
            ["git", "-C", str(HERE), "rev-parse", "HEAD"],
            stderr=subprocess.DEVNULL,
            text=True,
            timeout=5,
        ).strip()
        if re.fullmatch(r"[0-9a-f]{40}", output):
            return output
    except Exception:
        pass
    return "unknown"


def host_csp(runner_origin):
    return "; ".join([
        "default-src 'none'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",  # host.css + inline style inside the sandboxed snapshot document
        "img-src 'self' data:",
        "font-src 'none'",
        "media-src 'none'",
        "connect-src 'self'",
        f"frame-src {runner_origin}",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "frame-ancestors 'none'",
    ])


def runner_csp(host_origin):
    return "; ".join([
        "default-src 'none'",
        "script-src 'self' 'wasm-unsafe-eval'",  # QuickJS compiles WASM; no general unsafe-eval
        "worker-src 'self'",
        "connect-src 'self'",  # own static config/WASM fetch only; learner has no network API
        "img-src 'none'",
        "font-src 'none'",
        "media-src 'none'",
        "style-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        f"frame-ancestors {host_origin}",
    ])


class Handler(http.server.SimpleHTTPRequestHandler):
    role = "host"
    cfg = {}
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".mjs": "text/javascript",
        ".js": "text/javascript",
        ".wasm": "application/wasm",
        ".json": "application/json",
        ".css": "text/css",
        ".html": "text/html; charset=utf-8",
    }

    def log_message(self, *args):
        # Keep test output quiet; access logs are not needed for the PoC.
        pass

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()")
        if self.role == "runner":
            self.send_header("Content-Security-Policy", runner_csp(self.cfg["host"]))
        else:
            self.send_header("Content-Security-Policy", host_csp(self.cfg["runner"]))
        super().end_headers()

    def translate_path(self, path):
        clean = urllib.parse.urlsplit(path).path
        if clean.startswith("/shared/"):
            rel = posixpath.normpath(clean[len("/shared/"):])
            if rel in (".", "") or rel.startswith("..") or "/" in rel or "\\" in rel or not rel.endswith(".mjs"):
                return str(SHARED_DIR / "__missing__")
            candidate = (SHARED_DIR / rel).resolve()
            if candidate.parent != SHARED_DIR.resolve():
                return str(SHARED_DIR / "__missing__")
            return str(candidate)
        return super().translate_path(path)

    def do_GET(self):
        route = urllib.parse.urlsplit(self.path).path
        if route == "/config.json":
            if self.role == "host":
                payload = {"runnerOrigin": self.cfg["runner"], "servedSha": self.cfg["servedSha"]}
            else:
                payload = {"hostOrigin": self.cfg["host"], "servedSha": self.cfg["servedSha"]}
            body = json.dumps(payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


class ReusableThreadingHTTPServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def _handler_class(role, cfg):
    return type(f"{role.capitalize()}Handler", (Handler,), {"role": role, "cfg": cfg})


def start(host_port=0, runner_port=0):
    """Start both local origins. Port 0 chooses a free port.

    Returns (host_origin, runner_origin, servers) where servers is a tuple of
    ThreadingHTTPServer instances; call shutdown()/server_close() to stop.
    """
    cfg = {"servedSha": resolve_served_sha()}
    host_dir = str(HOST_DIR)
    runner_dir = str(RUNNER_DIR)
    host_server = ReusableThreadingHTTPServer(("127.0.0.1", host_port), functools.partial(_handler_class("host", cfg), directory=host_dir))
    runner_server = ReusableThreadingHTTPServer(("127.0.0.1", runner_port), functools.partial(_handler_class("runner", cfg), directory=runner_dir))
    host_port_actual = host_server.server_address[1]
    runner_port_actual = runner_server.server_address[1]
    cfg["host"] = f"http://127.0.0.1:{host_port_actual}"
    cfg["runner"] = f"http://localhost:{runner_port_actual}"
    threads = []
    for server in (host_server, runner_server):
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        threads.append(thread)
    return cfg["host"], cfg["runner"], (host_server, runner_server)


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


def main(argv=None):
    parser = argparse.ArgumentParser(description="ATLAS JS isolation PoC 01 local two-origin server")
    parser.add_argument("--host-port", type=int, default=8790)
    parser.add_argument("--runner-port", type=int, default=8791)
    parser.add_argument("--no-open", action="store_true", help="do not try to open the browser")
    args = parser.parse_args(argv)
    host_origin, runner_origin, servers = start(args.host_port, args.runner_port)
    print(f"Served SHA: {resolve_served_sha()}", flush=True)
    print(f"Host:   {host_origin}/?test=1 (optional test hook) or {host_origin}/", flush=True)
    print(f"Runner: {runner_origin}/ (distinct local origin; do not open directly)", flush=True)
    print("Press Ctrl+C to stop.", flush=True)
    if not args.no_open:
        try:
            webbrowser.open(host_origin + "/")
        except Exception:
            pass
    try:
        threading.Event().wait()
    except KeyboardInterrupt:
        print("\nStopping…", flush=True)
    finally:
        stop(servers)
    return 0


if __name__ == "__main__":
    sys.exit(main())
