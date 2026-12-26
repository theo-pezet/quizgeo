// First steps with classes: values that travel with their functions, one object
// is not another, rules kept in one place, @dataclass, a class made from another.
// Before the web module, which asks for a class made from HTMLParser. Standard
// library only.
import { but, tests as kit } from "./web-steps.mjs";

const tests = (body) => kit(`
def _made(make, what):
    try:
        got = make()
    except TypeError as e:
        raise AssertionError(f"{what} does not work: {e}. Look at the line def __init__(self, …).")
    return got

def _has(thing, name):
    assert hasattr(thing, name), f"The object has no {name}. Write self.{name} = … in __init__, and def {name}(self) for a method."

` + body.trim());
const SKILL = "python.classes-and-objects.";
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-oop-1"], concepts: ["classes-and-objects", "functions"], skill: SKILL + "write", ...e });

const S = {
  product: `class Product:
    def __init__(self, name, price, stock):
        self.name = name
        self.price = price
        self.stock = stock

    def label(self):
        return f"{self.name}: €{self.price:.2f}"

    def value(self):
        return self.price * self.stock


lamp = Product("Oak lamp", 24, 10)
box = Product("Oak box", 12.5, 4)
print(lamp.label(), "- in stock for", lamp.value())
print(box.label(), "- in stock for", box.value())
`,
  basket: `class Basket:
    def __init__(self, customer):
        self.customer = customer
        self.lines = []

    def add(self, product, price, quantity):
        self.lines.append((product, price, quantity))

    def total(self):
        return sum(price * quantity for product, price, quantity in self.lines)


ada = Basket("Ada")
emil = Basket("Emil")
ada.add("Oak lamp", 24, 2)
ada.add("Oak box", 12, 1)
print(ada.customer, ada.total())
print(emil.customer, emil.total())
`,
  shared: `class Wishlist:
    def __init__(self, customer):
        self.customer = customer
        self.products = []

    def add(self, product):
        if product not in self.products:
            self.products.append(product)

    def count(self):
        return len(self.products)


ada = Wishlist("Ada")
emil = Wishlist("Emil")
ada.add("Oak lamp")
ada.add("Oak lamp")
print("Ada:", ada.products)
print("Emil:", emil.products)
`,
  stock: `class Stock:
    def __init__(self, product, quantity):
        self.product = product
        self.quantity = quantity

    def receive(self, number):
        if number <= 0:
            raise ValueError("Receive at least 1.")
        self.quantity += number

    def sell(self, number):
        if number <= 0:
            raise ValueError("Sell at least 1.")
        if number > self.quantity:
            raise ValueError(f"Only {self.quantity} left: {self.product}.")
        self.quantity -= number


lamps = Stock("Oak lamp", 3)
lamps.sell(2)
lamps.receive(5)
print(lamps.quantity)
try:
    lamps.sell(10)
except ValueError as error:
    print("Refused:", error)
print(lamps.quantity)
`,
  data: `from dataclasses import dataclass


@dataclass
class Order:
    number: int
    country: str
    total: float
    gift: bool = False

    def delivery(self):
        if self.total >= 50:
            return 0
        return 5 if self.country == "FR" else 9


orders = [Order(1042, "FR", 36), Order(1043, "DE", 36, gift=True), Order(1044, "DE", 80)]
for order in orders:
    print(order, "delivery:", order.delivery())
print(Order(1042, "FR", 36) == orders[0])
`,
  parent: `class Delivery:
    def __init__(self, country):
        self.country = country

    def price(self, total):
        if total >= 50:
            return 0
        return 5 if self.country == "FR" else 9

    def sentence(self, total):
        price = self.price(total)
        return "Free delivery" if price == 0 else f"Delivery: €{price}"


class Express(Delivery):
    def price(self, total):
        return super().price(total) + 6


for way in [Delivery("FR"), Express("FR"), Express("DE")]:
    print(way.sentence(30), "|", way.sentence(80))
`,
};

