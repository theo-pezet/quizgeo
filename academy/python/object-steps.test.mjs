// First steps with classes: other right ways of writing pass, the questions say what
// Python really gives, and classes come before the exercises that need one. Solutions,
// starters and wrong answers are tested with every exercise in content.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { OBJECT_STEPS } from "./content/object-steps.mjs";
import { EXERCISES, MODULES } from "./content/index.mjs";

const PYODIDE = new URL("../python-runner/pyodide/", import.meta.url);
const parent = OBJECT_STEPS.exercises.find((e) => e.id === "py9.obj-parent").solution.split("class Express")[0];
const OTHERS = {
  "obj-product": [
    `from dataclasses import dataclass\n@dataclass\nclass Product:\n    name: str\n    price: float\n    stock: int\n    def label(self):\n        return self.name + ": €" + format(self.price, ".2f")\n    def value(self):\n        return self.stock * self.price`,
    `class Product(object):\n    def __init__(this, name, price, stock):\n        this.name, this.price, this.stock = name, price, stock\n    def label(this):\n        return "%s: €%.2f" % (this.name, this.price)\n    def value(this):\n        total = this.price * this.stock\n        return round(total, 2)`,
  ],
  "obj-basket": [
    `class Basket:\n    def __init__(self, customer):\n        self.customer = customer\n        self.lines = []\n        self.amount = 0\n    def add(self, product, price, quantity):\n        self.lines.append(product)\n        self.amount += price * quantity\n    def total(self):\n        return self.amount`,
    `class Basket:\n    def __init__(self, customer):\n        self.customer = customer\n        self.lines = []\n    def add(self, product, price, quantity=1):\n        self.lines = self.lines + [{"product": product, "price": price, "quantity": quantity}]\n        return self\n    def total(self):\n        t = 0.0\n        for line in self.lines:\n            t += line["price"] * line["quantity"]\n        return t`,
  ],
  "obj-shared": [
    `class Wishlist:\n    products = []\n    def __init__(self, customer):\n        self.customer = customer\n        self.products = list()\n    def add(self, product):\n        if product in self.products:\n            return\n        self.products = self.products + [product]\n    def count(self):\n        return len(self.products)`,
    `class Wishlist:\n    def __init__(self, customer, products=None):\n        self.customer = customer\n        self.products = products or {}\n    def add(self, product):\n        self.products[product] = True\n    def count(self):\n        return len(self.products)`,
  ],
  "obj-stock": [
    `class Stock:\n    def __init__(self, product, quantity):\n        self.product, self.quantity = product, quantity\n    def _check(self, number, most):\n        if not 0 < number <= most:\n            raise ValueError(f"{number} is not possible")\n    def receive(self, number):\n        self._check(number, float("inf"))\n        self.quantity = self.quantity + number\n    def sell(self, number):\n        self._check(number, self.quantity)\n        self.quantity = self.quantity - number\n        return self.quantity`,
    `class NotEnough(ValueError):\n    pass\nclass Stock:\n    def __init__(self, product, quantity):\n        self.product = product\n        self.quantity = quantity\n    def receive(self, number):\n        if number < 1: raise ValueError("no")\n        self.quantity += number\n    def sell(self, number):\n        if number < 1: raise ValueError("no")\n        after = self.quantity - number\n        if after < 0: raise NotEnough("not enough")\n        self.quantity = after`,
  ],
  "obj-data": [
    `from dataclasses import dataclass, field\n@dataclass(frozen=True)\nclass Order:\n    number: int\n    country: str\n    total: float\n    gift: bool = field(default=False)\n    def delivery(self):\n        return 0 if self.total >= 50 else {"FR": 5}.get(self.country, 9)`,
    `class Order:\n    def __init__(self, number, country, total, gift=False):\n        self.number, self.country, self.total, self.gift = number, country, total, gift\n    def __eq__(self, other):\n        return vars(self) == vars(other)\n    def __repr__(self):\n        return f"Order {self.number} {self.country}"\n    def delivery(self):\n        if self.total >= 50: return 0\n        if self.country == "FR": return 5\n        return 9`,
  ],
  "obj-parent": [
    `${parent}class Express(Delivery):\n    extra = 6\n    def price(self, total):\n        normal = super().price(total)\n        return normal + self.extra`,
    `${parent}class Express(Delivery):\n    def __init__(self, country):\n        super().__init__(country)\n    def price(self, total):\n        return Delivery.price(self, total) + 6`,
  ],
};

test("classes come before every exercise whose program has one", () => {
  assert.equal(MODULES[MODULES.indexOf(OBJECT_STEPS) + 1].id, "functions-further");
  const at = EXERCISES.findIndex((e) => e.id === "py9.obj-product");
  assert.deepEqual(EXERCISES.filter((e, i) => i < at && /^class \w/m.test(e.solution ?? "")).map((e) => e.id), []);
  assert.ok(EXERCISES.some((e, i) => i > at && e.module !== OBJECT_STEPS.id && /^class \w/m.test(e.solution ?? "")));
});

test("other right ways of writing pass, and the questions say what Python gives", { timeout: 60_000 }, async (t) => {
  if (!existsSync(new URL("pyodide.asm.wasm", PYODIDE))) return t.skip("Pyodide not found: run academy/python-runner/fetch-pyodide.sh (CI does).");
  const { loadPyodide } = await import(new URL("pyodide.mjs", PYODIDE));
  const py = await loadPyodide({ indexURL: fileURLToPath(PYODIDE), stdout: () => {} });
  const harness = py.globals.get("dict")();
  py.runPython(readFileSync(new URL("../python-runner/harness.py", import.meta.url), "utf8"), { globals: harness });
  for (const x of OBJECT_STEPS.exercises.filter((e) => e.kind !== "questions")) for (const code of OTHERS[x.id.slice(4)]) for (const seed of [1, 7, 12345]) {
    const ns = py.globals.get("dict")();
    await harness.get("run_main")(code, ns);
    const failed = harness.get("run_tests")(ns, x.tests, seed, "").toJs({ dict_converter: Object.fromEntries }).filter((r) => !r.ok);
    assert.deepEqual(failed.map((r) => `${r.name}: ${r.message}`), [], `${x.id}\n${code}`);
  }
  const x = OBJECT_STEPS.exercises.at(-1);
  const says = (id) => { const q = x.questions.find((v) => v.id === id); return q.options[q.answer]; };
  assert.ok(says("q_two").startsWith(String(py.runPython(x.code + "\na.count", { globals: py.globals.get("dict")() }))));
  assert.equal(says("q_step"), String(py.runPython(x.code + "\nb.count", { globals: py.globals.get("dict")() })));
  assert.equal(py.runPython(x.code + "\nbefore = a.count\na.press\na.count == before", { globals: py.globals.get("dict")() }), true);
});
