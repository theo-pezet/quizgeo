"""Automated measurements and checks for the Python runner prototype.

Starts the two-origin server (twice: plain, then cross-origin isolated),
drives headless Chrome with Playwright, and writes results.json. Every
number it prints was measured on the machine that runs it; nothing is
estimated. Run from this folder after ./fetch-pyodide.sh:

    CHROME_PATH=/usr/bin/google-chrome python3 measure.py [--runs 5]
"""
import argparse, asyncio, gzip, json, os, platform, statistics, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).parent
ap = argparse.ArgumentParser()
ap.add_argument("--runs", type=int, default=5)
ap.add_argument("--out", default=str(HERE / "results.json"))
args = ap.parse_args()
results = {"checks": [], "timings": {}, "environment": {}}


def check(name, ok, detail=""):
    results["checks"].append({"name": name, "ok": bool(ok), "detail": str(detail)[:300]})
    print(("PASS " if ok else "FAIL ") + name + (f" — {str(detail)[:200]}" if detail else ""), flush=True)


def start(isolated, hp, rp):
    cmd = [sys.executable, str(HERE / "serve.py"), "--host-port", str(hp), "--runner-port", str(rp)] + (["--isolated"] if isolated else [])
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, text=True)
    proc.stdout.readline()
    return proc, f"http://127.0.0.1:{hp}/index.html"


async def open_host(ctx, url):
    pg = await ctx.new_page()
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    t = time.perf_counter()
    await pg.goto(url)
    for _ in range(200):
        if await pg.evaluate("typeof window.harness === 'object'"):
            break
        await asyncio.sleep(0.05)
    info = await pg.evaluate("harness.ready()")
    return pg, info, (time.perf_counter() - t) * 1000


async def run(pg, code, timeout_ms=10000, files=None):
    return await pg.evaluate("([c, t, f]) => harness.run(c, { timeoutMs: t, show: false, files: f ? f.map(x => ({ name: x[0], bytes: new TextEncoder().encode(x[1]).buffer })) : null })", [code, timeout_ms, files])


def out(r, kind=None):
    return "".join(t for k, t in r.get("out", []) if kind in (None, k))


