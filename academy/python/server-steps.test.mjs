// First steps on the side of the server: other right ways of writing pass, and the
// questions say what the code really does. Solutions, starters and wrong answers are
// tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SERVER_STEPS } from "./content/server-steps.mjs";
import { MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const of = (id) => SERVER_STEPS.exercises.find((e) => e.id === "py9.srv-" + id);
const before = (id, name) => of(id).solution.split(`def ${name}(`)[0];
const OTHERS = {
  route: [
    `import re\n${before("route", "answer")}def answer(method, path):\n    if path == "/products":\n        found = [p for p in PRODUCTS.values()]\n    elif m := re.fullmatch(r"/products/(\\d+)", path):\n        found = PRODUCTS.get(int(m.group(1)))\n    else:\n        found = None\n    if found is None:\n        return (404, {"error": "nothing here"})\n    if method != "GET":\n        return (405, {"error": "read only"})\n    return (200, found)`,
    `${before("route", "answer")}def answer(method, path):\n    if not path.startswith("/products"):\n        return 404, dict(error="no")\n    rest = path.removeprefix("/products").strip("/")\n    if rest and str(rest) not in [str(n) for n in PRODUCTS]:\n        return 404, dict(error="no product")\n    if method in ("GET", "HEAD"):\n        return 200, PRODUCTS[int(rest)] if rest else list(PRODUCTS.values())\n    return 405, dict(error="no")`,
  ],
  order: [
    `${before("order", "create_order")}def create_order(body):\n    try:\n        data = json.loads(body)\n        p, q = data["product"], data["quantity"]\n        if isinstance(q, bool) or not isinstance(q, int) or q not in range(1, 21):\n            raise ValueError("quantity")\n        total = PRODUCTS[p]["price"] * q\n    except (ValueError, KeyError, TypeError) as e:\n        return 400, {"error": "Not a good order", "about": type(e).__name__}\n    return 201, {"product": p, "quantity": q, "total": total}`,
  ],
  own: [
    `${before("own", "show_order")}def show_order(user, number):\n    if not user:\n        return 401, {"error": "sign in"}\n    if number in ORDERS and ORDERS[number]["customer"] == user:\n        return 200, ORDERS[number]\n    return 404, {"error": "nothing"}`,
    `${before("own", "show_order")}def show_order(user, number):\n    mine = {n: o for n, o in ORDERS.items() if o["customer"] == user}\n    if user is None:\n        return 401, None\n    return (200, mine[number]) if number in mine else (404, None)`,
  ],
  once: [
    `def payment_received(event, orders, seen):\n    if event["id"] not in seen:\n        if event["order"] not in orders:\n            return 404, "?"\n        order = orders[event["order"]]\n        if order["total"] != event["amount"]:\n            return 400, "amount"\n        order.update(paid=True, parcels=order["parcels"] + 1)\n        seen |= {event["id"]}\n    return 200, "ok"`,
  ],
  password: [
    `${before("password", "save_password")}import hmac, os\ndef save_password(users, email, password):\n    if len(password) > 14:\n        s = os.urandom(12).hex()\n        users[email] = dict(hash=slow_hash(password, s), salt=s)\n        return True\n    return False\ndef sign_in(users, sessions, email, password):\n    kept = users.get(email, {"salt": "", "hash": ""})\n    if hmac.compare_digest(slow_hash(password, kept["salt"]), kept["hash"]):\n        token = secrets.token_hex(32)\n        sessions[token] = email\n        return token`,
  ],
  limit: [
    `def try_to_sign_in(failures, email, now, check):\n    times = failures.setdefault(email, [])\n    while times and times[0] <= now - 900:\n        times.pop(0)\n    if len(times) == 5:\n        return "wait"\n    if not check():\n        times.append(now)\n        return "wrong"\n    failures.pop(email)\n    return "in"`,
  ],
  session: [
    `def who(sessions, token, now):\n    if token not in sessions:\n        return\n    s = sessions[token]\n    if s["seen"] + 1800 > now and s["start"] + 28800 > now:\n        s["seen"] = now\n        return s["email"]\n    sessions.pop(token)\ndef close_all(sessions, email, keep=None):\n    before = len(sessions)\n    for t, s in list(sessions.items()):\n        if s["email"] == email and t != keep:\n            sessions.pop(t)\n    return before - len(sessions)`,
  ],
  sign: [
    `import hashlib\nfrom hmac import compare_digest, new\ndef is_real(secret, body, received):\n    good = new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()\n    return compare_digest(good.encode(), (received or "").encode())`,
    `import hashlib, hmac\ndef signature(secret, body):\n    return hmac.new(secret.encode(), body.encode(), hashlib.sha256).hexdigest()\ndef is_real(secret, body, received):\n    try:\n        return hmac.compare_digest(received, signature(secret, body))\n    except TypeError:\n        return False`,
  ],
};

async function python(t) {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  return loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
}

test("the server comes after the first web data, and before the long web module", () => {
  const at = MODULES.indexOf(SERVER_STEPS);
  assert.deepEqual([MODULES[at - 1].id, MODULES[at + 1].id], ["web-first-steps", "web-data"]);
});

test("other right ways of writing pass, and the questions tell the truth", { timeout: 60_000 }, async (t) => {
  const py = await python(t);
  if (!py) return;
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of SERVER_STEPS.exercises.filter((e) => e.id.startsWith("py9.srv-") && e.kind !== "questions")) for (const code of OTHERS[x.id.slice(8)]) for (const seed of [1, 7, 12345]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
  }
  // The code of the questions, with a small shop around it.
  const ns = py.globals.get("dict")();
  py.runPython(`import json\nPRODUCTS = {12: {"price": 24}}\nORDERS = {1042: {"customer": "ada", "total": 60}, 1043: {"customer": "emil", "total": 24}}\nsent = []\nsend_money = lambda user, amount: sent.append((user, amount))\nREVIEWS = []\nremove = REVIEWS.remove\n` + of("trust").code, { globals: ns });
  assert.equal(py.runPython(`update_price(None, '{"product": 12, "price": 0}')\nPRODUCTS[12]["price"]`, { globals: ns }), 0);
  assert.equal(py.runPython(`refund("ada", '{"order": 1042, "amount": 5000}')\nrefund("ada", '{"order": 1043, "amount": 24}')\nrepr(sent)`, { globals: ns }), "[('ada', 5000)]");
  assert.equal(py.runPython(`repr(delete_review("ada", '{"review": 7}'))`, { globals: ns }), "(200, 'deleted')");
});
