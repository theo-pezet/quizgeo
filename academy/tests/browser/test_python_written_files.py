"""The files that a project writes are shown under the console, as text."""
from conftest import act
from test_python import origins, page, pybrowser, wait_until  # noqa: F401


def new_project(page, template, name="files"):
    act(page, "lab")
    page.locator('[data-action^="lab-"]', has_text="Python Workspace").first.click()
    act(page, "py-projects")
    page.fill("#pyNewName", name)
    page.select_option("#pyNewTemplate", template)
    act(page, "py-pjnew")
    page.wait_for_selector("#pyTodo")
    wait_until(page, "document.getElementById('pyStatus').textContent.includes('ready')", 60000)


def go_and_wait(page, action):
    before = page.evaluate("document.getElementById('pyStatus').dataset.runs")
    act(page, action)
    wait_until(page, f"document.getElementById('pyStatus').dataset.runs !== '{before}'", 60000)


def write_main(page, code):
    act(page, "py-pjfile-main.py")
    page.fill("#pyCode", code)
    go_and_wait(page, "py-pjrun")


def test_the_report_of_a_project_is_shown_and_downloaded(page, tmp_path):  # noqa: F811
    new_project(page, "harbor-pine-monday")
    model = page.evaluate("import('/python/content/harbor-monday.mjs').then(m => m.HARBOR_MONDAY_TEMPLATE.modelFiles)")
    for path, text in model.items():
        act(page, "py-pjfile-" + path)
        page.fill("#pyCode", text)
    go_and_wait(page, "py-pjtest")
    assert page.inner_text("#pyWritten") == "", "the tests of a project show no file"
    go_and_wait(page, "py-pjrun")
    page.click("#pyWritten summary")
    shown = page.inner_text("#pyWritten pre")
    assert shown.strip() == page.inner_text("#pyConsole").strip()
    with page.expect_download() as got:
        page.click('#pyWritten [data-action="py-pjwritten-0"]')
    assert got.value.suggested_filename == "report.md"
    target = tmp_path / "report.md"
    got.value.save_as(target)
    assert target.read_text(encoding="utf-8").strip() == shown.strip()
    # Not saved with the project, and gone when the program fails.
    assert page.locator('[data-action="py-pjfile-outputs/report.md"]').count() == 0
    write_main(page, "print(1 / 0)")
    assert page.inner_text("#pyWritten") == ""
    assert page.csp == [] and page.errors == []


HOSTILE = r'''
import os

os.makedirs("outputs/deep/deeper", exist_ok=True)
open("outputs/page.html", "w").write("<img src=x onerror=\"document.title='owned'\"><script>document.title='owned'</script>")
open("outputs/image.png", "wb").write(b"\x89PNG\r\n\x1a\n\x00\xff")
open("outputs/zero.txt", "w").write("a\0b")
open("outputs/long.txt", "w").write("x" * 200_001)
open("outputs/<b>name<b>.txt", "w").write("bad name")
open("outputs/.hidden", "w").write("hidden")
open("outputs/deep/deeper/far.txt", "w").write("too deep")
open("outputs/empty.txt", "w").write("")
os.symlink("/lib", "outputs/link")
open("main.py", "a").write("# changed by the run")
print("written")
'''


def test_nothing_strange_reaches_the_page(page):  # noqa: F811
    new_project(page, "harbor-pine-monday")
    write_main(page, HOSTILE)
    assert "written" in page.inner_text("#pyConsole"), page.inner_text("#pyConsole")
    text = page.inner_text("#pyWritten")
    names = page.locator("#pyWritten summary").all_inner_texts()
    assert [n.split()[0] for n in names] == ["main.py", "outputs/empty.txt", "outputs/page.html"], names
    for name in ["outputs/image.png", "outputs/zero.txt", "outputs/long.txt"]:
        assert name in text
    for name in ["name<b>", "hidden", "far.txt", "link"]:
        assert name not in text
    assert text.count("Too long, or not a text") == 3
    page.locator("#pyWritten summary", has_text="page.html").click()
    assert "<script>" in page.locator("#pyWritten details[open] pre").inner_text()
    assert page.locator("#pyWritten img, #pyWritten script, #pyWritten a").count() == 0 and page.title() != "owned"
    write_main(page, "import os\nos.makedirs('outputs', exist_ok=True)\nfor i in range(30):\n    open(f'outputs/{i:02}.txt', 'w').write(str(i))\nprint('many')")
    assert page.locator("#pyWritten summary").count() == 12 and "18 more not shown." in page.inner_text("#pyWritten")
    write_main(page, "print('nothing written')")
    assert page.inner_text("#pyWritten") == ""
    assert page.csp == [] and page.errors == []


def test_a_forged_message_is_checked_again(page):  # noqa: F811
    # The program may speak to the runner page itself: names and sizes are checked there, then in Academy.
    new_project(page, "harbor-pine-monday")
    code = r'''
import js
from pyodide.ffi import to_js

real = js.self.postMessage.bind(js.self)
seen = js.Array.new()
js.self.postMessage = js.Array.prototype.push.bind(seen)
print("x" * 9000)
print("y" * 9000)
js.self.postMessage = real


def say(**message):
    real(to_js(message, dict_converter=js.Object.fromEntries))


say(type="written", id=seen[0].id, more=1e9, files=[
    {"path": "../../etc/passwd", "size": 1, "text": "a"}, {"path": "<img src=x>.txt", "size": 1, "text": "a"}, {"path": 5, "text": "a"}, None,
    {"path": "good.txt", "size": "1<b>", "text": "fine"}, {"path": "big.txt", "size": 9, "text": "x" * 200_001}, {"path": "object.txt", "size": 2, "text": {"a": 1}},
])
say(type="written", id=seen[0].id, files=[{"path": "second.txt", "size": 1, "text": "a"}])
open("own.txt", "w").write("the real list comes too late")
'''
    write_main(page, code)
    text = page.inner_text("#pyWritten")
    assert "good.txt" in text, "the forged message did not pass: this test shows nothing. " + page.inner_text("#pyConsole")[-400:]
    assert "passwd" not in text and "img" not in text and "second.txt" not in text and "999 more" in text, text
    assert page.locator("#pyWritten summary").count() == 1 and text.count("Too long, or not a text") == 2, text
    assert page.locator("#pyWritten img, #pyWritten b").count() == 0
    assert page.csp == []


def test_the_files_can_be_read_on_a_phone(page):  # noqa: F811
    new_project(page, "harbor-pine-monday")
    act(page, "py-pjfile-main.py")
    page.fill("#pyCode", "import os\nos.makedirs('outputs', exist_ok=True)\nopen('outputs/a-very-long-name-for-a-report-of-the-week.csv', 'w').write('a,b\\n' * 40 + 'x' * 300)")
    page.set_viewport_size({"width": 320, "height": 700})
    go_and_wait(page, "py-pjrun")
    page.locator("#pyWritten summary").first.click()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
