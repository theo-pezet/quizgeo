// First steps with text and patterns: other right ways of writing pass. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { TEXT_STEPS } from "./content/text-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const raw = String.raw;

const OTHERS = {
  "text-pieces": [
    raw`def clean_line(line):
    result = ""
    for i, piece in enumerate(line.split(";")):
        if i > 0:
            result += "; "
        result += piece.strip()
    return result`,
    raw`import re
def clean_line(line):
    return re.sub(r"\s*;\s*", ";", line.strip()).replace(";", "; ")`,
  ],
  "text-ends": [
    raw`def photos(names):
    return [n for n in names if n.upper().endswith((".JPG", ".PNG")) and n[:5].upper() != "DRAFT"]`,
    raw`import re
def photos(names):
    return [n for n in names if re.search(r"\.(jpg|png)$", n, re.IGNORECASE) and not re.match("draft", n, re.I)]`,
  ],
  "text-search": [
    raw`import re
def order_number(message):
    numbers = re.findall(r"[0-9]+", message)
    return numbers[0] if numbers else None`,
    raw`def order_number(message):
    number = ""
    for c in message:
        if c.isdigit():
            number += c
        elif number:
            break
    return number or None`,
  ],
  "text-shape": [
    raw`import re
def is_order_code(text):
    return bool(re.match(r"^HP-[0-9]{4}-[0-9]{4}$", text))`,
    raw`def is_order_code(text):
    parts = text.split("-")
    return len(parts) == 3 and parts[0] == "HP" and all(len(p) == 4 and p.isdigit() for p in parts[1:])`,
  ],
  "text-findall": [
    raw`import re
def prices(text):
    return [float(m.group(1)) for m in re.finditer(r"€(\d+(?:\.\d+)?)", text)]`,
    raw`import re
def prices(text):
    return list(map(float, re.findall(r"€([\d.]+)", text)))`,
  ],
  "text-groups": [
    raw`import re
def order_line(text):
    m = re.match(r"^(?P<n>\d+) x (?P<name>.+)$", text)
    return (int(m["n"]), m["name"]) if m else None`,
    raw`def order_line(text):
    number, x, name = text.partition(" x ")
    if number.isdigit() and name:
        return int(number), name`,
  ],
  "text-replace": [
    raw`def tidy(text):
    return " ".join(text.split())
def hide_digits(text):
    return "".join("*" if c.isdigit() else c for c in text)`,
  ],
  "text-greedy": [
    raw`import re
def quoted_names(text):
    return re.findall(r'"(.+?)"', text)`,
    raw`def quoted_names(text):
    return text.split('"')[1::2]`,
  ],
  "text-inside": [
    raw`import re
def order_numbers(text):
    return [w for w in re.split(r"[^A-Za-z0-9-]+", text) if re.fullmatch(r"HP-\d{4}", w)]`,
    raw`import re
def order_numbers(text):
    return re.findall(r"(?<!\w)HP-[0-9]{4}(?!\d)", text)`,
    raw`import re
def order_numbers(text):
    return [m.group() for m in re.finditer(r"\bHP-\d\d\d\d\b", text)]`,
  ],
};

test("other right ways of writing pass", { timeout: 120_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of TEXT_STEPS.exercises) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of others) for (const seed of [1, 7, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
  // The questions say what Python really gives.
  const ns = py.globals.get("dict")();
  py.runPython(TEXT_STEPS.exercises.find((e) => e.id === "py9.text-choice").code, { globals: ns });
  assert.equal(py.runPython("repr((A, B, C is None, len(D), E))", { globals: ns }), "(['12', '3'], None, True, 2, True)");
});

test("the steps come before the UTM cleaner", () => {
  assert.equal(MODULES[MODULES.indexOf(TEXT_STEPS) + 1].id, "text-and-files");
});

test("What is left of these lines: the right answers are what Python gives", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const x = TEXT_STEPS.exercises.find((e) => e.id === "py9.text-kept");
  const says = (id) => { const q = x.questions.find((v) => v.id === id); return q.options[q.answer]; };
  const got = JSON.parse(py.runPython(x.code + "\nimport json\njson.dumps([len(A), repr(B[1]), repr(C), repr(D), repr(E)])"));
  assert.equal(got[0], 2);
  assert.ok(says("q_kept").startsWith("Two"));
  assert.ok(says("q_missing").startsWith(got[1]));
  assert.equal(says("q_pieces"), got[2]);
  assert.equal(says("q_hide"), got[3]);
  assert.equal(got[4], "'35'");
});
