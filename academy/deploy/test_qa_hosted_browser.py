"""Browser test of the real QA bundle, before any deployment.

Serves qa-dist/ (built and verified) over local TLS, one virtual host per
Worker, with the exact response headers of each `_headers` file, and gives
the browser (Chromium, or those of PY_BROWSERS) a loopback proxy that only
knows the three QA hostnames. Nothing
reaches the network: a request to any other host is refused and reported.

This is a simulation of the hosted configuration, not a check of Cloudflare
(Access, propagation, edge MIME types): tools/check-qa-live.py does that.

    python3 academy/tools/build-qa.py && python3 academy/tools/verify-qa.py
    python3 -m pytest academy/deploy/test_qa_hosted_browser.py -v -p no:cacheprovider
"""
import http.server
import json
import mimetypes
import os
import pathlib
import select
import socket
import ssl
import subprocess
import sys
import threading
import urllib.parse

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIST = ROOT / "qa-dist"
sys.path.insert(0, str(ROOT / "academy" / "tests" / "browser"))
from conftest import act, pw  # noqa: E402,F401
import test_atlas_js as ui  # noqa: E402
import test_atlas_forms as forms_ui  # noqa: E402
import test_python  # noqa: E402

RELEASE = json.loads((DIST / "release.json").read_text(encoding="utf-8"))
ACADEMY = RELEASE["academyOrigin"]
RUNNER = RELEASE["runnerOrigin"]
JS_RUNNER = RELEASE["jsRunnerOrigin"]
HOSTS = {urllib.parse.urlsplit(o).netloc: DIST / d for o, d in ((ACADEMY, "academy"), (RUNNER, "runner"), (JS_RUNNER, "js-runner"))}
MIME = {".mjs": "text/javascript", ".js": "text/javascript", ".wasm": "application/wasm", ".json": "application/json", ".whl": "application/octet-stream"}


def headers_of(folder):
    """The `/*` rule of a Cloudflare static-assets `_headers` file."""
    found = []
    for line in (folder / "_headers").read_text(encoding="utf-8").splitlines():
        if line.startswith("  ") and ":" in line:
            name, value = line.strip().split(":", 1)
            found.append((name, value.strip()))
    return found


HEADERS = {host: headers_of(folder) for host, folder in HOSTS.items()}


class Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def do_GET(self):
        host = self.headers.get("Host", "")
        folder = HOSTS.get(host)
        path = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)
        target = (folder / path.lstrip("/")).resolve() if folder else None
        if target and target.is_dir():
            target = target / "index.html"
        ok = bool(target) and target.is_relative_to(folder) and target.is_file() and target.name != "_headers"
        body = target.read_bytes() if ok else b"not found"
        self.send_response(200 if ok else 404)
        kind = MIME.get(target.suffix) or mimetypes.guess_type(target.name)[0] if ok else "text/plain"
        self.send_header("Content-Type", kind or "application/octet-stream")
        self.send_header("Content-Length", str(len(body)))
        for name, value in HEADERS.get(host, []):
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(body)


class LoopbackProxy(http.server.BaseHTTPRequestHandler):
    """CONNECT to a QA hostname reaches the local TLS server; all else is refused."""
    target = None
    refused = []

    def log_message(self, *args):
        pass

    def do_CONNECT(self):
        if self.path not in {f"{host}:443" for host in HOSTS}:
            self.refused.append(self.path)
            self.send_error(403)
            return
        with socket.create_connection(self.target) as upstream:
            self.send_response(200)
            self.end_headers()
            pair = (self.connection, upstream)
            while True:
                for source in select.select(pair, [], [])[0]:
                    data = source.recv(65536)
                    if not data:
                        self.close_connection = True
                        return
                    (pair[1] if source is pair[0] else pair[0]).sendall(data)


@pytest.fixture(scope="module", params=[b for b in os.environ.get("PY_BROWSERS", "chromium").split(",") if b])
def hosted(request, pw, tmp_path_factory):  # noqa: F811
    folder = tmp_path_factory.mktemp("tls")
    subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=qa-simulation",
                    "-keyout", str(folder / "key.pem"), "-out", str(folder / "cert.pem")], check=True, capture_output=True)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    tls = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    tls.load_cert_chain(folder / "cert.pem", folder / "key.pem")
    server.socket = tls.wrap_socket(server.socket, server_side=True)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    LoopbackProxy.target = ("127.0.0.1", server.server_port)
    proxy = http.server.ThreadingHTTPServer(("127.0.0.1", 0), LoopbackProxy)
    proxy.daemon_threads = True
    threading.Thread(target=proxy.serve_forever, daemon=True).start()
    args = {"args": ["--no-sandbox", "--ignore-certificate-errors"]} if request.param == "chromium" else {}
    browser = getattr(pw, request.param).launch(**args, proxy={"server": f"http://127.0.0.1:{proxy.server_port}"})
    yield browser
    browser.close()
    proxy.shutdown()
    server.shutdown()


