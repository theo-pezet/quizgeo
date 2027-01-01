"""The Academy is updated while its page is open: a laboratory opened afterwards gets new files, next to old ones already in the page."""
import functools
import http.server
import pathlib
import threading

import pytest

from conftest import act
from test_python import pybrowser, wait_until  # noqa: F401

ROOT = pathlib.Path(__file__).resolve().parents[2]


class Site(http.server.SimpleHTTPRequestHandler):
    """The Academy as it is, then its next version: a shared file has something more, and the laboratory uses it."""

    updated = False

    def do_GET(self):
        path = self.path.split("?")[0]
        if Site.updated and path in ("/ui-kit.mjs", "/python/ui.mjs"):
            body = (ROOT / path[1:]).read_text(encoding="utf-8")
            body = body + "\nexport const addedLater = 1;\n" if path == "/ui-kit.mjs" else 'import { addedLater } from "../ui-kit.mjs";\n' + body
            data = body.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "public, max-age=0, must-revalidate")  # as the hosting does
        super().end_headers()

    def log_message(self, *args):
        pass


Site.extensions_map = {**Site.extensions_map, ".mjs": "text/javascript", ".js": "text/javascript"}


@pytest.fixture
def site():
    Site.updated = False
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Site, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}/"
    server.shutdown()
    server.server_close()


@pytest.fixture
def page(pybrowser):  # noqa: F811
    context = pybrowser.new_context()  # no route here: it would switch off the memory Safari keeps of its modules
    yield context.new_page()
    context.close()


def test_a_laboratory_opens_after_an_update(page, site):
    page.goto(site, timeout=40000)
    page.wait_for_selector("#nav button")
    page.wait_for_timeout(1500)  # everything asked for at the start has arrived, as in a page left open
    Site.updated = True
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    wait_until(page, "!!document.getElementById('labLoadError')", 20000)
    said = page.inner_text("#labLoadError .notice")
    page.locator("#labLoadError [data-action='retry-load-lab-python']").click()
    page.wait_for_selector("#pyImport", state="attached", timeout=20000)  # through the reload; the title is already there while it loads
    assert "The Academy was updated while this page was open" in said, said
