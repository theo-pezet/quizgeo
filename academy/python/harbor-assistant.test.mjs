// Practice project "Should an assistant sort the messages?": the figures of the
// model answer, calculated again without Python.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ASSISTANT_FIGURES, ASSISTANT_WORDS, HARBOR_ASSISTANT_TEMPLATE as T } from "./content/harbor-assistant.mjs";
import { PRACTICE_TEMPLATES } from "./content/harbor-pine.mjs";
import { checkPath } from "./projects.mjs";

const read = (name) => JSON.parse(readFileSync(new URL("./datasets/harbor-assistant/" + name, import.meta.url), "utf8"));
const messages = read("messages.json"), recorded = read("answers.json");
const LABEL = /\b(delivery|return|question|safety)\b/gi;

function figures(prompt, danger) {
  const out = { right: 0, wrong: 0, person: 0, missed: [] };
  let calls = 0;
  for (const m of messages) {
    let label = danger.some((w) => new RegExp(`\\b${w}\\b`, "i").test(m.text)) ? "safety" : null;
    for (const answer of label ? [] : recorded[prompt].answers[m.id].slice(0, 3)) {
      calls++;
      const found = new Set((answer.match(LABEL) ?? []).map((x) => x.toLowerCase()));
      if (found.size === 1) { [label] = found; break; }
    }
    out[label === null ? "person" : label === m.label ? "right" : "wrong"]++;
    if (label && m.label === "safety" && label !== "safety") out.missed.push(m.id);
  }
  const cents = Math.round(((calls * 0.004 + ((out.person + out.wrong * 5) / 60) * 24) * 3000 * 100) / messages.length);
  return { ...out, cost: cents / 100 };
}

test("the trial: 40 different messages, answers for both prompts, invented data", () => {
  assert.equal(messages.length, 40);
  assert.equal(new Set(messages.map((m) => m.text)).size, 40);
  assert.equal(messages.filter((m) => m.label === "safety").length, 8);
  for (const p of ["A", "B"]) {
    assert.deepEqual(Object.keys(recorded[p].answers), messages.map((m) => m.id));
    assert.ok(Object.values(recorded[p].answers).every((tries) => tries.length >= 1 && tries.length <= 3));
  }
  assert.doesNotMatch(JSON.stringify(messages), /@|\+\d{6}/);
});

test("the model answer rests on recomputed figures", () => {
  for (const [key, danger] of [["plain", []], ["words", ASSISTANT_WORDS]]) for (const p of ["A", "B"]) assert.deepEqual(figures(p, danger), ASSISTANT_FIGURES[key][p], key + p);
  const text = T.model.join(" ");
  for (const part of ["36 right out of 40, against 33", "3 of the 8 dangerous", "1 dangerous message instead of 3", "€1,200", "about €341"]) assert.ok(text.includes(part), part);
  assert.equal(Math.round(ASSISTANT_FIGURES.words.B.cost), 341);
  assert.equal((3000 / 60) * 24, 1200);
});