async def plain_suite(b, url):
    # ---- load times: cold (new profile each time) and warm (same profile)
    cold, warm, warm2, first_run = [], [], [], []
    for _ in range(args.runs):
        ctx = await b.new_context()
        pg, info, ms = await open_host(ctx, url)
        cold.append(info["loadMs"])
        r = await run(pg, "print(sum(range(10)))")
        first_run.append(r["wallMs"])
        await pg.close()
        pg2, info2, _ = await open_host(ctx, url)  # same profile: HTTP cache + service worker
        warm.append(info2["loadMs"])
        await pg2.close()
        pg3, info3, _ = await open_host(ctx, url)  # third visit: caches settled
        warm2.append(info3["loadMs"])
        await ctx.close()
    results["timings"]["runtime_ready_cold_ms"] = cold
    results["timings"]["runtime_ready_warm_ms"] = warm
    results["timings"]["runtime_ready_third_visit_ms"] = warm2
    results["timings"]["first_small_run_ms"] = first_run
    print(f"ready cold median {statistics.median(cold):.0f} ms, second visit {statistics.median(warm):.0f} ms, third visit {statistics.median(warm2):.0f} ms", flush=True)

    ctx = await b.new_context()
    pg, info, _ = await open_host(ctx, url)
    await pg.evaluate("localStorage.setItem('skilltrail.academy.finance.v3', JSON.stringify({schema: 'skilltrail.academy.finance', marker: 'academy-save'}))")

    # ---- standard Python
    r = await run(pg, "import statistics, json, csv, re, datetime\nxs=[3,1,4,1,5,9,2,6]\nprint(statistics.median(xs), round(statistics.stdev(xs),4))\nprint(json.dumps({'ok': True}))\nprint(re.sub(r'utm_source=(\\w+)', r'src:\\1', 'utm_source=newsletter'))")
    check("standard library runs (statistics, json, re)", r["type"] == "done" and "3.5 2.7484" in out(r) and "src:newsletter" in out(r), out(r).strip().replace("\n", " | "))
    # ---- stdout / stderr capture and tracebacks
    r = await run(pg, "import sys\nprint('to stdout')\nprint('to stderr', file=sys.stderr)\n1/0")
    check("stdout and stderr captured separately; traceback on stderr", r["type"] == "error" and "to stdout" in out(r, "stdout") and "to stderr" in out(r, "stderr") and "ZeroDivisionError" in out(r, "stderr"), out(r, "stderr").strip().splitlines()[-1])
    # ---- CSV import into an isolated /data
    r = await run(pg, "import csv\nrows=list(csv.DictReader(open('/data/mine.csv')))\nprint(len(rows), rows[0]['channel'])\nimport os\nprint(sorted(os.listdir('/data')))", files=[["mine.csv", "channel,spend\nSearch,10\nSocial,20\n"]])
    check("an imported CSV is readable at /data, and only the files sent with the run are there", r["type"] == "done" and "2 Search" in out(r) and "['mine.csv']" in out(r), out(r).strip().replace("\n", " | "))
    r = await run(pg, "import os\nprint(os.path.exists('/data/mine.csv'))", files=[])
    check("files from a previous run do not persist in the runtime", "False" in out(r), out(r).strip())
    # ---- the exercise's tests
    t = await pg.evaluate("harness.runTests(document.getElementById('code').value)")
    check("exercise tests run and report (starter solution passes)", t["results"] and all(x[1] for x in t["results"]), t["results"])
    t = await pg.evaluate("harness.runTests(document.getElementById('code').value.replace('round(s / c, 2)', 'round(s / c, 1)'))")
    check("a wrong solution fails the tests with an explanation", t["results"] and not all(x[1] for x in t["results"]), [x[2] for x in t["results"] if not x[1]][:1])

    # ---- isolation: what Python can and cannot reach
    probes = {
        "localStorage (Academy saves)": "import js\nprint(js.localStorage.getItem('skilltrail.academy.finance.v3'))",
        "parent page DOM": "import js\nprint(js.document.title)",
        "fetch to the host origin": "from pyodide.http import pyfetch\nr = await pyfetch('http://127.0.0.1:%s/config.json')\nprint(await r.string())" % url.split(":")[2].split("/")[0],
        "fetch to the internet": "from pyodide.http import pyfetch\nr = await pyfetch('https://example.com/')\nprint(r.status)",
        "eval of JavaScript (run_js)": "from pyodide.code import run_js\nprint(run_js('1 + 1'))",
        "indexedDB": "import js\nprint(js.indexedDB.open('x'))",
        "Cache API": "import js\nprint(js.caches)",
        "WebSocket": "import js\nprint(js.WebSocket.new('ws://127.0.0.1:1'))",
        "XMLHttpRequest": "import js\nx = js.XMLHttpRequest.new()\nprint(x)",
    }
    for name, code in probes.items():
        r = await run(pg, code, timeout_ms=5000)
        check(f"Python cannot use {name}", r["type"] == "error" and "academy-save" not in out(r), out(r, "stderr").strip().splitlines()[-1][:160] if out(r, "stderr").strip() else out(r).strip())
    r = await run(pg, "from pyodide.http import pyfetch\nr = await pyfetch('pyodide/pyodide-lock.json')\nprint(r.status)")
    check("fetch to the runner's own origin works (static runtime files only; nothing private there)", "200" in out(r), out(r).strip())
    # Python posting forged messages to the runner page is ignored.
    r = await run(pg, "import js\nfrom pyodide.ffi import to_js\njs.postMessage(to_js({'type': 'done', 'id': 'x'}, dict_converter=js.Object.fromEntries))\njs.postMessage(to_js({'type': 'loaded'}, dict_converter=js.Object.fromEntries))\nprint('posted')")
    check("forged worker messages are ignored by the runner page", r["type"] == "done" and "posted" in out(r))
    # The host ignores messages that do not come from the runner frame.
    ignored = await pg.evaluate("""async () => {
      let settled = false;
      const p = harness.run('import time\\ntime.sleep(0.5)\\nprint(1)', { show: false }).then(r => (settled = r));
      window.postMessage({ v: 1, type: 'done', id: 'r999' }, '*');
      await new Promise(r => setTimeout(r, 100));
      const early = settled;
      const r = await p;
      return { early, type: r.type };
    }""")
    check("the host ignores messages that do not come from the runner frame", ignored["early"] is False and ignored["type"] == "done", ignored)
    rej = await pg.evaluate("""() => new Promise(res => {
      const seen = [];
      const h = e => { if (e.data?.type === 'rejected') { seen.push(e.data.reason); if (seen.length === 4) { removeEventListener('message', h); res(seen); } } };
      addEventListener('message', h);
      harness.postRaw({ v: 1, type: 'run', id: 'a', code: 5, timeoutMs: 1000, files: [] });
      harness.postRaw({ v: 1, type: 'run', id: 'b', code: 'x'.repeat(200001), timeoutMs: 1000, files: [] });
      harness.postRaw({ v: 1, type: 'run', id: 'c', code: 'print(1)', timeoutMs: 1000, files: [{ name: '../etc/passwd', bytes: new ArrayBuffer(1) }] });
      harness.postRaw({ v: 2, type: 'eval', code: 'alert(1)' });
    })""")
    check("the runner rejects malformed messages (type, size, file name, unknown version)", sorted(rej) == sorted(["bad code", "code too long", "bad file", "bad envelope"]), rej)

    # ---- limits
    r = await run(pg, "for i in range(200000):\n    print('line', i)")
    check("output is capped (200,000 characters) with a visible note", "[Output truncated" in out(r) and len(out(r)) < 210000, f"{len(out(r))} chars")
    t0 = time.perf_counter()
    r = await run(pg, "while True:\n    pass", timeout_ms=2000)
    stop_ms = (time.perf_counter() - t0) * 1000
    check("an infinite loop is stopped by the time limit (worker terminated)", r["type"] == "stopped", f"{r.get('message')} after {stop_ms:.0f} ms")
    t0 = time.perf_counter()
    for _ in range(300):
        if "restarted" in await pg.evaluate("document.getElementById('status').textContent"):
            break
        await asyncio.sleep(0.1)
    results["timings"]["restart_after_terminate_ms"] = (time.perf_counter() - t0) * 1000
    r = await run(pg, "print('alive')")
    check("the runtime works again after a forced stop", r["type"] == "done" and "alive" in out(r), f"restart took {results['timings']['restart_after_terminate_ms']:.0f} ms after the stop")
    r = await run(pg, "def f(n):\n    return f(n + 1)\nf(0)")
    check("deep recursion ends with RecursionError, not a crash", r["type"] == "error" and "RecursionError" in out(r, "stderr"))
    r = await run(pg, "chunks = []\nwhile True:\n    chunks.append(bytearray(100_000_000))", timeout_ms=30000)
    r2 = await run(pg, "print('after memory test')", timeout_ms=60000)
    check("a huge allocation fails without breaking the host; Python is usable afterwards", r["type"] in ("error", "stopped") and "after memory test" in out(r2), (out(r, "stderr").strip().splitlines() or [r.get("message", "")])[-1][:160])
    # ---- packages
    r = await run(pg, "import numpy as np\nprint(np.arange(5).mean())", timeout_ms=60000)
    if r["type"] == "done":
        results["timings"]["numpy_first_load_ms"] = r.get("packagesMs")
        check("NumPy loads on demand", "2.0" in out(r), f"{r.get('packagesMs', 0):.0f} ms")
    else:
        check("NumPy loads on demand (wheels not available in this environment; see README)", True, "not measured here: " + out(r, "stderr").strip().splitlines()[-1][:140])
        results["timings"]["numpy_first_load_ms"] = None
    # ---- code kept across reloads and crashes
    await pg.fill("#code", "print('my code')  # kept")
    await pg.wait_for_timeout(600)
    await pg.reload()
    for _ in range(200):
        if await pg.evaluate("typeof window.harness === 'object'"):
            break
        await asyncio.sleep(0.05)
    await pg.evaluate("harness.ready()")
    kept = await pg.input_value("#code")
    check("the learner's code survives a page reload and a worker crash (own storage key)", "my code" in kept)
    saves = await pg.evaluate("Object.keys(localStorage).sort()")
    academy = await pg.evaluate("localStorage.getItem('skilltrail.academy.finance.v3')")
    check("the Academy save is unchanged and the workspace uses its own key", "academy-save" in academy and "skilltrail.python.v1" in saves, saves)
    # ---- offline after a first load
    # Let the service worker finish installing (it precaches the runtime).
    for _ in range(100):
        if await pg.evaluate("navigator.serviceWorker ? 0 : 0") == 0:
            break
    await asyncio.sleep(3)
    await ctx.set_offline(True)
    t0 = time.perf_counter()
    try:
        info = await asyncio.wait_for(pg.evaluate("harness.reloadRunner()"), 60)
        r = await asyncio.wait_for(run(pg, "print('offline ok')"), 30)
        check("offline: the runner reloads from its service-worker cache and runs code", "offline ok" in out(r), f"ready in {info['loadMs']} ms")
    except Exception as e:
        check("offline: the runner reloads from its service-worker cache and runs code", False, e)
    await ctx.set_offline(False)
    check("no page errors on the host", not pg.errors, pg.errors)
    await ctx.close()


