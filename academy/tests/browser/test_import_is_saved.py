"""“Imported” is said once the work is saved, and not before."""
import io
import json
import zipfile

from test_backup import PYTHON_FIXTURE, open_python_home
from test_python import origins, page, pybrowser, saved, wait_until  # noqa: F401

RESULT = "document.getElementById('pyImportResult').textContent"
FULL = "() => { IDBObjectStore.prototype.put = () => { throw new DOMException('full', 'QuotaExceededError'); }; }"
# Each write stays open until window.release: nothing is saved before.
SLOW = """() => { const put = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (...a) { const r = put.apply(this, a), wait = () => { if (!window.release) this.get('state').onsuccess = wait; }; wait(); window.writing = true; return r; }; }"""


def choose(p, tmp_path, before):
    file = tmp_path / "python.json"
    file.write_text(json.dumps({"format": "skilltrail.python.backup", "version": 2, "data": PYTHON_FIXTURE["data"]}), encoding="utf-8")
    open_python_home(p)
    p.wait_for_selector("#pyImport", state="attached")
    p.wait_for_timeout(500)
    p.evaluate(before)
    p.set_input_files("#pyImport", str(file))


def test_a_full_browser_says_that_nothing_was_imported(page, tmp_path):  # noqa: F811
    choose(page, tmp_path, FULL)
    wait_until(page, RESULT + ".length > 20")
    page.wait_for_timeout(300)
    said = page.evaluate(RESULT)
    assert said.startswith("Nothing imported") and "no room left" in said, said


def test_the_work_is_saved_when_the_page_says_so(page, tmp_path):  # noqa: F811
    choose(page, tmp_path, SLOW)
    wait_until(page, "window.writing === true")
    page.wait_for_timeout(300)
    assert not page.evaluate(RESULT).startswith("Imported")
    page.evaluate("window.release = true")
    wait_until(page, RESULT + ".startsWith('Imported')")
    assert saved(page) == PYTHON_FIXTURE["data"]


def test_a_project_that_could_not_be_saved_is_not_imported(page, tmp_path):  # noqa: F811
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as z:
        z.writestr("main.py", "print('hello')")
    open_python_home(page)
    page.locator('[data-action="py-projects"]:visible').first.click()
    page.wait_for_selector("input[type=file][accept*='.zip']", state="attached")
    page.wait_for_timeout(500)
    page.evaluate(FULL)
    page.set_input_files("input[type=file][accept*='.zip']", {"name": "harbor.zip", "mimeType": "application/zip", "buffer": data.getvalue()})
    page.get_by_text("Nothing imported").wait_for(timeout=10000)
    assert "no room left" in page.inner_text("#pyProjectResult")
    assert "harbor" not in page.inner_text("#main")
