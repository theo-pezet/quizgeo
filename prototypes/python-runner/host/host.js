// Host page (stands in for Academy). Owns the learner's code and saves;
// talks to the runner (another origin) only through validated messages.

const STORE = "skilltrail.python.v1"; // separate from every Academy key
const PROJECT = "proto.cpa-by-channel";
const { runnerOrigin } = await (await fetch("config.json")).json();
const SAMPLE = await (await fetch("campaigns.csv")).arrayBuffer(); // the exercise's dataset, loaded once
const $ = (id) => document.getElementById(id);
const frame = $("runner");
const pending = new Map(); // run id -> { resolve, out }
let ready = null;
let readyInfo = null;

const STARTER = `import csv

def cpa_by_channel(rows):
    """Total spend ÷ total conversions per channel, rounded to 2 decimals."""
    totals = {}
    for row in rows:
        spend, conv = totals.get(row["channel"], (0.0, 0))
        totals[row["channel"]] = (spend + float(row["spend"]), conv + int(row["conversions"]))
    return {ch: round(s / c, 2) for ch, (s, c) in totals.items()}

with open("/data/campaigns.csv") as f:
    rows = list(csv.DictReader(f))
print(cpa_by_channel(rows))
`;
// Tests shipped with the exercise. They run after the learner's code, in
// the same namespace, and report through one marked line. Local tests are
// not tamper-proof: a learner can print a fake report. They are feedback,
// not certification.
const TESTS = `
import json as _json
_results = []
def _check(name, fn):
    try:
        fn(); _results.append([name, True, ""])
    except AssertionError as e:
        _results.append([name, False, str(e)])
    except Exception as e:
        _results.append([name, False, type(e).__name__ + ": " + str(e)])
def _t1():
    r = cpa_by_channel([{"channel": "A", "spend": "10", "conversions": "4"}])
    assert r == {"A": 2.5}, f"one row: expected {{'A': 2.5}}, got {r}"
def _t2():
    r = cpa_by_channel([{"channel": "A", "spend": "10", "conversions": "1"}, {"channel": "A", "spend": "20", "conversions": "5"}])
    assert r == {"A": 5.0}, f"totals, not an average of CPAs: expected 5.0, got {r.get('A')}"
def _t3():
    import random
    rnd = random.Random(__SEED__)
    rows = [{"channel": rnd.choice("XYZ"), "spend": str(rnd.randint(1, 999)), "conversions": str(rnd.randint(1, 40))} for _ in range(30)]
    exp = {}
    for r in rows:
        s, c = exp.get(r["channel"], (0, 0)); exp[r["channel"]] = (s + int(r["spend"]), c + int(r["conversions"]))
    exp = {k: round(s / c, 2) for k, (s, c) in exp.items()}
    assert cpa_by_channel(rows) == exp, "hidden data set: some channel is wrong"
for _n, _f in [("One campaign", _t1), ("Several campaigns of one channel", _t2), ("Hidden data set", _t3)]:
    _check(_n, _f)
print("__TESTS__NONCE__" + _json.dumps(_results))
`;

// ---------- Storage (own key; versioned; never touches Academy keys) ----------
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(STORE));
    if (s?.version === 1 && typeof s.projects === "object") return s;
  } catch {}
  return { version: 1, projects: {} };
}
function save(code) {
  const s = load();
  const p = (s.projects[PROJECT] ??= { files: {}, history: [] });
  if (p.files["main.py"] === code) return false;
  if (p.files["main.py"] !== undefined) p.history = [...p.history, { at: p.savedAt, code: p.files["main.py"] }].slice(-20);
  p.files["main.py"] = code;
  p.savedAt = new Date().toISOString();
  localStorage.setItem(STORE, JSON.stringify(s));
  return true;
}

// ---------- Runner messages ----------
addEventListener("message", (e) => {
  if (e.origin !== runnerOrigin || e.source !== frame.contentWindow) return; // anyone else is ignored
  const m = e.data;
  if (!m || m.v !== 1 || typeof m.type !== "string") return;
  if (m.type === "ready") {
    readyInfo = m;
    ready?.resolve(m);
    $("status").textContent = `Python ${m.pyodide} ready in ${(m.loadMs / 1000).toFixed(1)} s`;
    for (const b of ["run", "test"]) $(b).disabled = false;
    return;
  }
  if (m.type === "restarted") return ($("status").textContent = "Python restarted");
  const run = pending.get(m.id);
  if (m.type === "rejected") return console.warn("runner rejected", m.reason), run?.resolve({ type: "rejected", reason: m.reason, out: run.out });
  if (!run) return;
  if (m.type === "stdout" || m.type === "stderr") {
    run.out.push([m.type, m.text]);
    if (run.show) show(m.type, m.text);
  } else if (m.type === "figure") {
    run.figures.push(m.png);
    if (run.show) $("figures").insertAdjacentHTML("beforeend", `<img alt="Figure produced by the code" src="data:image/png;base64,${m.png.replace(/[^A-Za-z0-9+/=]/g, "")}">`);
  } else if (["done", "error", "stopped"].includes(m.type)) {
    pending.delete(m.id);
    $("stop").disabled = true;
    run.resolve({ ...m, out: run.out, figures: run.figures, ms: m.ms, wallMs: performance.now() - run.t0 });
  }
});

function show(kind, text) {
  const span = document.createElement("span");
  if (kind === "stderr") span.className = "err";
  span.textContent = text;
  $("console").append(span);
  $("console").scrollTop = 1e9;
}