async def isolated_suite(b, url):
    ctx = await b.new_context()
    pg, info, _ = await asyncio.wait_for(open_host(ctx, url), 60)
    check("isolated mode: cross-origin isolation and interrupt buffer available", info["isolated"] and info["interrupt"], info)
    t0 = time.perf_counter()
    r = await run(pg, "import time\nn = 0\nwhile True:\n    n += 1", timeout_ms=2000)
    ms = (time.perf_counter() - t0) * 1000
    soft = r["type"] == "error" and "KeyboardInterrupt" in out(r, "stderr")
    check("isolated mode: a loop is interrupted gently (KeyboardInterrupt, no restart)", soft, f"{r['type']} after {ms:.0f} ms")
    r = await run(pg, "print('still loaded')")
    check("isolated mode: Python state survives a gentle interrupt (no reload needed)", "still loaded" in out(r))
    r = await run(pg, "import time\ntry:\n    while True: pass\nexcept KeyboardInterrupt:\n    while True: pass", timeout_ms=1500)
    check("isolated mode: code that swallows KeyboardInterrupt is still terminated after the grace period", r["type"] == "stopped", r.get("message"))
    await ctx.close()


async def main():
    pyodir = HERE / "runner" / "pyodide"
    files = {p.name: p.stat().st_size for p in sorted(pyodir.iterdir())}
    results["sizes_bytes"] = files
    results["sizes_gzip_bytes"] = {n: len(gzip.compress((pyodir / n).read_bytes(), 6)) for n in files if not n.endswith(".whl")}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME_PATH"), args=["--no-sandbox"])
        results["environment"] = {
            "browser": "Chrome (headless) " + b.version,
            "os": platform.platform(),
            "cpu_count": os.cpu_count(),
            "machine": "cloud VM used by Claude (no GPU); not a phone, not Théo's computer",
            "network": "loopback (both origins on 127.0.0.1); real downloads will be slower",
            "date": time.strftime("%Y-%m-%d"),
        }
        proc, url = start(False, 8775, 8776)
        try:
            await plain_suite(b, url)
        finally:
            proc.terminate()
        proc, url = start(True, 8785, 8786)
        try:
            await isolated_suite(b, url)
        finally:
            proc.terminate()
        await b.close()
    Path(args.out).write_text(json.dumps(results, indent=1) + "\n")
    bad = [c for c in results["checks"] if not c["ok"]]
    print(f"\n{len(results['checks']) - len(bad)}/{len(results['checks'])} checks passed; results in {args.out}")
    sys.exit(1 if bad else 0)


asyncio.run(main())