test("template: valid paths, nothing given away, its own test data", () => {
  for (const p of [...Object.keys(T.files), ...Object.keys(T.dataFiles), ...Object.keys(T.modelFiles)]) assert.equal(checkPath(p), null, p);
  for (const p of Object.values(T.dataFiles)) assert.ok(existsSync(new URL("./" + p, import.meta.url)), p);
  assert.equal(T.files["assistant/sorting.py"].match(/raise NotImplementedError/g).length, 3);
  assert.doesNotMatch(T.modelFiles["assistant/sorting.py"], /NotImplementedError/);
  assert.doesNotMatch(T.files["tests/test_sorting.py"], /data\//);
  assert.equal(T.grid.length, 8);
  assert.equal(PRACTICE_TEMPLATES[T.id], T);
});

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
test("the program gives these figures; other right ways pass, usual mistakes do not", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const run = (sorting, words = []) => {
    const files = { ...T.files, ...Object.fromEntries(Object.entries(T.dataFiles).map(([p, from]) => [p, readFileSync(new URL("./" + from, import.meta.url), "utf8")])), "assistant/sorting.py": sorting };
    files["config.py"] = files["config.py"].replace("DANGER_WORDS = []", "DANGER_WORDS = " + JSON.stringify(words));
    py.globals.set("files", py.toPy(files));
    return JSON.parse(py.runPython(`
import contextlib, importlib, io, json, os, runpy, shutil, sys
shutil.rmtree("/project", ignore_errors=True)
for path, text in files.items():
    os.makedirs(os.path.dirname("/project/" + path), exist_ok=True)
    open("/project/" + path, "w").write(text)
os.chdir("/project")
sys.path[:] = ["/project"] + [p for p in sys.path if p != "/project"]
for name in [n for n in sys.modules if n in ("config", "main") or n.split(".")[0] in ("assistant", "tests")]:
    del sys.modules[name]
importlib.invalidate_caches()
space = runpy.run_path("tests/test_sorting.py")
failed = []
for name in [n for n in space if n.startswith("test_")]:
    try:
        space[name]()
    except Exception:
        failed.append(name)
out = io.StringIO()
with contextlib.redirect_stdout(out):
    try:
        runpy.run_path("main.py", run_name="__main__")
    except Exception as e:
        print("stopped:", type(e).__name__)
json.dumps({"failed": failed, "out": out.getvalue()})`));
  };
  const model = T.modelFiles["assistant/sorting.py"];
  assert.equal(run(T.files["assistant/sorting.py"]).failed.length, 5);
  for (const [key, danger] of [["plain", []], ["words", ASSISTANT_WORDS]]) {
    const { failed, out } = run(model, danger);
    assert.deepEqual(failed, []);
    for (const p of ["A", "B"]) {
      const f = ASSISTANT_FIGURES[key][p], part = out.split(`## Prompt ${p}`)[1].split("## Prompt")[0];
      assert.ok(part.includes(`right ${f.right}, wrong ${f.wrong}, to a person ${f.person}`) && part.includes(`missed: ${f.missed.length} of 8`) && part.includes(`month: ${f.cost.toFixed(2)} €`), part);
      assert.equal(part.includes("in smoke grey"), key === "words");
    }
  }
  const mistakes = [
    ["len(found) == 1", "found"],
    ["label in words(answer)", "label in answer.lower()"],
    ["answers[:max_tries]", "answers"],
    ["set(words(text)) & {w.lower() for w in danger_words}", "any(w in text.lower() for w in danger_words)"],
    ['if message["label"] == "safety":', 'if label == "safety":'],
    ['if label is None:\n            result["person"] += 1', 'if label is None:\n            result["person"] += 1\n            if message["label"] == "safety":\n                result["missed"].append(message["id"])'],
    ["* messages_per_month / len(decisions)", "* messages_per_month"],
    ["minutes / 60", "minutes"],
  ];
  for (const [from, to] of mistakes) {
    assert.ok(model.includes(from), from);
    assert.ok(run(model.replace(from, to)).failed.length, "not caught: " + to);
  }
  const other = model.replace(/def words[\s\S]*?\n\n\n/, "").replace(/    if set\(words[\s\S]*?"calls": calls}\n(?=\n\ndef judge)/, `    has = lambda word, where: re.search(rf"\\b{re.escape(word)}\\b", where, re.IGNORECASE) is not None
    if any(has(w, text) for w in danger_words):
        return dict(label="safety", by="word", calls=0)
    read = 0
    while read < min(max_tries, len(answers)):
        found = {x for x in labels if has(x, answers[read])}
        read += 1
        if len(found) == 1:
            return dict(label=found.pop(), by="model", calls=read)
    return dict(label=None, by="person", calls=read)
`);
  assert.notEqual(other, model);
  assert.deepEqual(run(other).failed, []);
});
