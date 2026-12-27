"""Scientific stack check and benchmark (CI workflow "Python scientific stack").

Runs the real Academy + runner (two origins, serve-python.py) in headless
Chromium (or --browser firefox, webkit), with the wheels fetched by tools/fetch-pyodide-packages.py, and
measures in the browser:
  - Python ready (core only);
  - first import of NumPy, pandas, matplotlib, SciPy (download from the local
    server + load), then the same import again in the same interpreter;
  - a test run (fresh interpreter: packages reloaded from the browser cache);
  - a chart (PNG figure returned), the dataset read with pandas, and the
    channel KPIs compared with the standard-library reference.
Also checks that no wheel is requested before code imports it.

Numbers describe the CI machine (GitHub-hosted runner, loopback network),
NOT Théo's computer or phone.

    python3 academy/tests/scientific/bench.py --out /tmp/bench.json
"""
import argparse, importlib.util, json, os, pathlib, platform, sys, time
from playwright.sync_api import sync_playwright

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ACADEMY = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("serve_python", ACADEMY / "tools" / "serve-python.py")
sp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sp)
EXPECTED = json.loads((ACADEMY / "python" / "datasets" / "campaigns-2026-q3.expected.json").read_text(encoding="utf-8"))
CSV = (ACADEMY / "python" / "datasets" / "campaigns-2026-q3.csv").read_text(encoding="utf-8")

ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--browser", default="chromium", choices=("chromium", "firefox", "webkit"))
args = ap.parse_args()
academy, runner, servers = sp.start(0, 0)
res = {"machine": {"os": platform.platform(), "cpus": os.cpu_count(), "where": os.environ.get("RUNNER_NAME", "local") + " (" + os.environ.get("RUNNER_OS", platform.system()) + ")", "note": "CI machine, loopback network: not Théo's computer or phone"}, "packages_offered": sp.packages_present(), "runs": [], "checks": []}