export const OBJECT_STEPS = {
  id: "objects-first-steps",
  title: "Classes and objects: first steps",
  summary: "Keep values and the functions that use them together. Read, write and repair small classes, then know when you do not need one.",
  recap: "On mobile: Classes and objects. Here: you write the classes of a small shop. The libraries you will meet next, such as pandas, are made of objects.",
  exercises: [
    step({
      id: "py9.obj-product",
      title: "A product that knows its price",
      concepts: ["classes-and-objects", "string-formatting"],
      goal: "Write a class with two methods, and make two objects with it.",
      instructions: [
        "Until now, the name, the price and the stock of a product were three values, side by side. A class keeps them together, with the functions that use them.",
        "Product(\"Oak lamp\", 24, 10) makes one object. Python then calls __init__, which puts the three values in the object. Inside the class, self means “this object”: self.price is the price of this one.",
        "A function of the class is called a method. Its first parameter is always self, and you do not write it in the call: lamp.label().",
        "Write label(): \"Oak lamp: €24.00\". Write value(): the price multiplied by the stock.",
      ],
      starter: `class Product:
    def __init__(self, name, price, stock):
        self.name = name
        self.price = price
        self.stock = stock

    def label(self):
        ...

    def value(self):
        ...


lamp = Product("Oak lamp", 24, 10)
box = Product("Oak box", 12.5, 4)
print(lamp.label(), "- in stock for", lamp.value())
print(box.label(), "- in stock for", box.value())
`,
      solution: S.product,
      tests: tests(`
def test_label():
    """The label holds the name, then the price with two decimals."""
    _expect(Product("Oak lamp", 24, 10).label(), "Oak lamp: €24.00", "label() gives")
    _expect(Product("Oak box", 12.5, 4).label(), "Oak box: €12.50", "label() gives")

def test_value():
    """The value is the price multiplied by the stock."""
    _expect(Product("Oak lamp", 24, 10).value(), 240, "value() gives")
    _expect(Product("Oak lamp", 24, 0).value(), 0, "value() gives")

def test_two_objects():
    """Two objects at the same time: each one keeps its own values."""
    a, b = Product("Shelf", 40, 2), Product("Desk", 90, 1)
    _expect((a.label(), b.label(), a.value(), b.value()), ("Shelf: €40.00", "Desk: €90.00", 80, 90), "The two objects give")

def test_changed_price():
    """The price of an object changes later: its label and its value follow."""
    lamp = Product("Oak lamp", 24, 10)
    lamp.price = 30
    _expect((lamp.label(), lamp.value()), ("Oak lamp: €30.00", 300), "After lamp.price = 30, the object gives")

def test_new_data():
    """Other products, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(5):
        name, price, stock = r.choice(["Oak box", "Pier lamp", "Pine desk"]), r.randint(5, 90), r.randint(1, 30)
        p = Product(name, price, stock)
        _expect((p.label(), p.value()), (f"{name}: €{price}.00", price * stock), "The object gives")`),
      wrong: [
        but(S.product, ["{self.price:.2f}", "{self.price}"]),
        but(S.product, ["self.price * self.stock", "lamp.price * lamp.stock"]),
        but(S.product, ["return self.price * self.stock", "print(self.price * self.stock)"]),
        but(S.product, ["self.price * self.stock", "self.price + self.stock"]),
        but(S.product, ['return f"{self.name}: €{self.price:.2f}"', 'return f"Oak lamp: €{self.price:.2f}"']),
        but(S.product, ["        self.stock = stock\n", "        self.stock = stock\n        self.text = f\"{name}: €{price:.2f}\"\n"], ['return f"{self.name}: €{self.price:.2f}"', "return self.text"]),
      ],
      hints: [
        "Inside a method, write self. before each value of the object: self.name, self.price, self.stock.",
        "Both methods need return: printing in them would give the program nothing.",
        "For two decimals, the text is f\"{self.name}: €{self.price:.2f}\".",
      ],
      docs: [["class Name:", "Describes a kind of object. A capital letter at the start, by habit."], ["object.method()", "Calls the method. Python gives the object itself as the first value: that is self."]],
      takeaway: "A class is the plan; an object is one thing made from the plan. self is the object that you are working on.",
      objectives: { test_label: "python.string-formatting.write" },
    }),
    step({
      id: "py9.obj-basket",
      title: "One basket for each customer",
      concepts: ["classes-and-objects", "lists"],
      goal: "Write an object that remembers what happened to it.",
      instructions: [
        "A function forgets everything when it ends. An object keeps its values between two calls: this is what a basket needs.",
        "Write __init__(self, customer): keep the customer, and give this basket an empty list in self.lines.",
        "Write add(product, price, quantity): it puts one more line in the basket. Write total(): the sum of price × quantity. An empty basket is worth 0.",
      ],
      starter: `class Basket:
    def __init__(self, customer):
        self.customer = customer
        ...

    def add(self, product, price, quantity):
        ...

    def total(self):
        ...


ada = Basket("Ada")
emil = Basket("Emil")
ada.add("Oak lamp", 24, 2)
ada.add("Oak box", 12, 1)
print(ada.customer, ada.total())
print(emil.customer, emil.total())
`,
      solution: S.basket,
      tests: tests(`
def test_total():
    """Two lamps at €24 and one box at €12: €60."""
    b = _made(lambda: Basket("Ada"), 'Basket("Ada")')
    b.add("Oak lamp", 24, 2)
    b.add("Oak box", 12, 1)
    _expect(b.total(), 60, "total() gives")

def test_empty():
    """An empty basket is worth 0."""
    _expect(Basket("Ada").total(), 0, "total() gives")

def test_two_customers():
    """What Ada adds is not in the basket of Emil."""
    ada, emil = Basket("Ada"), Basket("Emil")
    ada.add("Oak lamp", 24, 2)
    emil.add("Oak box", 12, 1)
    _expect((ada.total(), emil.total()), (48, 12), "The two baskets give")
    _expect((ada.customer, emil.customer), ("Ada", "Emil"), "The two customers are")

def test_ask_twice():
    """Asking for the total twice does not change it."""
    b = Basket("Ada")
    b.add("Oak lamp", 24, 2)
    _expect((b.total(), b.total()), (48, 48), "total(), called twice, gives")

def test_same_product():
    """The same product added twice counts twice."""
    b = Basket("Ada")
    b.add("Oak box", 12, 1)
    b.add("Oak box", 12, 3)
    _expect(b.total(), 48, "total() gives")

def test_new_data():
    """Another basket, different at every test run."""
    r = _random.Random(SEED)
    b, want = Basket("Mina"), 0
    for i in range(6):
        price, quantity = r.randint(3, 60), r.randint(1, 5)
        b.add(f"Product {i}", price, quantity)
        want += price * quantity
        _expect(b.total(), want, f"After {i + 1} line{'s' if i else ''}, total() gives")`),
      wrong: [
        but(S.basket, ["        self.lines = []\n", ""], ["class Basket:\n", "class Basket:\n    lines = []\n\n"]),
        but(S.basket, ["price * quantity for", "price for"]),
        but(S.basket, ["self.lines.append((product, price, quantity))", "self.lines = [(product, price, quantity)]"]),
        but(S.basket, ["self.lines.append((product, price, quantity))", "if product not in [x[0] for x in self.lines]:\n            self.lines.append((product, price, quantity))"]),
        but(S.basket, ["        return sum(price * quantity for product, price, quantity in self.lines)", "        result = 0\n        while self.lines:\n            product, price, quantity = self.lines.pop()\n            result += price * quantity\n        return result"]),
        but(S.basket, ["self.lines = []", "lines = []"]),
      ],
      hints: [
        "self.lines = [] in __init__ gives each new basket its own empty list.",
        "In add, put the three values together: self.lines.append((product, price, quantity)).",
        "In total, start from 0 and use for product, price, quantity in self.lines.",
      ],
      docs: [["self.lines = []", "Creates a value of this object. Without self., the list would disappear at the end of the method."]],
      takeaway: "The values of an object are its memory. A method can read them and change them.",
      objectives: { test_empty: "python.lists.write" },
    }),
    step({
      id: "py9.obj-shared",
      title: "Repair: Emil did not choose this lamp",
      concepts: ["classes-and-objects", "lists"],
      skill: SKILL + "debug",
      goal: "Find why all the objects share one list, and give each its own.",
      instructions: [
        "Ada puts a lamp on her list of wishes, and Emil finds it on his. There is no error message.",
        "Run the program. Then look for the line where the list is created: is it done once for the class, or once for each object?",
        "Repair the class, so that each customer has their own list. A product already on the list is not added again, and the names of the methods do not change.",
      ],
      starter: `class Wishlist:
    products = []

    def __init__(self, customer):
        self.customer = customer

    def add(self, product):
        self.products.append(product)

    def count(self):
        return len(self.products)


ada = Wishlist("Ada")
emil = Wishlist("Emil")
ada.add("Oak lamp")
ada.add("Oak lamp")
print("Ada:", ada.products)
print("Emil:", emil.products)
`,
      solution: S.shared,
      tests: tests(`
def test_each_its_own():
    """Ada adds a lamp: the list of Emil stays empty."""
    ada, emil = Wishlist("Ada"), Wishlist("Emil")
    ada.add("Oak lamp")
    _expect(list(emil.products), [], "The list of Emil is")
    _expect(list(ada.products), ["Oak lamp"], "The list of Ada is")

def test_later_customer():
    """A customer who arrives later starts with an empty list."""
    Wishlist("Ada").add("Oak lamp")
    _expect(Wishlist("Mina").count(), 0, "For a new customer, count() gives")

def test_no_double():
    """The same product twice counts once."""
    w = Wishlist("Ada")
    for product in ["Oak lamp", "Oak box", "Oak lamp"]:
        w.add(product)
    _expect((list(w.products), w.count()), (["Oak lamp", "Oak box"], 2), "products and count() give")

def test_new_data():
    """Other customers, different at every test run."""
    r = _random.Random(SEED)
    pool = ["Oak lamp", "Oak box", "Pine desk", "Shelf"]
    lists = [Wishlist(f"Customer {n}") for n in range(4)]
    want = [[] for _ in lists]
    for _ in range(12):
        n, product = r.randrange(4), r.choice(pool)
        lists[n].add(product)
        if product not in want[n]:
            want[n].append(product)
    _expect([list(w.products) for w in lists], want, "The four lists are")

def test_customer():
    """The customer is still there."""
    _expect(Wishlist("Emil").customer, "Emil", "The customer is")`),
      wrong: [
        but(S.shared, ["        self.products = []\n", "        self.products = Wishlist.all\n"], ["class Wishlist:\n", "class Wishlist:\n    all = []\n\n"]),
        but(S.shared, ["def __init__(self, customer):", "def __init__(self, customer, products=[]):"], ["self.products = []", "self.products = products"]),
        but(S.shared, ["        if product not in self.products:\n            self.products.append(product)", "        self.products.append(product)"]),
        but(S.shared, ["        if product not in self.products:\n            self.products.append(product)", "        self.products = [product]"]),
      ],
      hints: [
        "A line under class, outside every method, runs once. All the objects then share that list.",
        "The faulty line is products = [], at the top of the class.",
        "Create the list in __init__, with self.: this method runs for each new object.",
      ],
      docs: [["Under class, or in __init__?", "Under class: one value for all the objects, good for a fixed rule such as FREE_FROM = 50. In __init__: one value for each object."]],
      takeaway: "A list written under class is shared by every object. One customer then sees the data of another: in a real shop, this is a leak.",
      objectives: { test_no_double: "python.lists.write" },
    }),
    step({
      id: "py9.obj-stock",
      title: "A stock that cannot go below zero",
      concepts: ["classes-and-objects", "exception-handling"],
      goal: "Let an object refuse what must never happen.",
      instructions: [
        "The stock is changed in many places: the shop, the website, the returns. If each place must remember the rules, one of them will forget. Put the rules in the object.",
        "Write receive(number): the quantity goes up. Write sell(number): it goes down.",
        "Both refuse a number of 0 or less, and sell refuses more than what is left: raise ValueError with a short message. After a refusal, the quantity must be exactly what it was.",
      ],
      starter: `class Stock:
    def __init__(self, product, quantity):
        self.product = product
        self.quantity = quantity

    def receive(self, number):
        ...

    def sell(self, number):
        ...


lamps = Stock("Oak lamp", 3)
lamps.sell(2)
lamps.receive(5)
print(lamps.quantity)
try:
    lamps.sell(10)
except ValueError as error:
    print("Refused:", error)
print(lamps.quantity)
`,
      solution: S.stock,
      tests: tests(`
def _refused(call, stock, what):
    before = stock.quantity
    try:
        call()
    except ValueError as e:
        assert str(e).strip(), f"{what} is refused, but the message is empty. Say why: raise ValueError(\\"…\\")."
    else:
        raise AssertionError(f"{what} must be refused with raise ValueError(…). Your method accepts it, and the quantity is now {stock.quantity}.")
    assert stock.quantity == before, f"{what} is refused, but the quantity has changed from {before} to {stock.quantity}. Check first, change after."

def test_in_and_out():
    """3 lamps, 2 sold, 5 received: 6."""
    s = Stock("Oak lamp", 3)
    s.sell(2)
    _expect(s.quantity, 1, "After sell(2), the quantity is")
    s.receive(5)
    _expect(s.quantity, 6, "After receive(5), the quantity is")

def test_the_last_one():
    """The last one can be sold: the quantity is then 0."""
    s = Stock("Oak lamp", 3)
    s.sell(3)
    _expect(s.quantity, 0, "After sell(3), the quantity is")

def test_too_many():
    """More than what is left: refused, and nothing changes."""
    s = Stock("Oak lamp", 3)
    _refused(lambda: s.sell(4), s, "sell(4) with 3 left")

def test_strange_numbers():
    """0 and negative numbers are refused by both methods."""
    s = Stock("Oak lamp", 3)
    for n in (0, -2):
        _refused(lambda: s.sell(n), s, f"sell({n})")
        _refused(lambda: s.receive(n), s, f"receive({n})")

def test_new_data():
    """A day of sales and deliveries, different at every test run."""
    r = _random.Random(SEED)
    s, left = Stock("Oak box", 10), 10
    for _ in range(12):
        n = r.randint(1, 9)
        if r.random() < 0.5:
            s.receive(n)
            left += n
        elif n <= left:
            s.sell(n)
            left -= n
        else:
            _refused(lambda: s.sell(n), s, f"sell({n}) with {left} left")
        _expect(s.quantity, left, "The quantity is")`),
      wrong: [
        but(S.stock, ["number > self.quantity", "number >= self.quantity"]),
        but(S.stock, ['            raise ValueError(f"Only {self.quantity} left: {self.product}.")', '            self.quantity = 0\n            raise ValueError("Too many.")']),
        but(S.stock, ['            raise ValueError(f"Only {self.quantity} left: {self.product}.")', '            print("Too many.")\n            return']),
        but(S.stock, ['        if number <= 0:\n            raise ValueError("Receive at least 1.")\n', ""]),
        but(S.stock, ['        if number <= 0:\n            raise ValueError("Sell at least 1.")\n', ""]),
        but(S.stock, ['        if number > self.quantity:\n            raise ValueError(f"Only {self.quantity} left: {self.product}.")\n        self.quantity -= number', '        self.quantity -= number\n        if self.quantity < 0:\n            raise ValueError("Too many.")']),
      ],
      hints: [
        "Write the refusals first, and change self.quantity on the last line only.",
        "raise ValueError(\"Only 3 left.\") stops the method at once: nothing after it runs.",
        "self.quantity -= number means self.quantity = self.quantity - number.",
      ],
      docs: [["Why not only print?", "A printed message is for a person. The rest of the program would believe that the sale is done. raise makes it stop, or deal with the problem."]],
      takeaway: "A rule written once, in the object, holds everywhere. Check first, change after: a refusal must leave no trace.",
      objectives: { test_too_many: "python.exception-handling.write" },
    }),
    step({
      id: "py9.obj-data",
      title: "Less to write: @dataclass",
      concepts: ["classes-and-objects", "conditionals"],
      goal: "Describe an object by its values, and let Python write the rest.",
      instructions: [
        "Many classes only keep values. With @dataclass above the class, you give the names and their types, and Python writes __init__ for you. It also prints the object in a clear way, and compares two objects by their values.",
        "Complete Order: number (int), country (str), total (float), and gift (bool), which is False when nobody says it.",
        "Write delivery(): 0 from €50. Below, 5 for \"FR\" and 9 for the other countries.",
      ],
      starter: `from dataclasses import dataclass


@dataclass
class Order:
    number: int
    ...

    def delivery(self):
        ...


# When your class is ready, remove the # at the start of the next lines.
# orders = [Order(1042, "FR", 36), Order(1043, "DE", 36, gift=True), Order(1044, "DE", 80)]
# for order in orders:
#     print(order, "delivery:", order.delivery())
# print(Order(1042, "FR", 36) == orders[0])
`,
      solution: S.data,
      tests: tests(`
def _order(*values, **named):
    try:
        return Order(*values, **named)
    except TypeError as e:
        raise AssertionError(f"Order{values} does not work: {e}. Write one line for each value, in this order: number, country, total, gift.")

def test_values():
    """The four values, in this order. Without a word about it, gift is False."""
    o = _order(1042, "FR", 36)
    _expect((o.number, o.country, o.total, o.gift), (1042, "FR", 36, False), "The object holds")
    _expect(_order(1043, "DE", 36, gift=True).gift, True, "gift is")

def test_delivery():
    """5 in France, 9 elsewhere, 0 from €50."""
    _expect([_order(1, c, t).delivery() for c, t in [("FR", 36), ("DE", 36), ("FR", 80), ("DE", 80)]], [5, 9, 0, 0], "delivery() gives")

def test_edge():
    """Exactly €50 is free, €49.99 is not."""
    _expect([_order(1, "FR", t).delivery() for t in (50, 49.99)], [0, 5], "delivery() gives")

def test_equal():
    """Two orders with the same values are equal. One value changes: they are not."""
    _expect(_order(1042, "FR", 36) == _order(1042, "FR", 36), True, "== gives")
    _expect(_order(1042, "FR", 36) == _order(1042, "FR", 36, True), False, "== gives")

def test_new_data():
    """Other orders, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(8):
        number, country, total = r.randint(1000, 9999), r.choice(["FR", "DE", "ES"]), r.randint(5, 95)
        o = _order(number, country, total)
        want = 0 if total >= 50 else 5 if country == "FR" else 9
        _expect((o.number, o.country, o.delivery()), (number, country, want), f"For {country} and €{total}, the object gives")

def test_clear_print():
    """print(order) shows the values, and not an address in the memory."""
    text = str(_order(1042, "FR", 36))
    assert "1042" in text and "FR" in text, f"The printed order must show its values. Yours: {text}. Is @dataclass above the class?"`),
      wrong: [
        but(S.data, ["    gift: bool = False\n", "    gift: bool = True\n"]),
        but(S.data, ["self.total >= 50", "self.total > 50"]),
        but(S.data, ["    country: str\n    total: float\n", "    total: float\n    country: str\n"]),
        but(S.data, ["@dataclass\nclass Order:\n    number: int\n    country: str\n    total: float\n    gift: bool = False\n", "class Order:\n    def __init__(self, number, country, total, gift=False):\n        self.number, self.country, self.total, self.gift = number, country, total, gift\n"]),
        but(S.data, ["5 if self.country == \"FR\" else 9", "5"]),
      ],
      hints: [
        "One line for each value, such as country: str. A value given after = is used when nobody says anything: gift: bool = False.",
        "The values with a default come last, after the ones that must be given.",
        "In delivery, look at self.total first: from 50, return 0.",
      ],
      docs: [["country: str", "Says which type you expect. Python does not check it: Order(\"abc\", 3, None) is accepted."], ["A list as a default", "products: list = [] is refused, because all the objects would share it. Write field(default_factory=list), with field from dataclasses."]],
      takeaway: "For an object that mostly keeps values, @dataclass writes the usual lines for you, without a mistake.",
      objectives: { test_edge: "python.conditionals.write" },
    }),
    step({
      id: "py9.obj-parent",
      title: "The same delivery, but faster",
      goal: "Make a class from another one, and change only what is different.",
      instructions: [
        "Express delivery works like the normal one, and costs €6 more. Copying the class would mean two places to repair at each change of price.",
        "class Express(Delivery): makes a class that has everything of Delivery. A method with the same name replaces the one of the parent. In it, super().price(total) calls the one of the parent.",
        "Write Express: its price is the one of Delivery, plus 6, even when the normal one is free. Do not write sentence again, and do not copy the prices 0, 5 and 9.",
      ],
      starter: `class Delivery:
    def __init__(self, country):
        self.country = country

    def price(self, total):
        if total >= 50:
            return 0
        return 5 if self.country == "FR" else 9

    def sentence(self, total):
        price = self.price(total)
        return "Free delivery" if price == 0 else f"Delivery: €{price}"


class Express(Delivery):
    ...


for way in [Delivery("FR"), Express("FR"), Express("DE")]:
    print(way.sentence(30), "|", way.sentence(80))
`,
      solution: S.parent,
      tests: tests(`
def test_express():
    """Express: 5 + 6 in France, 9 + 6 elsewhere, and 6 when the normal delivery is free."""
    _expect([Express("FR").price(30), Express("DE").price(30), Express("FR").price(80)], [11, 15, 6], "price() gives")

def test_sentence():
    """The sentence comes from the parent, with the price of Express."""
    _expect(Express("FR").sentence(30), "Delivery: €11", "sentence(30) gives")
    _expect(Express("FR").sentence(80), "Delivery: €6", "sentence(80) gives")

def test_normal():
    """The normal delivery has not changed."""
    d = Delivery("FR")
    _expect([d.price(30), Delivery("DE").price(30), d.price(50), d.sentence(80)], [5, 9, 0, "Free delivery"], "Delivery gives")

def test_new_data():
    """Other baskets, different at every test run."""
    r = _random.Random(SEED)
    for _ in range(8):
        country, total = r.choice(["FR", "DE", "ES"]), r.randint(5, 95)
        _expect(Express(country).price(total), Delivery(country).price(total) + 6, f"For {country} and €{total}, Express gives")

def test_parent_changes():
    """The normal price changes: Express follows, without another repair."""
    old = Delivery.price
    try:
        Delivery.price = lambda self, total: 20
        got = Express("FR").price(30)
    finally:
        Delivery.price = old
    assert got == 26, f"The normal delivery now costs 20, so Express must cost 26. Yours: {got}. Use super().price(total), and do not copy the prices."`),
      wrong: [
        but(S.parent, ["super().price(total) + 6", "11 if total < 50 else 6"]),
        but(S.parent, ["        return super().price(total) + 6", "        if total >= 50:\n            return 6\n        return 11 if self.country == \"FR\" else 15"]),
        but(S.parent, ["super().price(total) + 6", "super().price(total) + 6 if total < 50 else 0"]),
        but(S.parent, ["    def price(self, total):\n        return super()", "    def express_price(self, total):\n        return super()"]),
        but(S.parent, ["class Express(Delivery):\n    def price(self, total):\n        return super().price(total) + 6", "class Express(Delivery):\n    def price(self, total):\n        return Delivery(\"FR\").price(total) + 6"]),
      ],
      hints: [
        "Replace ... with a method that has the same name and the same parameters: def price(self, total):",
        "super().price(total) asks the parent for the normal price. You only have to add 6.",
        "Its only line: return super().price(total) + 6",
      ],
      docs: [["Which price does sentence use?", "sentence is written in Delivery, and calls self.price. self is an Express object here, so its own price is used."], ["__init__", "Express has none, so the one of Delivery is used. If you write one, call super().__init__(country) in it, or the values of the parent will be missing."]],
      takeaway: "Use a parent when “an Express is a Delivery” is true. The next modules read web pages this way: a class made from HTMLParser, with your own methods.",
    }),
    {
      id: "py9.obj-choice",
      version: 1,
      kind: "questions",
      mobile: ["py-oop-1"],
      title: "Class, function or dictionary?",
      concepts: ["classes-and-objects"],
      goal: "Say what a small class does before you run it, and know when you do not need one.",
      instructions: ["Read the program and say each result in your head. Then answer."],
      code: `class Counter:
    step = 1

    def __init__(self, name):
        self.name = name
        self.count = 0

    def press(self):
        self.count += self.step
        return self.count

a = Counter("door")
b = Counter("till")
c = a
a.press()
a.press()
b.press()
c.press()
b.step = 10
b.press()`,
      questions: [
        { id: "q_two", prompt: "At the end, what is a.count?", options: ["2: a was pressed twice", "4: all the counters share one number", "3: c is the same object", "0: only press() knows the count"], answer: 2, explain: "c = a makes no copy. There is one object with two names, so c.press() counts for a.", skill: SKILL + "read" },
        { id: "q_step", prompt: "At the end, what is b.count?", options: ["11", "2", "20", "An error: step belongs to the class"], answer: 0, explain: "The first press adds 1, the step of the class. b.step = 10 gives b its own step, and the second press adds 10. The other counters keep 1.", skill: SKILL + "read" },
        { id: "q_forgot", prompt: "Someone writes a.press, without the brackets. What happens?", options: ["The counter goes up as usual", "The counter goes back to 0", "Python stops with an error", "Nothing, and no error is shown"], answer: 3, explain: "Without the brackets, you only name the method; you do not call it. A line that seems to do nothing often misses its brackets.", skill: SKILL + "read" },
        { id: "q_need", prompt: "You need the price with tax of one amount, in three programs. What do you write?", options: ["A class Tax, with a method for each country", "A function", "A class with a parent, to share the tax", "The same calculation three times"], answer: 1, explain: "One value in, one value out, and nothing to remember between two calls: a function is enough, and an object adds only words. A class is useful when values live on and several functions share them.", skill: SKILL + "read" },
        { id: "q_ai", prompt: "An assistant answers a small request with four classes. 30 lines would do the same without any. What do you check first?", options: ["Whether the names of the classes start with a capital letter", "Whether each class remembers something", "Whether each class has a parent", "Whether there is at least one class for each file"], answer: 1, explain: "A class that remembers nothing and has one method is a function in disguise. Ask for the simple version: less code to read, test and repair.", skill: SKILL + "read" },
      ],
      hints: ["Write the three counters on paper, with one box for each object. How many boxes are there?", "Python looks for a value in the object first, then in its class.", "c = a does not make a new counter: only Counter(…) does."],
      docs: [["Which one?", "One value in, one value out: a function. Data that comes from a file or a server and goes away again: a dictionary. Values that live on, with rules: a class."]],
      takeaway: "Start with functions. Write a class when several functions need the same values, or when a rule must always hold.",
    },
  ],
};
