"""The colour editor of projects arrives while the learner writes: no key is lost, and the caret stays."""
from conftest import act
from test_python import origins, pybrowser  # noqa: F401
from test_python_first_lines import open_python


def test_the_editor_that_arrives_late_keeps_the_keyboard(pybrowser, origins):  # noqa: F811
    ctx = pybrowser.new_context()
    try:
        p = ctx.new_page()
        p.set_default_timeout(15000)
        held = []
        ctx.route("**/codemirror.bundle.mjs*", lambda route: held.append(route))
        p.goto(origins[0] + "/")
        p.wait_for_selector("#nav button")
        open_python(p)
        act(p, "py-projects")
        p.locator("#pyEditorPref").check()
        p.fill("#pyNewName", "late")
        act(p, "py-pjnew")
        p.locator("#pyCode").focus()
        p.evaluate("document.getElementById('pyCode').setSelectionRange(0, 0)")
        p.keyboard.type("# ab")
        for _ in range(50):
            if held:
                break
            p.wait_for_timeout(100)
        held[0].continue_()
        p.locator(".cm-editor").wait_for()
        p.keyboard.type("cd")
        assert p.input_value("#pyCode").startswith("# abcd"), p.input_value("#pyCode")[:40]
    finally:
        ctx.close()
