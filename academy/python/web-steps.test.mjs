// First steps with web data, and a first model by hand: other right ways of writing pass. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { WEB_STEPS } from "./content/web-steps.mjs";
import { SEO_STEPS } from "./content/seo-steps.mjs";
import { MODEL_STEPS } from "./content/model-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);

const OTHERS = {
  "json-answer": [`import json\ndef totals(text):\n    return [dict(id=o["id"], total=sum([l["price"] * l["quantity"] for l in o.get("lines", [])])) for o in json.loads(text)["orders"]]`],
  "missing-field": [
    `import json\ndef contacts(text):\n    out = []\n    for o in json.loads(text)["orders"]:\n        try:\n            email = o["customer"]["email"]\n        except (KeyError, TypeError):\n            email = None\n        out.append((o["id"], email))\n    return out`,
  ],
  "build-address": [
    `from urllib.parse import quote\ndef search_url(base, filters):\n    parts = [f"{n}={quote(str(v))}" for n, v in filters.items() if v is not None]\n    return base + ("?" + "&".join(parts) if parts else "")`,
  ],
  status: [`import json\ndef read_answer(status, text):\n    match status:\n        case 200:\n            return json.loads(text)\n        case 404:\n            return None\n    raise RuntimeError("HTTP " + str(status))`],
  "all-pages": [
    `def all_items(fetch):\n    answer = fetch(1)\n    items = list(answer["items"])\n    while answer["next"]:\n        answer = fetch(answer["next"])\n        items += answer["items"]\n    return items`,
    `def all_items(fetch, page=1):\n    answer = fetch(page)\n    return answer["items"] + (all_items(fetch, answer["next"]) if answer["next"] else [])`,
  ],
  "page-titles": [
    `from html.parser import HTMLParser\nclass T(HTMLParser):\n    text = None\n    def handle_starttag(self, tag, attrs):\n        if tag == "h2": self.text = []\n    def handle_data(self, d):\n        if self.text is not None: self.text.append(d)\n    def handle_endtag(self, tag):\n        if tag == "h2":\n            self.out.append(" ".join("".join(self.text).split())); self.text = None\ndef product_names(page):\n    t = T(); t.out = []; t.feed(page); return t.out`,
  ],
  catalogue: [
    `import json\ndef catalogue(fetch):\n    page, seen = 1, {}\n    while page:\n        status, text = fetch(page)\n        if status != 200:\n            raise RuntimeError("HTTP %s on page %s" % (status, page))\n        data = json.loads(text)\n        for x in data["items"]:\n            seen.setdefault(x["id"], (x["name"], x.get("price")))\n        page = data["next"]\n    return {"products": sorted((p for p in seen.values() if p[1] is not None), key=lambda p: (p[1], p[0])), "to_check": [i for i, p in seen.items() if p[1] is None]}`,
  ],
  "model-guess": [`import statistics\ndef average_guess(past):\n    return statistics.mean(past)\ndef mean_error(actual, guess):\n    total = 0\n    for v in actual:\n        total += v - guess if v > guess else guess - v\n    return total / len(actual)`],
  "model-rule": [`def predict(days, limit):\n    return [int(d >= limit) for d in days]\ndef accuracy(actual, predicted):\n    wrong = sum(abs(a - p) for a, p in zip(actual, predicted))\n    return 1 - wrong / len(actual)`],
  "model-boxes": [`from collections import Counter\ndef boxes(actual, predicted):\n    c = Counter(zip(actual, predicted))\n    return {"quiet": c[0, 0], "false_alarm": c[0, 1], "missed": c[1, 0], "found": c[1, 1]}\ndef share_found(actual, predicted):\n    return boxes(actual, predicted)["found"] / sum(actual) if sum(actual) else None`],
  "model-learn": [`def mistakes(days, left, limit):\n    return sum(int(d >= limit) != a for d, a in zip(days, left))\ndef best_limit(days, left):\n    return min(days, key=lambda x: (mistakes(days, left, x), x))`],
  "model-unseen": [`def accuracy(days, left, limit):\n    return sum((d >= limit) == bool(a) for d, a in zip(days, left)) / len(days)\ndef learn_and_judge(days, left, n):\n    limit = min(days[:n], key=lambda x: (-accuracy(days[:n], left[:n], x), x))\n    parts = {"seen": slice(0, n), "new": slice(n, None)}\n    return {"limit": limit, **{k: accuracy(days[p], left[p], limit) for k, p in parts.items()}}`],
  "model-same-people": [`def split(rows):\n    order = []\n    for r in rows:\n        if r["customer"] not in order: order.append(r["customer"])\n    n = 3 * len(order) // 4\n    train, test = [], []\n    for r in rows:\n        (train if order.index(r["customer"]) < n else test).append(r)\n    return train, test`],
  "model-probability": [`from math import e\ndef probability(values, weights, bias):\n    s = bias\n    for i in range(len(values)): s += values[i] * weights[i]\n    return e ** s / (1 + e ** s)`],
  "model-tree": [`def mistakes(rows):\n    a = [r["left"] for r in rows]\n    return min(a.count(0), a.count(1))\ndef best_question(rows, clues):\n    def cost(q):\n        return sum(mistakes([r for r in rows if (r[q[0]] >= q[1]) is side]) for side in (True, False))\n    questions = [(c, v) for c in clues for v in sorted(set(r[c] for r in rows))]\n    best = min(questions, key=cost, default=None)\n    return best if best and cost(best) < mistakes(rows) else None`],
  "model-folds": [`def folds(rows, k):\n    groups = [[] for _ in range(k)]\n    for i, row in enumerate(rows):\n        groups[i % k].append(row)\n    return groups\ndef exams(rows, k, learn, score):\n    out = []\n    for n in range(k):\n        model = learn([row for i, row in enumerate(rows) if i % k != n])\n        out.append(score(model, folds(rows, k)[n]))\n    return out`],
  "model-rank": [`def share_found(customers, calls):\n    order = sorted(range(len(customers)), key=lambda i: (-customers[i][0], i))\n    total = found = 0\n    for place, i in enumerate(order):\n        if customers[i][1] == 1:\n            total += 1\n            if place < calls: found += 1\n    return found / total if total else None\ndef well_ordered(customers):\n    marks = [1 if a[0] > b[0] else 0.5 if a[0] == b[0] else 0 for a in customers for b in customers if a[1] == 1 and b[1] == 0]\n    return sum(marks) / len(marks) if marks else None`],
  "model-together": [`from collections import Counter\ndef goes_with(orders, product, least=2):\n    n = len(orders)\n    everywhere = Counter(x for o in orders for x in set(o))\n    together = Counter(x for o in orders if product in o for x in set(o))\n    mine = everywhere[product]\n    out = []\n    for x, both in together.items():\n        lift = both * n / (mine * everywhere[x])\n        if x != product and both >= least and lift > 1:\n            out.append((x, lift))\n    out.sort(key=lambda p: (-p[1], p[0]))\n    return out`],
  "model-groups": [`from math import dist\ndef nearest(points, centres):\n    return [min(range(len(centres)), key=lambda i: dist(p, centres[i])) for p in points]\ndef move(points, chosen, centres):\n    out = list(centres)\n    for i in set(chosen):\n        xs, ys = zip(*[p for p, c in zip(points, chosen) if c == i])\n        out[i] = (sum(xs) / len(xs), sum(ys) / len(ys))\n    return out`],
  "model-one-step": [`import math\ndef one_step(xs, ys, w, b, rate):\n    dw = db = 0\n    for x, y in zip(xs, ys):\n        error = 1 / (1 + math.exp(-w * x - b)) - y\n        dw += error * x / len(xs)\n        db += error / len(xs)\n    w -= rate * dw\n    b -= rate * db\n    return [w, b]`],
};

test("other right ways of writing pass", { timeout: 120_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  py.runPython("import os\nos.makedirs('/data', exist_ok=True)");
  for (const x of [...WEB_STEPS.exercises, ...MODEL_STEPS.exercises]) {
    if (x.kind === "questions" || SEO_STEPS.some((s) => s.id === x.id)) continue; // seo-steps.test.mjs has their other answers
    for (const [name, text] of Object.entries(x.files ?? {})) py.FS.writeFile("/data/" + name, text);
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of others) for (const seed of [1, 7, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("the steps come just before the module that needs them", () => {
  const at = MODULES.indexOf(WEB_STEPS);
  assert.equal(MODULES[at - 1].id, "sql-questions");
  // The side of the server uses the same statuses, and stands between the two.
  assert.equal(MODULES[at + 1].id, "server-first-steps");
  assert.equal(MODULES[at + 2].title, "Web & Data Engineering");
  assert.equal(MODULES[MODULES.indexOf(MODEL_STEPS) + 1].title, "Towards AI Engineering");
});
