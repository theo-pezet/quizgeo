// A language model in a program: other right ways of writing pass, and nothing
// calls a real service. Solutions, starters and wrong answers are tested with
// every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { LLM_STEPS } from "./content/llm-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);

const OTHERS = {
  "llm-cost": [`def cost(i, o, pi, po):\n    return i / 1e6 * pi + o / 1e6 * po\ndef conversation(turns):\n    read = sum(sum(map(sum, turns[:n])) + turns[n][0] for n in range(len(turns)))\n    return [read, sum(a for _, a in turns)]`],
  "llm-next-word": [
    `from collections import Counter, defaultdict\ndef next_words(text):\n    w = text.lower().split()\n    out = defaultdict(Counter)\n    for i in range(len(w) - 1):\n        out[w[i]][w[i + 1]] += 1\n    return out\ndef go_on(counts, word, n):\n    line = word\n    while n and counts.get(word):\n        word = sorted(counts[word].items(), key=lambda p: (-p[1], p[0]))[0][0]\n        line += " " + word\n        n -= 1\n    return line`,
  ],
  "llm-memory": [`def fit(messages, limit):\n    start = 1\n    while sum(m["tokens"] for m in messages[start:]) + messages[0]["tokens"] > limit:\n        start += 1\n    return messages[:1] + messages[start:]`],
  "llm-examples": [`one_line = lambda t: " ".join(t.split())\ndef choose(messages, labels, exam, n):\n    same = lambda t: one_line(t).casefold()\n    left = {label: [] for label in labels}\n    for text, label in messages:\n        if label in left and len(left[label]) < n and not any(same(text) == same(e) for e in exam):\n            left[label].append([text, label])\n    return [pair for label in labels for pair in left[label]]\ndef write_prompt(rule, examples, message):\n    out = rule + "\\n\\n"\n    for text, label in examples:\n        out += f"Message: {one_line(text)}\\nLabel: {label}\\n\\n"\n    return out + f"Message: {one_line(message)}\\nLabel:"`],
  "llm-label": [`import re\ndef read_label(answer, allowed):\n    found = {x for x in allowed if re.search(rf"\\b{x}\\b", answer, re.IGNORECASE)}\n    return found.pop() if len(found) == 1 else None`],
  "llm-json": [
    `import json, re\ndef read_order(answer):\n    m = re.search(r"\\{.*\\}", answer, re.S)\n    try:\n        d = json.loads(m.group()) if m and not answer.strip().startswith("[") else {}\n        o, a = d["order"], d["amount"]\n    except (ValueError, KeyError):\n        return None\n    if isinstance(o, bool) or isinstance(a, bool) or not isinstance(o, int) or not isinstance(a, (int, float)):\n        return None\n    return {"order": o, "amount": a} if a >= 0 else None`,
  ],
  "llm-route": [`def answer(question, small, large, ok, kept):\n    key = tuple(question.casefold().split())\n    if key in kept:\n        return dict(text=kept[key], cost=0, by="kept")\n    paid = 0\n    for by, model in (("small", small), ("large", large)):\n        text, price = model(question)\n        paid += price\n        if ok(text):\n            kept[key] = text\n            return dict(text=text, cost=paid, by=by)\n    return dict(text=None, cost=paid, by="person")\ndef average(results):\n    return sum(r["cost"] for r in results) / max(1, len(results))`],
  "llm-again": [`def classify(ask, message, allowed, tries=3):\n    if tries == 0:\n        return None\n    a = ask(message + "\\nLabels: " + " / ".join(allowed)).strip().lower()\n    return a if a in allowed else classify(ask, message, allowed, tries - 1)`],
  "llm-search": [`import re\ndef words(text):\n    return set(re.findall(r"[a-z0-9]+", text.lower())) - {"a", "an", "the", "is", "i", "to", "of", "my", "for", "can", "how"}\ndef best_pages(question, pages, k):\n    ranked = []\n    for title in sorted(pages):\n        n = len(words(question).intersection(words(pages[title])))\n        if n:\n            ranked.append((n, title))\n    ranked.sort(key=lambda p: p[0], reverse=True)\n    return [t for _, t in ranked[:k]]`],
  "llm-tokens": [
    `def tokens(text, vocabulary):\n    if not text:\n        return []\n    for size in range(len(text), 0, -1):\n        if text[:size] in vocabulary or size == 1:\n            return [text[:size]] + tokens(text[size:], vocabulary)`,
    `def tokens(text, vocabulary):\n    out, i = [], 0\n    while i < len(text):\n        fits = [v for v in vocabulary if v and text.startswith(v, i)] + [text[i]]\n        out.append(max(fits, key=len))\n        i += len(out[-1])\n    return out`,
  ],
  "llm-dice": [
    `import math\ndef chances(scores, temperature):\n    top = max(scores.values())\n    if not temperature:\n        n = list(scores.values()).count(top)\n        return {w: (s == top) / n for w, s in scores.items()}\n    total = math.fsum(math.exp((s - top) / temperature) for s in scores.values())\n    return {w: math.exp((s - top) / temperature) / total for w, s in scores.items()}\ndef pick(number, shares):\n    for word, share in shares.items():\n        number -= share\n        if number < -1e-12:\n            return word\n    return word`,
  ],
  "llm-look": [
    `import math\ndef look_at(asked, keys):\n    parts = [math.exp(math.sumprod(asked, k)) for k in keys]\n    total = sum(parts)\n    return [p / total for p in parts]\ndef mix(weights, values):\n    result = [0] * len(values[0])\n    for w, v in zip(weights, values):\n        for i, x in enumerate(v):\n            result[i] += w * x\n    return result`,
    `import math\ndef look_at(asked, keys):\n    scores = []\n    for key in keys:\n        t = 0\n        for i in range(len(asked)):\n            t += asked[i] * key[i]\n        scores.append(t)\n    e = [math.e ** s for s in scores]\n    return tuple(x / sum(e) for x in e)\ndef mix(weights, values):\n    return [sum(w * x for w, x in zip(weights, column)) for column in zip(*values)]`,
  ],
  "llm-meaning": [
    `def similarity(a, b):\n    norm = lambda v: sum(n ** 2 for n in v) ** 0.5\n    if not norm(a) or not norm(b):\n        return 0.0\n    return sum(a[i] * b[i] for i in range(len(a))) / (norm(a) * norm(b))\ndef closest(question, pages, limit):\n    if not pages:\n        return None\n    title = max(pages, key=lambda t: similarity(question, pages[t]))\n    return title if similarity(question, pages[title]) >= limit else None`,
    `import math\ndef similarity(a, b):\n    s = math.hypot(*a) * math.hypot(*b)\n    return math.sumprod(a, b) / s if s else 0\ndef closest(question, pages, limit):\n    good = sorted((-similarity(question, v), t) for t, v in pages.items() if similarity(question, v) >= limit)\n    return good[0][1] if good else None`,
  ],
  "llm-quotes": [`import re\ndef not_proved(claims, pages):\n    out = []\n    for c in claims:\n        parts = [re.escape(w) for w in c["quote"].split()]\n        if not parts or c["page"] not in pages or not re.search(r"\\s+".join(parts), pages[c["page"]], re.I):\n            out.append(c["text"])\n    return out`],
  "llm-exam": [`def compare(truth, old, new):\n    r = {"old": 0, "new": 0, "fixed": [], "broken": []}\n    for m, label in truth.items():\n        a, b = old.get(m) == label, new.get(m) == label\n        r["old"] += a\n        r["new"] += b\n        if b and not a: r["fixed"].append(m)\n        if a and not b: r["broken"].append(m)\n    return r`],
  "llm-named": [
    `import re
def named(answer, shops):
    text = " " + " ".join(re.sub(r"[^a-z0-9&]", " ", answer.lower()).split()) + " "
    out = []
    for s in shops:
        if " " + s.lower() + " " in text:
            out.append(s)
    return out
def shares(rows, shops):
    out = {}
    for s in shops:
        total = hits = 0
        for q, a in rows:
            if s in named(q, shops):
                continue
            total += 1
            hits += s in named(a, shops)
        out[s] = 100 * hits / total if total else None
    return out`,
  ],
  "llm-doubt": [
    `def between(shares):
    shares = sorted(shares)
    return shares[int(len(shares) * 0.025)], shares[int(len(shares) * 0.975)]
def by_answer(rng, results, times):
    every = sum(results.values(), [])
    return between([100 * sum(rng.choices(every, k=len(every))) / len(every) for _ in range(times)])
def by_question(rng, results, times):
    out = []
    for _ in range(times):
        yes = n = 0
        for g in rng.choices(list(results.values()), k=len(results)):
            yes += sum(g)
            n += len(g)
        out.append(100 * yes / n)
    return between(out)`,
  ],
  "llm-mixed": [
    `def prepare(histories, customer, question):
    if customer not in histories:
        histories[customer] = []
    histories[customer] += [{"role": "user", "text": question}]
    return histories[customer][-5:]
def remember(histories, customer, answer):
    histories[customer].append({"role": "assistant", "text": answer})`,
    `def add(histories, customer, role, text):
    histories[customer] = histories.get(customer, []) + [dict(role=role, text=text)]
def prepare(histories, customer, question):
    add(histories, customer, "user", question)
    n = len(histories[customer])
    return [m for i, m in enumerate(histories[customer]) if i >= n - 5]
def remember(histories, customer, answer):
    add(histories, customer, "assistant", answer)`,
  ],
  "llm-agent": [
    `def use(tools, name, value):
    if name not in tools:
        raise LookupError("there is no " + name)
    return tools[name](value)
def run(ask, tools, question, steps=5):
    history = [dict(role="user", text=question)]
    while steps > 0:
        steps -= 1
        match ask(history):
            case {"answer": text}:
                return text
            case {"tool": name, "input": value}:
                try:
                    text = f"{use(tools, name, value)}"
                except Exception as e:
                    text = "error: " + type(e).__name__ + " " + str(e)
                history += [dict(role="assistant", tool=name, input=value), dict(role="tool", text=text)]`,
    `def run(ask, tools, question, steps=5, history=None):
    history = history or [{"role": "user", "text": question}]
    if steps == 0:
        return None
    reply = ask(history)
    if reply.get("answer") is not None:
        return reply["answer"]
    try:
        text = str(tools[reply["tool"]](reply["input"]))
    except Exception as e:
        text = f"error: {e}"
    return run(ask, tools, question, steps - 1, history + [{"role": "assistant", **reply}, {"role": "tool", "text": text}])`,
  ],
  "llm-actions": [`def decide(call, customer, orders):\n    try:\n        order = orders[call["order"]]\n        assert order["customer"] == customer\n        if call["action"] == "show_order":\n            return "do"\n        assert call["action"] == "refund" and 0 < call["amount"] <= order["paid"]\n    except (KeyError, AssertionError):\n        return "refuse"\n    return "ask a person" if call["amount"] > 20 else "do"`],
};

test("other right ways of writing pass", { timeout: 120_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of LLM_STEPS.exercises) {
    if (x.kind === "questions") continue;
    const others = OTHERS[x.id.slice(4)];
    assert.ok(others?.length, x.id);
    for (const code of others) for (const seed of [1, 7, 99, 12345]) {
      const ns = py.globals.get("dict")();
      await harness.get("run_main")(code, ns);
      const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
      assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
    }
  }
});

test("no activity goes on the network, and the steps end the programme", () => {
  assert.equal(MODULES.at(-1), LLM_STEPS);
  for (const x of LLM_STEPS.exercises) assert.doesNotMatch(`${x.starter}${x.solution}${x.tests}`, /https?:|urllib|requests|socket|api_key/i, x.id);
});
