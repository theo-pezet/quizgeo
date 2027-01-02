"""A project of one file is “1 file”, in the message of the import and in the list."""
import zipfile

from conftest import act
from test_python import origins, page, pybrowser  # noqa: F401
from test_python_first_lines import open_python


def test_one_file_is_singular(page, tmp_path):  # noqa: F811
    archive = tmp_path / "solo.zip"
    with zipfile.ZipFile(archive, "w") as z:
        z.writestr("solo/main.py", "print(1)\n")
        z.writestr("solo/.DS_Store", "x")
    open_python(page)
    act(page, "py-projects")
    page.set_input_files("#pyProjectImport", str(archive))
    page.wait_for_selector("text=Imported as")
    assert "1 file, 1 system file skipped." in page.inner_text("main")
    act(page, "py-projects")
    assert "1 file · runs main.py" in page.locator('[data-action="py-pjopen-solo"]').inner_text()