@pytest.fixture
def page(hosted):
    context = hosted.new_context(ignore_https_errors=True, accept_downloads=True)
    p = ui._make_page(context, ACADEMY + "/")
    p.console_errors = []
    p.on("console", lambda m: p.console_errors.append(m.text) if m.type == "error" else None)
    yield p
    context.close()


def assert_contained(p):
    """Only the three packaged origins were contacted, with no page error."""
    origins = {f"{u.scheme}://{u.netloc}" for u in map(urllib.parse.urlsplit, p.requests) if u.scheme in ("http", "https")}
    assert origins <= {ACADEMY, RUNNER, JS_RUNNER}, origins
    assert p.errors == [], p.errors
    assert [e for e in p.console_errors if "Content Security Policy" in e] == [], p.console_errors


def test_atlas_is_available_without_any_url_flag_and_names_the_hosted_origin(page):
    ui.open_js_workspace(page)
    assert urllib.parse.urlsplit(page.url).query == ""
    assert page.evaluate("import('/atlas/hosted.mjs').then((m) => m.ATLAS_HOSTED)") == {"academyOrigin": ACADEMY, "jsRunnerOrigin": JS_RUNNER}
    text = page.inner_text("body")
    for wrong in ("127.0.0.1", "localhost", "?atlas=1", "&atlas-js=1"):
        assert wrong not in text, wrong
    assert_contained(page)


def test_modules_2_and_3_run_in_the_separate_runner_save_and_survive_a_reload(page):
    ui.open_js_workspace(page)
    m2 = ui.curriculum_content(page)["items"]["atlas.js-variables-types"]
    assert ui.run_curriculum_tests(page, m2["solutionCode"], m2["id"])["status"] == "passed"
    assert any(u.startswith(JS_RUNNER + "/") for u in page.requests), "the JavaScript Runner origin was used"
    broken = ui.run_curriculum_tests(page, "function productPriceLabel() {}")
    assert broken["status"] != "passed", broken["overall"]
    m3 = ui.dom_content(page)["items"]["atlas.js-dom-interactive-cart"]
    assert ui.run_dom_tests(page, m3["solutionCode"], m3["id"])["status"] == "passed"
    _, preview = ui.dom_preview_state(page)
    assert preview["scriptCount"] == 0 and preview["csp"], preview
    ui.wait_js_db(page, lambda s: len(ui.js_section(s)["module3"]["attempts"]) == 1)
    before = ui.js_section(ui.atlas_db_state(page))
    page.reload()
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(300)
    ui.open_js_workspace(page)
    after = ui.js_section(ui.atlas_db_state(page))
    assert after["attempts"] == before["attempts"] and len(after["attempts"]) == 2
    assert after["module3"]["attempts"] == before["module3"]["attempts"] and len(after["module3"]["attempts"]) == 1
    assert_contained(page)


def test_module_4_runs_saves_and_survives_a_reload(page):
    forms_ui.open_item(page, "checkout")
    forms_ui.write(page, forms_ui.solution(page, "checkout"))
    forms_ui.run(page)
    page.locator(forms_ui.PREVIEW + "#pay").click()
    page.locator(forms_ui.PREVIEW + "#name-error", has_text="Enter your name.").wait_for()
    forms_ui.run_tests(page)
    page.wait_for_selector("#formsVerdict:has-text('All checks passed.')")
    before = forms_ui.forms(page)
    page.reload()
    page.wait_for_selector("#nav button")
    forms_ui.open_item(page, "checkout")
    assert forms_ui.forms(page) == before and len(before["attempts"]) == 1
    assert_contained(page)


def test_infinite_loop_stops_and_learner_code_cannot_reach_the_host(page):
    ui.open_js_workspace(page)
    assert ui.run_js(page, "while (true) {}", 25000)["status"] != "completed"
    probe = ui.run_js(page, "console.log(typeof fetch, typeof window, typeof indexedDB, typeof postMessage, typeof WebAssembly);")
    assert probe["status"] == "ok" and " ".join(probe["console"]).count('"undefined"') == 5, probe
    assert_contained(page)


def test_the_js_runner_refuses_to_be_framed_by_another_site(hosted):
    context = hosted.new_context(ignore_https_errors=True)
    p = context.new_page()
    refused = []
    p.on("console", lambda m: refused.append(m.text) if "frame-ancestors" in m.text else None)
    # about:blank has no policy of its own: only the Runner's can refuse.
    p.evaluate("(src) => { const f = document.createElement('iframe'); f.src = src; document.body.append(f); }", JS_RUNNER + "/")
    for _ in range(50):
        if refused:
            break
        p.wait_for_timeout(100)
    # WebKit names the page it refused, and not who may show it.
    named = JS_RUNNER if hosted.browser_type.name == "webkit" else ACADEMY
    assert refused and named in refused[0], refused
    context.close()


def test_python_workspace_still_runs_in_its_own_runner(page):
    test_python.open_exercise(page)
    assert "hosted 42" in test_python.run(page, "print('hosted', 6 * 7)")
    assert any(u.startswith(RUNNER + "/") for u in page.requests)
    assert_contained(page)
