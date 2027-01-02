"""The biggest file of Python is lost on the way: say so at once, and Try again works when the network is back."""
import http.server
import os
import socket

import pytest

from conftest import act
from test_python import origins, pybrowser, wait_until  # noqa: F401
from test_python_first_lines import open_python

WASM = "/pyodide/pyodide.asm.wasm"


# Half: Firefox takes it for the whole file, and must not keep it for the next starts.
@pytest.mark.parametrize("lost, sent", [(WASM, "nothing"), (WASM, "half"), ("/harness.py", "half")])
def test_a_cut_download_is_said_and_can_be_tried_again(pybrowser, origins, monkeypatch, lost, sent):  # noqa: F811
    serve = http.server.SimpleHTTPRequestHandler.do_GET

    def cut(self):  # by the server itself: a route of Playwright can miss the requests of a worker
        if not self.path.startswith(lost):
            return serve(self)
        if sent == "half":
            path = self.translate_path(self.path)
            size = os.path.getsize(path)
            self.send_response(200)
            self.send_header("Content-Type", self.guess_type(path))
            self.send_header("Content-Length", str(size))
            self.end_headers()
            with open(path, "rb") as f:
                self.wfile.write(f.read(size // 2))
        self.connection.shutdown(socket.SHUT_RDWR)
        self.close_connection = True

    ctx = pybrowser.new_context()
    try:
        p = ctx.new_page()
        p.set_default_timeout(20000)
        monkeypatch.setattr(http.server.SimpleHTTPRequestHandler, "do_GET", cut)
        p.goto(origins[0] + "/")
        p.wait_for_selector("#nav button")
        open_python(p)
        act(p, "py-open-py0.first-print")
        wait_until(p, "document.getElementById('pyStatus')?.textContent === 'Python did not start'", 30000)
        assert "Python could not be loaded" in p.inner_text("#pyExplain")
        monkeypatch.undo()
        act(p, "py-retry")
        wait_until(p, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)
    finally:
        ctx.close()


def test_the_next_start_asks_for_no_file_again(pybrowser, origins, monkeypatch):  # noqa: F811
    serve, asked = http.server.SimpleHTTPRequestHandler.do_GET, []
    monkeypatch.setattr(http.server.SimpleHTTPRequestHandler, "do_GET", lambda self: (asked.append(self.path), serve(self)))
    ctx = pybrowser.new_context()
    try:
        p = ctx.new_page()
        p.set_default_timeout(20000)
        for start in (1, 2):
            asked.clear()
            p.goto(origins[0] + "/")
            p.wait_for_selector("#nav button")
            open_python(p)
            act(p, "py-open-py0.first-print")
            wait_until(p, "document.getElementById('pyStatus')?.textContent.includes('ready')", 60000)
            p.wait_for_timeout(4000)  # the offline copy fills up after the first start
        assert not [a for a in asked if a.startswith(WASM)], asked
    finally:
        ctx.close()