let seq = 0;
function run(code, { timeoutMs = 10000, files = null, show: visible = true } = {}) {
  const id = "r" + ++seq + "-" + Math.random().toString(36).slice(2, 8);
  return new Promise(async (resolve) => {
    pending.set(id, { resolve, out: [], figures: [], show: visible, t0: performance.now() });
    $("stop").disabled = false;
    const fileList = files ?? [{ name: "campaigns.csv", bytes: SAMPLE.slice(0) }, ...imported];
    frame.contentWindow.postMessage({ v: 1, type: "run", id, code, timeoutMs, files: fileList }, runnerOrigin);
  });
}
const stop = () => frame.contentWindow.postMessage({ v: 1, type: "stop" }, runnerOrigin);

async function runTests(code) {
  const nonce = Math.random().toString(36).slice(2);
  const r = await run(code + "\n" + TESTS.replace("__SEED__", String(Date.now() % 100000)).replace("NONCE", nonce), { show: false });
  const marker = "__TESTS__" + nonce + "__";
  const line = r.out.map((x) => x[1]).join("").split("\n").find((l) => l.startsWith(marker));
  const results = line ? JSON.parse(line.slice(marker.length)) : null;
  $("tests").innerHTML = results
    ? results.map(([n, ok, msg]) => `<li class="${ok ? "pass" : "fail"}">${esc(n)}${ok ? "" : `<br><span class="muted tiny">${esc(msg)}</span>`}</li>`).join("")
    : `<li class="fail">The tests could not run: ${esc(r.type === "error" ? "your code raised an error (see the console)" : r.message ?? r.type)}</li>`;
  if (!results) for (const [k, t] of r.out) show(k, t);
  return { ...r, results };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// ---------- Interface ----------
const imported = [];
const code = $("code");
code.value = load().projects[PROJECT]?.files["main.py"] ?? STARTER;
let timer;
code.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => ($("saved").textContent = save(code.value) ? "Saved on this device" : ""), 400);
});
code.addEventListener("keydown", (e) => {
  if (e.key === "Tab" && !e.shiftKey) {
    e.preventDefault();
    code.setRangeText("    ", code.selectionStart, code.selectionEnd, "end");
  }
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") $("run").click();
});
$("run").onclick = async () => {
  save(code.value);
  $("console").textContent = "";
  $("figures").textContent = "";
  const r = await run(code.value);
  show(r.type === "done" ? "stdout" : "stderr", `\n[${r.type === "done" ? "Finished" : r.type === "stopped" ? r.message : "Stopped on an error"} · ${(r.wallMs / 1000).toFixed(2)} s]\n`);
};
// Benchmark for manual runs on a real device (desktop or phone): loads the
// scientific packages on demand and times a small pandas + matplotlib job.
$("bench").onclick = async () => {
  $("console").textContent = "";
  const steps = [
    ["Standard Python", "import statistics\nprint(statistics.mean(range(10**6)))"],
    ["NumPy (first load)", "import numpy as np\nprint(np.arange(10**6).mean())"],
    ["pandas (first load) + groupby on the CSV", "import pandas as pd\ndf = pd.read_csv('/data/campaigns.csv')\nprint(df.groupby('channel')[['spend','conversions']].sum())"],
    ["matplotlib (first load) + one chart", "import pandas as pd, matplotlib.pyplot as plt\ndf = pd.read_csv('/data/campaigns.csv')\ndf.groupby('channel')['spend'].sum().plot(kind='bar')\nplt.title('Spend by channel')\nplt.tight_layout()"],
  ];
  const report = { userAgent: navigator.userAgent, cores: navigator.hardwareConcurrency, ready: readyInfo, steps: [] };
  for (const [name, src] of steps) {
    const r = await run(src, { timeoutMs: 120000 });
    report.steps.push({ name, type: r.type, wallMs: Math.round(r.wallMs), packagesMs: Math.round(r.packagesMs ?? 0) });
    show("stdout", `[${name}: ${r.type}, ${(r.wallMs / 1000).toFixed(2)} s, of which packages ${((r.packagesMs ?? 0) / 1000).toFixed(2)} s]\n`);
  }
  show("stdout", "\nCopy this report:\n" + JSON.stringify(report) + "\n");
};
$("test").onclick = () => (save(code.value), runTests(code.value));
$("stop").onclick = stop;
$("export").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([code.value], { type: "text/x-python" }));
  a.download = "main.py";
  a.click();
};
$("upload").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const name = f.name.replace(/[^A-Za-z0-9_.-]/g, "_").slice(0, 64);
  if (f.size > 5_000_000) return alertLine(`${name} is larger than 5 MB.`);
  imported.push({ name, bytes: await f.arrayBuffer() });
  renderFiles();
};
const alertLine = (t) => show("stderr", t + "\n");
function renderFiles() {
  $("files").innerHTML = ["campaigns.csv", ...imported.map((f) => f.name)].map((n) => `<li><code>/data/${esc(n)}</code></li>`).join("");
}
renderFiles();

// ---------- Start the runner ----------
ready = {};
ready.promise = new Promise((r) => (ready.resolve = r));
frame.src = runnerOrigin + "/index.html";

// For the automated measurements (Playwright). Not an API.
window.harness = {
  ready: () => ready.promise,
  info: () => readyInfo,
  run,
  runTests,
  stop,
  reloadRunner() {
    readyInfo = null;
    ready.promise = new Promise((r) => (ready.resolve = r));
    frame.src = runnerOrigin + "/index.html?" + Date.now();
    return ready.promise;
  },
  postRaw: (msg) => frame.contentWindow.postMessage(msg, runnerOrigin),
  storeKey: STORE,
};