def check(name, ok, detail=""):
    res["checks"].append({"name": name, "ok": bool(ok), "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + name, ("— " + str(detail)[:200]) if detail else "", flush=True)

RUN = """async ([code, tests, files]) => {
  const m = await import('/python/client.mjs');
  window.__c ??= m.createClient();
  const t0 = performance.now();
  const info = await window.__c.start();
  const startMs = performance.now() - t0;
  const r = await window.__c.run(code, { timeoutMs: 60000, tests: tests ? { code: tests, seed: 1 } : null, files: (files || []).map(([n, t]) => ({ name: n, bytes: new TextEncoder().encode(t).buffer })) });
  return { startMs, info, type: r.type, wallMs: r.wallMs, packages: r.packages, out: r.out.map(x => x[1]).join(''), figures: r.figures.length, tests: r.tests };
}"""

with sync_playwright() as pw:
    b = getattr(pw, args.browser).launch(args=["--no-sandbox"] if args.browser == "chromium" else [])
    res["machine"]["browser"] = args.browser.capitalize() + " " + b.version + " (headless, Playwright)"
    page = b.new_page()
    wheels = []
    page.on("request", lambda r: wheels.append((time.time(), r.url)) if r.url.endswith(".whl") else None)
    page.goto(academy + "/")
    page.wait_for_selector("#nav button")
    def run(label, code, tests=None, files=None):
        r = page.evaluate(RUN, [code, tests, files])
        res["runs"].append({"label": label, "type": r["type"], "wall_ms": round(r["wallMs"]), "packages_ms": (r["packages"] or {}).get("ms"), "start_ms": round(r["startMs"])})
        print(f"{label}: {r['type']} {r['wallMs']:.0f} ms (packages {(r['packages'] or {}).get('ms')})", flush=True)
        if r["type"] != "done":
            print("  output: " + r["out"][-600:].replace("\n", "\n  "), flush=True)
        return r
    r = run("core: Python ready + print", "print(sum(range(10)))")
    res["ready_ms"] = r["info"].get("loadMs") if isinstance(r["info"], dict) else None
    check("no wheel requested before any import", not wheels, [u for _, u in wheels][:3])
    r = run("numpy: first import", "import numpy as np\nprint(np.arange(5).mean())")
    check("NumPy works", r["type"] == "done" and "2.0" in r["out"], r["out"][-200:])
    r = run("Module 7: stable NumPy sigmoid", """import numpy as np
with np.errstate(over="raise", invalid="raise", divide="raise"):
    z = np.array([-1000.0, 0.0, 1000.0])
    e = np.exp(-np.abs(z))
    p = np.where(z >= 0, 1.0 / (1.0 + e), e / (1.0 + e))
print(p[0], p[1], p[2], np.all(np.isfinite(p)))
""")
    check("Module 7: stable sigmoid on extreme logits", r["type"] == "done" and "0.0 0.5 1.0 True" in r["out"], r["out"][-200:])
    run("numpy: again, same interpreter", "import numpy as np\nprint(np.ones(3).sum())")
    r = run("pandas: first import + dataset", "import pandas as pd\ndf = pd.read_csv('/data/campaigns.csv')\nprint(df.shape)", files=[["campaigns.csv", CSV]])
    check("pandas reads the dataset (93 rows, 8 columns)", r["type"] == "done" and "(93, 8)" in r["out"], r["out"][-200:])
    kpis = """
import pandas as pd, json
df = pd.read_csv('/data/campaigns.csv', dtype=str, keep_default_na=False)
df = df[df['campaign'].str.strip().str.upper() != 'TOTAL'].drop_duplicates()
def amount(t):
    t = (t or '').replace('\\u00a0', '').replace(' ', '').removeprefix('€')
    if t.count(',') == 1 and '.' not in t: t = t.replace(',', '.')
    return float(t)
def num(f):
    def g(x):
        try: return f(x)
        except (ValueError, TypeError): return None
    return g
df['channel'] = df['channel'].str.strip().str.capitalize()
df['spend_n'] = df['spend'].map(num(amount)); df['revenue_n'] = df['revenue'].map(num(amount))
df['conv_n'] = df['conversions'].map(num(int)); df['clicks_n'] = df['clicks'].astype(int); df['impr_n'] = df['impressions'].astype(int)
ok = df['spend_n'].notna() & df['revenue_n'].notna() & df['conv_n'].notna() & (df['spend_n'] >= 0) & (df['conv_n'] <= df['clicks_n'])
g = df[ok].groupby('channel').agg(spend=('spend_n', 'sum'), revenue=('revenue_n', 'sum'), conversions=('conv_n', 'sum'), clicks=('clicks_n', 'sum'), impressions=('impr_n', 'sum'))
out = {ch: {'spend': round(r.spend, 2), 'cpa': round(r.spend / r.conversions, 2), 'roas': round(r.revenue / r.spend, 2), 'ctr': round(r.clicks / r.impressions * 100, 2)} for ch, r in g.iterrows()}
print(json.dumps(out))
"""
    r = run("pandas: KPIs by channel", kpis, files=[["campaigns.csv", CSV]])
    try:
        got = json.loads(r["out"].strip().splitlines()[-1])
        same = all(got[ch][k] == EXPECTED["channels"][ch][k] for ch in EXPECTED["channels"] for k in ("spend", "cpa", "roas", "ctr"))
    except Exception as e:
        got, same = str(e), False
    check("pandas KPIs equal the standard-library reference", same, got if not same else "")
    r = run("matplotlib: first import + chart", "import matplotlib.pyplot as plt\nplt.bar(['A', 'B'], [3, 5])\nplt.title('Test')")
    check("matplotlib returns a PNG figure", r["type"] == "done" and r["figures"] == 1, r["out"][-200:])
    r = run("scipy: first import + t-test", "from scipy import stats\nprint(round(stats.ttest_ind([1, 2, 3, 4], [3, 4, 5, 6]).pvalue, 4))")
    check("SciPy works", r["type"] == "done" and "0.0" in r["out"], r["out"][-200:])
    r = run("test run (fresh interpreter): pandas again", "import pandas as pd\nprint(pd.Series([1, 2]).sum())", tests="def test_x():\n    \"\"\"ok\"\"\"\n    assert True\n")
    check("a fresh interpreter reloads pandas from the browser cache", r["type"] == "done", r.get("packages"))
    # Project 2 as a multi-file project (template completed with the model
    # code): the learner's own tests and the entry point, with pandas.
    import subprocess
    tpl = json.loads(subprocess.run(["node", "--input-type=module", "-e", """
const m = await import(process.argv[1]);
const t = m.CAMPAIGN_REPORT_TEMPLATE, s = m.PANDAS_SCRATCH;
const files = { ...t.files, "report/kpis.py": s.KPIS, "report/charts.py": "import os\\nimport matplotlib.pyplot as plt\\n\\ndef cpa_chart(kpis, path='outputs/cpa_by_channel.png'):\\n    cpa = kpis['cpa'].sort_values()\\n    fig, ax = plt.subplots()\\n    ax.bar(cpa.index, cpa.values)\\n    ax.set_ylim(bottom=0)\\n    os.makedirs(os.path.dirname(path), exist_ok=True)\\n    fig.savefig(path)\\n    return fig\\n" };
console.log(JSON.stringify({ entry: t.entry, files: Object.entries(files).map(([path, text]) => ({ path, text })) }));
""", (ACADEMY / "python" / "content" / "module3-pandas.mjs").as_uri()], capture_output=True, text=True, check=True).stdout)
    PROJECT = """async ([project]) => {
  const entry = project.files.find(f => f.path === project.entry).text;
  const r = await window.__c.run(entry, { timeoutMs: 60000, project });
  return { type: r.type, out: r.out.map(x => x[1]).join(''), tests: r.tests, figures: r.figures.length, wallMs: r.wallMs };
}"""
    r = page.evaluate(PROJECT, [{**tpl, "runTests": True}])
    res["runs"].append({"label": "Project 2: own tests (fresh interpreter)", "type": r["type"], "wall_ms": round(r["wallMs"]), "packages_ms": None, "start_ms": 0})
    check("Project 2: its own tests pass in the workspace", r["type"] == "done" and r["tests"] and all(t["ok"] for t in r["tests"]), [(t["name"], t["ok"], t["message"][:80]) for t in (r["tests"] or [])] or r["out"][-300:])
    r = page.evaluate(PROJECT, [tpl])
    res["runs"].append({"label": "Project 2: python main.py", "type": r["type"], "wall_ms": round(r["wallMs"]), "packages_ms": None, "start_ms": 0})
    check("Project 2: main.py prints the reference KPIs", r["type"] == "done" and "81.19" in r["out"] and "17.17" in r["out"], r["out"][-300:])
    def template_project(module, name):
        return json.loads(subprocess.run(["node", "--input-type=module", "-e", """
import { readFileSync } from "node:fs";
const t = (await import(process.argv[1]))[process.argv[2]];
const data = Object.fromEntries(Object.entries(t.dataFiles).map(([p, d]) => [p, readFileSync(new URL("../" + d, process.argv[1]), "utf8")]));
const files = { ...t.files, ...data, ...t.modelFiles };
console.log(JSON.stringify({ entry: t.entry, files: Object.entries(files).map(([path, text]) => ({ path, text })) }));
""", (ACADEMY / "python" / "content" / module).as_uri(), name], capture_output=True, text=True, check=True).stdout)

    for label, module, name, expect in [
        ("Project 3", "project3.mjs", "AB_REANALYSIS_TEMPLATE", ["McNemar exact p = 0.00936", "Sample ratio mismatch: no reading", "rows_used': 5970"]),
        ("Project 4", "project4.mjs", "WEEKLY_REPORT_TEMPLATE", ["| Sessions | 23,970 | 23,101 | +3.8% |", "| Orders | 488 | 479 | +1.9% |"]),
        ("Project 5", "project5.mjs", "SEO_CRAWL_AUDIT_TEMPLATE", ["Audited 9 crawl rows: 18 issues"]),
        ("Project 6", "project6.mjs", "API_DATA_PIPELINE_TEMPLATE", ["Accepted 5 orders, rejected 7 records; 5 rows in pipeline.db"]),
        ("Project 7", "project7.mjs", "CHURN_MODEL_TEMPLATE", ["Rows 1000 | churn 27.7%", "test F1 0.627"]),
    ]:
        tpl = template_project(module, name)
        r = page.evaluate(PROJECT, [{**tpl, "runTests": True}])
        res["runs"].append({"label": f"{label}: own tests (fresh interpreter)", "type": r["type"], "wall_ms": round(r["wallMs"]), "packages_ms": None, "start_ms": 0})
        check(f"{label}: its own tests pass in the workspace", r["type"] == "done" and r["tests"] and all(t["ok"] for t in r["tests"]), [(t["name"], t["ok"], t["message"][:80]) for t in (r["tests"] or [])] or r["out"][-300:])
        r = page.evaluate(PROJECT, [tpl])
        res["runs"].append({"label": f"{label}: python main.py", "type": r["type"], "wall_ms": round(r["wallMs"]), "packages_ms": None, "start_ms": 0})
        check(f"{label}: main.py reproduces the reference figures", r["type"] == "done" and all(e in r["out"] for e in expect), r["out"][-400:])
    b.close()
for s in servers:
    s.shutdown()
pathlib.Path(args.out).write_text(json.dumps(res, indent=1), encoding="utf-8")
summary = ["### Python scientific stack (CI machine — not Théo's computer)", "", f"Machine: {res['machine']}", "", "| Step | Result | Wall time | Of which packages |", "|---|---|---|---|"]
summary += [f"| {r['label']} | {r['type']} | {r['wall_ms']} ms | {r['packages_ms'] if r['packages_ms'] is not None else '—'} ms |" for r in res["runs"]]
summary += ["", *[f"- {'OK' if c['ok'] else 'FAIL'} {c['name']}" + (f" — {c['detail']}" if c["detail"] else "") for c in res["checks"]]]
if os.environ.get("GITHUB_STEP_SUMMARY"):
    with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
        f.write("\n".join(summary) + "\n")
print("\n".join(summary))
sys.exit(0 if all(c["ok"] for c in res["checks"]) else 1)
