"""Serves the prototype on two origins (throwaway; not part of Academy).

  host   http://127.0.0.1:8765  stands in for Academy (owns the saves)
  runner http://localhost:8766  runs Python (a different origin: different host)

Every runner response carries a restrictive Content-Security-Policy, so the
runner page and its worker can only load files from the runner origin and
cannot open any connection elsewhere. With --isolated, both origins are
cross-origin isolated (COOP/COEP), which enables SharedArrayBuffer and so a
gentle KeyboardInterrupt before the worker is terminated.

  python3 serve.py [--isolated] [--host-port 8765] [--runner-port 8766]
"""
import argparse, functools, http.server, os, socketserver, threading

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("--isolated", action="store_true")
ap.add_argument("--host-port", type=int, default=8765)
ap.add_argument("--runner-port", type=int, default=8766)
ap.add_argument("--bind", default="127.0.0.1")
args = ap.parse_args()
HOST_ORIGIN = f"http://127.0.0.1:{args.host_port}"
RUNNER_ORIGIN = f"http://localhost:{args.runner_port}"

RUNNER_CSP = "; ".join([
    "default-src 'none'",
    "script-src 'self' 'wasm-unsafe-eval'",  # Pyodide compiles WebAssembly; no 'unsafe-eval' needed for our code
    "worker-src 'self'",
    "connect-src 'self'",  # packages are fetched from the runner origin only
    "img-src 'self' data: blob:",
    "style-src 'self'",
    f"frame-ancestors {HOST_ORIGIN}",  # only the host may embed the runner
    "base-uri 'none'",
    "form-action 'none'",
])


class Handler(http.server.SimpleHTTPRequestHandler):
    role = "host"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".mjs": "text/javascript", ".wasm": "application/wasm", ".whl": "application/zip"}

    def log_message(self, *a):
        pass

    def end_headers(self):
        if self.role == "runner":
            self.send_header("Content-Security-Policy", RUNNER_CSP)
            # Runner files may only be embedded/loaded by the host (cross-origin
            # isolation needs "cross-origin"; frame-ancestors still restricts embedding).
            self.send_header("Cross-Origin-Resource-Policy", "cross-origin" if args.isolated else "same-origin")
            self.send_header("Cache-Control", "public, max-age=3600")
            self.send_header("Service-Worker-Allowed", "/")
            self.send_header("X-Runner-Config", HOST_ORIGIN)
        else:
            self.send_header("Content-Security-Policy", f"default-src 'self'; frame-src {RUNNER_ORIGIN}; img-src 'self' data:; base-uri 'none'")
            self.send_header("Cache-Control", "no-store")
        if args.isolated:
            self.send_header("Cross-Origin-Opener-Policy", "same-origin")
            self.send_header("Cross-Origin-Embedder-Policy", "require-corp")
        super().end_headers()

    def do_GET(self):
        if self.role == "runner" and self.path.split("?")[0] == "/config.json":
            body = ('{"hostOrigin": "%s"}' % HOST_ORIGIN).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if self.role == "host" and self.path.split("?")[0] == "/config.json":
            body = ('{"runnerOrigin": "%s"}' % RUNNER_ORIGIN).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()


def serve(role, port, directory):
    h = type(role, (Handler,), {"role": role})
    httpd = socketserver.ThreadingTCPServer((args.bind, port), functools.partial(h, directory=directory))
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


socketserver.TCPServer.allow_reuse_address = True
serve("host", args.host_port, os.path.join(HERE, "host"))
serve("runner", args.runner_port, os.path.join(HERE, "runner"))
print(f"host {HOST_ORIGIN}  runner {RUNNER_ORIGIN}  isolated={args.isolated}", flush=True)
threading.Event().wait()
