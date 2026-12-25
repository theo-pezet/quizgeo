// First charts: draw, sort, order in time, compare, relate, repair, highlight.
// Plain lists and matplotlib. Every function returns the axes (ax), which the
// tests read: bars, lines, points, labels. They judge what the chart says, not
// its looks: any colour, size or font passes.
import { tests as kit, but } from "./web-steps.mjs";

const HEAD = `import matplotlib.pyplot as plt

`;
const READ = `
def _ax(ax):
    from matplotlib.axes import Axes
    assert ax is not None and ax is not ..., "Your function gives nothing back. End it with return ax."
    assert isinstance(ax, Axes), f"Your function must return ax. Yours returns: {type(ax).__name__}."
    return ax

def _said(text, what):
    text = text.strip()
    assert text, f"The chart has no {what}."
    return text

def _bars(ax, side="get_height"):
    from matplotlib.patches import Rectangle
    bars = [b for b in ax.patches if isinstance(b, Rectangle)]
    assert bars, "There is no bar on the chart."
    return sorted(bars, key=lambda b: b.get_x() if side == "get_height" else b.get_y())

def _names(axis):
    return [t.get_text() for t in axis.get_ticklabels()]

def _close():
    import matplotlib.pyplot as _plt
    _plt.close("all")
`;
const tests = (body) => kit(READ + "\n" + body.trim());
const step = (e) => ({ version: 1, kind: "function", mobile: ["py-data-1"], concepts: ["charts-with-matplotlib"], requires: ["matplotlib"], timeoutMs: 40000, skill: "python.charts-with-matplotlib.write", ...e });

const S = {
  bar: `${HEAD}def draw_sales(names, sales):
    fig, ax = plt.subplots()
    ax.bar(names, sales)
    ax.set_title("Sales by channel, November")
    ax.set_ylabel("Sales (€)")
    return ax


draw_sales(["Search", "Email", "Social", "Shop"], [4200, 3100, 1500, 5200])
`,
  ranked: `${HEAD}def draw_ranking(names, orders):
    rows = sorted(zip(orders, names))
    fig, ax = plt.subplots()
    bars = ax.barh([name for _, name in rows], [n for n, _ in rows])
    ax.bar_label(bars)
    ax.set_title("Orders by product")
    return ax


draw_ranking(["Oak lamp", "Harbor table", "Pine shelf", "Oak box"], [48, 9, 31, 75])
`,
  time: `from datetime import date
import matplotlib.pyplot as plt


def draw_visits(rows):
    rows = sorted(rows)
    days = [date.fromisoformat(day) for day, _ in rows]
    visits = [n for _, n in rows]
    fig, ax = plt.subplots()
    ax.plot(days, visits, marker="o")
    ax.set_title("Visits per day")
    ax.set_ylabel("Visits")
    fig.autofmt_xdate()
    return ax


draw_visits([
    ("2026-11-03", 240), ("2026-11-01", 180), ("2026-11-02", 210),
    ("2026-11-10", 420), ("2026-11-11", 400),
])
`,
  two: `${HEAD}def draw_years(months, before, now):
    fig, ax = plt.subplots()
    ax.plot(months, before, label="2025")
    ax.plot(months, now, label="2026")
    ax.legend()
    ax.set_title("Orders per month")
    ax.set_ylabel("Orders")
    return ax


draw_years(["Sep", "Oct", "Nov", "Dec"], [120, 150, 210, 260], [140, 145, 260, 340])
`,
  scatter: `${HEAD}def draw_relation(spend, orders):
    fig, ax = plt.subplots()
    ax.scatter(spend, orders)
    ax.set_title("Ad spend and orders, one point per day")
    ax.set_xlabel("Ad spend (€)")
    ax.set_ylabel("Orders")
    return ax


draw_relation([50, 120, 80, 200, 160, 30], [6, 11, 9, 15, 16, 5])
`,
  zero: `${HEAD}def draw_satisfaction(years, scores):
    fig, ax = plt.subplots()
    ax.bar(years, scores)
    ax.set_ylim(0, 100)
    ax.set_title("Satisfied customers, by year")
    ax.set_ylabel("Satisfied (%)")
    return ax


draw_satisfaction(["2024", "2025", "2026"], [91, 92, 94])
`,
  highlight: `${HEAD}def draw_one(names, returns, name):
    colors = ["firebrick" if n == name else "lightgrey" for n in names]
    fig, ax = plt.subplots()
    ax.bar(names, returns, color=colors)
    share = round(returns[names.index(name)] / sum(returns) * 100)
    ax.set_title(f"{name}: {share}% of all returns")
    ax.set_ylabel("Returns")
    return ax


draw_one(["Lamps", "Tables", "Shelves", "Boxes"], [12, 45, 8, 10], "Tables")
`,
};

export const CHART_STEPS = {
  id: "first-charts",
  title: "First charts",
  summary: "Draw what the numbers say, and nothing else: bars, a ranking, a line in time, two years, a relation. Repair a chart that lies, and choose the right one.",
  recap: "On mobile: Python for data. Here: you draw, from short lists. The chart appears with the results of your code.",
  exercises: [
    step({
      id: "py9.chart-bars",
      title: "Your first chart",
      goal: "Draw one bar per channel, and say what the bars are.",
      instructions: [
        "Write draw_sales(names, sales): a bar chart with one bar per channel, in the order given.",
        "A chart must be understood on its own. Add a title, and a label on the vertical axis with the unit, €.",
        "End with return ax, so that the checks can read your chart.",
      ],
      starter: S.bar.replace(/    ax\.bar\(names[\s\S]*?"Sales \(€\)"\)\n/, "    ...\n"),
      solution: S.bar,
      tests: tests(`
def _look(names, sales):
    ax = _ax(draw_sales(names, sales))
    _expect([round(float(b.get_height()), 2) for b in _bars(ax)], sales, "Your bars")
    _expect(_names(ax.xaxis), names, "The names under your bars")
    return ax

def test_bars():
    """Four channels, four bars, each with its height and its name."""
    _look(["Search", "Email", "Social", "Shop"], [4200, 3100, 1500, 5200])
    _close()

def test_words():
    """The chart has a title, and the vertical axis names the unit."""
    ax = _look(["Search", "Email"], [10, 20])
    _said(ax.get_title() or ax.figure.get_suptitle(), "title")
    label = _said(ax.get_ylabel(), "label on the vertical axis")
    assert "€" in label or "eur" in label.lower(), f"The unit € is missing in the label: {label!r}."
    _close()

def test_new_data():
    """Other channels and sales, different at every test run."""
    r = _random.Random(SEED)
    names = r.sample(["Search", "Email", "Social", "Shop", "Radio", "Fair", "Press"], 5)
    _look(names, [r.randint(100, 9000) for _ in names])
    _close()`),
      wrong: [
        but(S.bar, ['    ax.set_title("Sales by channel, November")\n', ""]),
        but(S.bar, ['"Sales (€)"', '"Sales"']),
        but(S.bar, ["ax.bar(names, sales)", "ax.plot(names, sales)"]),
        but(S.bar, ["ax.bar(names, sales)", "ax.bar(sorted(names), sorted(sales))"]),
      ],
      hints: [
        "plt.subplots() gives two things: fig, the whole picture, and ax, the place where you draw. You use ax for everything here.",
        "ax.bar(names, sales) draws the bars.",
        "Then ax.set_title(\"…\") and ax.set_ylabel(\"Sales (€)\").",
      ],
      docs: [["ax.bar(names, values)", "One bar per name."], ["ax.set_title(text), ax.set_ylabel(text), ax.set_xlabel(text)", "The words of the chart. Always give the unit."], ["On your computer", "fig.savefig(\"sales.png\") writes the picture in a file."]],
      takeaway: "A chart without a title and a unit is a guess for the reader.",
    }),
    step({
      id: "py9.chart-ranking",
      title: "Who comes first?",
      concepts: ["charts-with-matplotlib", "lists"],
      goal: "Rank the bars, so that the answer is read at a glance.",
      instructions: [
        "Product names are long. Horizontal bars leave them room: ax.barh(names, values).",
        "Write draw_ranking(names, orders): horizontal bars, with the largest number at the top. Careful: barh draws the first item at the bottom.",
        "Write each number at the end of its bar, and add a title.",
      ],
      starter: S.ranked.replace(/    rows = sorted\(zip\(orders, names\)\)\n/, "").replace("[name for _, name in rows], [n for n, _ in rows]", "names, orders").replace("    ax.bar_label(bars)\n", ""),
      solution: S.ranked,
      tests: tests(`
def _look(names, orders):
    ax = _ax(draw_ranking(list(names), list(orders)))
    bars = _bars(ax, "get_y")
    want = sorted(zip(orders, names))
    assert all(b.get_width() != 0 for b in bars) and len({round(float(b.get_height()), 6) for b in bars}) == 1, "Horizontal bars are expected: ax.barh."
    if ax.yaxis_inverted():
        bars = bars[::-1]
    _expect([round(float(b.get_width()), 2) for b in bars][::-1], [n for n, _ in want][::-1], "Your bars, from top to bottom")
    labels = {round(t.get_position()[1], 3): t.get_text() for t in ax.get_yticklabels()}
    ys = [round(float(b.get_y() + b.get_height() / 2), 3) for b in bars]
    _expect([labels.get(y) for y in ys][::-1], [name for _, name in want][::-1], "The names, from top to bottom")
    return ax

def test_ranking():
    """The largest at the top, each bar with its own name."""
    _said(_look(["Oak lamp", "Harbor table", "Pine shelf", "Oak box"], [48, 9, 31, 75]).get_title(), "title")
    _close()

def test_numbers():
    """Each number is written on the chart."""
    ax = _look(["Lamp", "Table", "Shelf"], [48, 9, 131])
    written = [t.get_text().replace(",", "").strip() for t in ax.texts]
    for n in [48, 9, 131]:
        assert any(w.split(".")[0].split(" ")[0] == str(n) for w in written), f"{n} is not written on the chart. Texts found: {written}."
    _close()

def test_new_data():
    """Other products, different at every test run."""
    r = _random.Random(SEED)
    _look(r.sample(["Lamp", "Table", "Shelf", "Box", "Desk", "Chair", "Rack"], 6), r.sample(range(5, 300), 6))
    _close()`),
      wrong: [
        but(S.ranked, ["sorted(zip(orders, names))", "sorted(zip(orders, names), reverse=True)"]),
        but(S.ranked, ["    ax.bar_label(bars)\n", ""]),
        but(S.ranked, ["[name for _, name in rows]", "names"]),
        but(S.ranked, ["ax.barh(", "ax.bar("]),
      ],
      hints: [
        "Sort the pairs, not the two lists separately: otherwise a name gets the number of another product.",
        "rows = sorted(zip(orders, names)) goes from small to large. The first is drawn at the bottom, so the largest ends at the top.",
        "bars = ax.barh([name for _, name in rows], [n for n, _ in rows]), then ax.bar_label(bars) writes the numbers.",
      ],
      docs: [["ax.barh(names, values)", "Horizontal bars, from bottom to top."], ["ax.bar_label(bars)", "Writes the value at the end of each bar."], ["zip(a, b)", "Pairs the items of two lists: (48, \"Oak lamp\"), (9, \"Harbor table\")…"]],
      takeaway: "Order is information. Sort the bars, unless they already have an order of their own, such as months.",
      objectives: { test_new_data: "python.lists.write" },
    }),
    step({
      id: "py9.chart-time",
      title: "A week without data",
      concepts: ["charts-with-matplotlib", "dates-and-times"],
      goal: "Draw a line in time, where a gap looks like a gap.",
      instructions: [
        "rows holds pairs (day, visits), and they are not in order. From 4 to 9 November, nothing was measured.",
        "Run the start code: 3 November comes before the 1st, and 2 and 10 November stand side by side as if nothing were missing. The days are texts, so matplotlib just puts them one after the other.",
        "Write draw_visits(rows): sort the rows by day, turn each text into a date, and draw one line with a mark on each measured day. Add a title and a label on the vertical axis.",
      ],
      starter: S.time.replace("    rows = sorted(rows)\n", "").replace("date.fromisoformat(day) for day, _ in rows", "day for day, _ in rows").replace(', marker="o"', "").replace('    ax.set_title("Visits per day")\n    ax.set_ylabel("Visits")\n', ""),
      solution: S.time,
      tests: tests(`
def _look(rows):
    ax = _ax(draw_visits(list(rows)))
    lines = [l for l in ax.lines if len(l.get_xdata())]
    assert len(lines) == 1, f"One line is expected. Yours has {len(lines)}."
    xs = list(lines[0].get_xdata(orig=True))
    assert not any(isinstance(x, str) for x in xs), "The days are still texts, so a gap does not show. Use date.fromisoformat(day)."
    want = sorted(rows)
    _expect([str(x)[:10] for x in xs], [d for d, _ in want], "The days of your line")
    _expect([float(y) for y in lines[0].get_ydata()], [float(n) for _, n in want], "The visits of your line")
    return ax, lines[0]

ROWS = [("2026-11-03", 240), ("2026-11-01", 180), ("2026-11-02", 210), ("2026-11-10", 420), ("2026-11-11", 400)]

def test_days():
    """The days are dates, in order, each with its own visits."""
    _look(ROWS)
    _close()

def test_marks_and_words():
    """Each measured day has a mark. The chart has a title and a label."""
    ax, line = _look(ROWS)
    assert str(line.get_marker()) not in ("None", "", " ", "none") or ax.collections, "Add a mark on each measured day: marker=\\"o\\"."
    _said(ax.get_title(), "title")
    _said(ax.get_ylabel(), "label on the vertical axis")
    _close()

def test_new_data():
    """Other days, across two years, different at every test run."""
    from datetime import date, timedelta
    r = _random.Random(SEED)
    rows = [(str(date(2026, 12, 20) + timedelta(days=d)), r.randint(50, 500)) for d in r.sample(range(30), 8)]
    _look(rows)
    _close()`),
      wrong: [
        but(S.time, ["    rows = sorted(rows)\n", ""]),
        but(S.time, ["date.fromisoformat(day) for", "day for"]),
        but(S.time, ["visits = [n for _, n in rows]", "visits = sorted(n for _, n in rows)"]),
        but(S.time, [', marker="o"', ""]),
      ],
      hints: [
        "Days written 2026-11-03 sort well as texts, because the year comes first: sorted(rows) is enough.",
        "days = [date.fromisoformat(day) for day, _ in rows] makes real dates. matplotlib then leaves the right distance between them.",
        "ax.plot(days, visits, marker=\"o\") draws the line and a mark on each day.",
      ],
      docs: [["ax.plot(x, y, marker=\"o\")", "Joins the points in the order given. The marks show what was really measured."], ["fig.autofmt_xdate()", "Turns the dates a little, so they do not touch."]],
      takeaway: "On a time axis, distance means time. Give dates, not texts, and show which points are real.",
      objectives: { test_days: "python.dates-and-times.write" },
    }),
    step({
      id: "py9.chart-two-years",
      title: "This year and last year",
      goal: "Compare two series on one chart, and say which is which.",
      instructions: [
        "Write draw_years(months, before, now): two lines on the same axes. before is 2025, now is 2026.",
        "Name the lines “2025” and “2026”, and show the legend.",
        "Add a title and a label on the vertical axis.",
      ],
      starter: S.two.replace(/    ax\.plot\(months, before[\s\S]*?"Orders"\)\n/, "    ax.plot(months, now)\n"),
      solution: S.two,
      tests: tests(`
def _look(months, before, now):
    ax = _ax(draw_years(list(months), list(before), list(now)))
    assert len(ax.figure.axes) == 1, "Both lines must be on the same axes, or they cannot be compared."
    lines = {str(l.get_label()): [float(y) for y in l.get_ydata()] for l in ax.lines}
    assert len(ax.lines) == 2, f"Two lines are expected. Yours has {len(ax.lines)}."
    legend = ax.get_legend()
    assert legend is not None, "There is no legend. Give each line a label, then call ax.legend()."
    entries = dict(zip([t.get_text() for t in legend.get_texts()], legend.legend_handles))
    _expect(sorted(entries), ["2025", "2026"], "Your legend")
    from matplotlib.colors import to_rgba
    look = lambda l: (to_rgba(l.get_color()), l.get_linestyle(), str(l.get_marker()))
    assert look(ax.lines[0]) != look(ax.lines[1]), "The two lines look the same."
    for name, want in [("2025", before), ("2026", now)]:
        mine = [l for l in ax.lines if look(l) == look(entries[name])]
        assert mine, f"No line on the chart looks like {name} in the legend."
        _expect([float(y) for y in mine[0].get_ydata()], [float(v) for v in want], f"The line named {name}")
    return ax

def test_lines():
    """Two lines on the same axes, each with its own name in the legend."""
    _look(["Sep", "Oct", "Nov", "Dec"], [120, 150, 210, 260], [140, 145, 260, 340])
    _close()

def test_words():
    """The chart has a title and a label on the vertical axis."""
    ax = _look(["Sep", "Oct"], [1, 2], [3, 4])
    _said(ax.get_title(), "title")
    _said(ax.get_ylabel(), "label on the vertical axis")
    _close()

def test_new_data():
    """Other months and orders, different at every test run."""
    r = _random.Random(SEED)
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"][:r.randint(3, 6)]
    _look(months, [r.randint(50, 200) for _ in months], [r.randint(201, 400) for _ in months])
    _close()`),
      wrong: [
        but(S.two, ["    ax.legend()\n", ""]),
        but(S.two, ['label="2025"', 'label="2026"'], ['now, label="2026"', 'now, label="2025"']),
        but(S.two, ["ax.plot(months, now, ", 'ax.twinx().plot(months, now, color="red", ']),
        but(S.two, ['label="2025"', 'color="blue", label="2025"'], ['label="2026"', 'color="blue", label="2026"']),
      ],
      hints: [
        "Call ax.plot twice on the same ax: matplotlib gives each line its own colour.",
        "Give the name when you draw: ax.plot(months, before, label=\"2025\").",
        "Nothing shows until you call ax.legend(), after the two lines.",
      ],
      docs: [["label=… and ax.legend()", "The label is the name of the line; legend() shows the names."], ["Two vertical axes", "A second axis (twinx) can make any two lines cross or follow each other. Avoid it: use two charts."]],
      takeaway: "To compare, use the same axes and the same scale, and name each line.",
    }),
    step({
      id: "py9.chart-relation",
      title: "Do they go together?",
      goal: "Show two numbers for each day, without inventing a path between them.",
      instructions: [
        "For each day, you have the ad spend and the number of orders. Do days with more spend have more orders?",
        "The start code draws a line. It jumps from one day to another, back and forth, and shows nothing.",
        "Make draw_relation(spend, orders) draw one point per day: spend from left to right, orders from bottom to top. Label both axes; the spend is in €. Add a title.",
      ],
      starter: S.scatter.replace(/    ax\.scatter[\s\S]*?"Orders"\)\n/, "    ax.plot(spend, orders)\n"),
      solution: S.scatter,
      tests: tests(`
def _look(spend, orders):
    ax = _ax(draw_relation(list(spend), list(orders)))
    for line in ax.lines:
        assert str(line.get_linestyle()) in ("None", "", " ", "none"), "A line still joins the points. Use ax.scatter."
    points = [(float(x), float(y)) for c in ax.collections for x, y in c.get_offsets()]
    points += [(float(x), float(y)) for l in ax.lines for x, y in zip(l.get_xdata(), l.get_ydata())]
    want = sorted((float(x), float(y)) for x, y in zip(spend, orders))
    assert len(points) == len(want), f"{len(want)} points are expected. Yours has {len(points)}."
    assert sorted(points) != sorted((y, x) for x, y in want), "The two axes are exchanged: spend goes from left to right."
    _expect(sorted(points), want, "Your points")
    return ax

def test_points():
    """One point per day, and no line between them."""
    _look([50, 120, 80, 200, 160, 30], [6, 11, 9, 15, 16, 5])
    _close()

def test_words():
    """A title, a label on each axis, and € for the spend."""
    ax = _look([50, 120], [6, 11])
    _said(ax.get_title(), "title")
    label = _said(ax.get_xlabel(), "label on the horizontal axis")
    _said(ax.get_ylabel(), "label on the vertical axis")
    assert "€" in label or "eur" in label.lower(), f"The unit € is missing in the label: {label!r}."
    _close()

def test_new_data():
    """Other days, different at every test run."""
    r = _random.Random(SEED)
    spend = [r.randint(20, 300) for _ in range(15)]
    _look(spend, [round(s * 0.07) + r.randint(-3, 3) for s in spend])
    _close()`),
      wrong: [
        but(S.scatter, ["ax.scatter(spend, orders)", "ax.plot(sorted(spend), sorted(orders))"]),
        but(S.scatter, ["ax.scatter(spend, orders)", "ax.scatter(orders, spend)"]),
        but(S.scatter, ["ax.scatter(spend, orders)", "ax.scatter(sorted(spend), sorted(orders))"]),
        but(S.scatter, ['    ax.set_xlabel("Ad spend (€)")\n', ""]),
      ],
      hints: [
        "A line says “this comes after that”. Here the days have no order on the horizontal axis: draw points.",
        "ax.scatter(spend, orders) draws one point per day.",
        "Keep the two lists as they are. If you sort them separately, each day gets the orders of another one.",
      ],
      docs: [["ax.scatter(x, y)", "One point for each pair."], ["ax.set_xlabel(text)", "The label of the horizontal axis, as set_ylabel for the vertical one."], ["What it proves", "Points that rise together show a relation. Not a cause: before Christmas, both the ads and the orders go up."]],
      takeaway: "One point per case shows a relation. It does not say what causes it.",
    }),
    step({
      id: "py9.chart-repair",
      kind: "debug",
      title: "Repair: the chart that shouts",
      goal: "Find how a true number gives a false impression, and correct the chart.",
      instructions: [
        "Satisfied customers went from 91% to 94% in two years. On the chart, 2026 looks four times as high as 2024.",
        "The numbers are right. Run the code and look at the vertical axis: it starts at 90.",
        "Repair draw_satisfaction(years, scores): the axis must start at 0. These are percentages, so let it end at 100. The title must say what is drawn, without “boom”.",
      ],
      starter: but(S.zero, ["ax.set_ylim(0, 100)", "ax.set_ylim(90, max(scores) + 0.5)"], ['"Satisfied customers, by year"', '"Customer satisfaction: the BOOM!"']),
      solution: S.zero,
      tests: tests(`
def _look(years, scores):
    ax = _ax(draw_satisfaction(list(years), list(scores)))
    _expect([round(float(b.get_height() + b.get_y()), 2) for b in _bars(ax)], [float(s) for s in scores], "Your bars")
    low, high = ax.get_ylim()
    assert low == 0, f"The axis starts at {low:g}, not at 0."
    assert high >= max(scores), f"The axis ends at {high:g}: the bars are cut."
    return ax, high

def test_from_zero():
    """The axis goes from 0 to 100, and the bars keep their numbers."""
    _, high = _look(["2024", "2025", "2026"], [91, 92, 94])
    assert 100 <= high <= 110, f"The axis must end at 100. Yours ends at {high:g}."
    _close()

def test_title():
    """The title says what is drawn, and does not shout."""
    ax, _ = _look(["2025", "2026"], [80, 81])
    title = _said(ax.get_title(), "title")
    assert "boom" not in title.lower() and "!" not in title, f"The title still shouts: {title!r}."
    _close()

def test_new_data():
    """Other years and scores, low ones too, different at every test run."""
    r = _random.Random(SEED)
    _look(["A", "B", "C", "D"], [r.randint(5, 40), r.randint(50, 100), r.randint(1, 99), r.randint(90, 99)])
    _close()`),
      wrong: [
        but(S.zero, ["ax.set_ylim(0, 100)", "ax.set_ylim(50, 100)"]),
        but(S.zero, ["ax.bar(years, scores)", "ax.bar(years, [s - 90 for s in scores])"]),
        but(S.zero, ["ax.set_ylim(0, 100)", "ax.set_ylim(0, 60)"]),
        but(S.zero, ['"Satisfied customers, by year"', '"BOOM"']),
      ],
      hints: [
        "A bar is read by its length. If the axis starts at 90, the bar for 91 measures 1 and the bar for 94 measures 4.",
        "ax.set_ylim(0, 100) sets the two ends of the vertical axis.",
        "For the title, name the thing: “Satisfied customers, by year”.",
      ],
      docs: [["Zero for bars", "Always. A line chart may start elsewhere, since it is read by its slope: then say so."], ["A small change can matter", "If 3 points matter, write it in a sentence. Do not stretch the axis."]],
      takeaway: "A cut axis turns three points into a triumph. Check the axis before you believe the bars.",
      objectives: { test_from_zero: "python.charts-with-matplotlib.interpret" },
    }),
    step({
      id: "py9.chart-message",
      title: "One chart, one message",
      concepts: ["charts-with-matplotlib", "string-formatting"],
      goal: "Lead the eye to what matters, and say it in the title.",
      instructions: [
        "Your manager has ten seconds. You want to say one thing: tables come back too often.",
        "Write draw_one(names, returns, name): a bar chart where the bar called name has its own colour, and all the others share another one.",
        "The title gives the message with the number: the name, and its share of all the returns, rounded to a whole percentage. For example: Tables: 60% of all returns.",
      ],
      starter: S.highlight.replace(/    colors = [^\n]*\n/, "").replace(", color=colors", "").replace(/    share = [^\n]*\n[^\n]*\n/, '    ax.set_title("Returns")\n'),
      solution: S.highlight,
      tests: tests(`
def _look(names, returns, name):
    from matplotlib.colors import to_rgba
    ax = _ax(draw_one(list(names), list(returns), name))
    bars = _bars(ax)
    _expect([round(float(b.get_height()), 2) for b in bars], [float(n) for n in returns], "Your bars")
    colors = dict(zip(names, [to_rgba(b.get_facecolor()) for b in bars]))
    mine = colors.pop(name)
    assert len(set(colors.values())) == 1, "All the other bars must share one colour."
    assert mine not in colors.values(), f"The bar {name} has the same colour as the others."
    title = _said(ax.get_title(), "title")
    share = round(returns[list(names).index(name)] / sum(returns) * 100)
    assert name in title, f"The title does not name {name}: {title!r}."
    import re
    found = re.findall(r"(\\d+(?:[.,]\\d+)?)\\s?%", title)
    assert found == [str(share)], f"The title must give {share}%. Yours: {title!r}."

def test_tables():
    """Tables stand out, and the title says 60%."""
    _look(["Lamps", "Tables", "Shelves", "Boxes"], [12, 45, 8, 10], "Tables")
    _close()

def test_another_bar():
    """Another name gets the colour and the title, even if its bar is not the highest."""
    _look(["Lamps", "Tables", "Shelves", "Boxes"], [12, 45, 8, 10], "Lamps")
    _close()

def test_new_data():
    """Other products, different at every test run."""
    r = _random.Random(SEED)
    names = r.sample(["Lamps", "Tables", "Shelves", "Boxes", "Desks", "Chairs"], 5)
    values = [r.randint(3, 60) for _ in names]
    while (values[2] * 200) % sum(values) == 0:
        values[0] += 1
    _look(names, values, names[2])
    _close()`),
      wrong: [
        but(S.highlight, ["if n == name", 'if n == "Tables"']),
        but(S.highlight, [", color=colors", ""]),
        but(S.highlight, ["returns[names.index(name)]", "max(returns)"]),
        but(S.highlight, ["{share}% of all returns", "too many returns"]),
      ],
      hints: [
        "ax.bar accepts a list of colours, one per bar: color=colors.",
        "colors = [\"firebrick\" if n == name else \"lightgrey\" for n in names].",
        "names.index(name) gives the position of the bar. The share is returns[position] / sum(returns) * 100, rounded; then an f-string for the title.",
      ],
      docs: [["color=", "One colour for all, or a list with one per bar. Names such as \"steelblue\" or codes such as \"#3b6ea5\"."], ["Not colour alone", "Some readers do not see the difference between two colours. The title says it too."]],
      takeaway: "Decide what you want to say. Colour points at it, and the title says it.",
      objectives: { test_another_bar: "python.string-formatting.write" },
    }),
    {
      id: "py9.chart-choice",
      version: 1,
      kind: "questions",
      title: "Which chart for which question?",
      mobile: ["py-data-1"],
      concepts: ["charts-with-matplotlib"],
      goal: "Choose a chart from the question, and read one without being fooled.",
      instructions: ["Think of what the reader must see. Nothing runs here."],
      code: `Data you have at Harbor & Pine:
  A  visits per day, over two years
  B  returns per product, 12 products
  C  delivery time and rating, for each of 400 orders
  D  share of 3 payment methods`,
      questions: [
        { id: "q_time", prompt: "Data A: is there a season? What do you draw?", options: ["A line, with the days from left to right", "730 bars, the highest first", "A table with all the days, so that nothing is lost", "One point per day, visits against weekday number"], answer: 0, explain: "A line shows how things move in time. Sorting the days by size would destroy the season.", skill: "python.charts-with-matplotlib.interpret" },
        { id: "q_rank", prompt: "Data B: which products come back most? What do you draw?", options: ["A line that joins the 12 products", "A pie with 12 slices and 12 colours, plus a legend", "Horizontal bars, the largest at the top", "Bars in the order of the product numbers"], answer: 2, explain: "Lengths side by side are easy to compare, and the order gives the answer. A line between products means nothing.", skill: "python.charts-with-matplotlib.interpret" },
        { id: "q_relation", prompt: "Data C: do late orders get worse ratings? What do you draw?", options: ["Two bars: the average time and the average rating", "One point per order: time and rating", "A line in the order of the order numbers", "The ratings only, sorted from 1 to 5 to make them clear"], answer: 1, explain: "Only pairs show a relation. Two averages cannot say whether the same orders are late and badly rated.", skill: "python.charts-with-matplotlib.interpret" },
        { id: "q_axis", prompt: "A supplier shows bars: 2025 is twice as high as 2024. The axis goes from 980 to 1,020. What happened?", options: ["Sales doubled", "Sales fell", "Nobody can know anything from this chart", "Sales rose a little, by 1 or 2%"], answer: 3, explain: "For example, from 1,000 to 1,020: above the cut, the bars measure 20 and 40, but the change is 2%.", skill: "python.charts-with-matplotlib.interpret" },
        { id: "q_none", prompt: "Data D: cards 70%, transfers 25%, cash 5%. What serves the reader best?", options: ["A 3D pie, which is nicer to look at", "Three charts, one per method", "One sentence with the three numbers, or three bars", "A line from cards to cash"], answer: 2, explain: "Three numbers do not always need a picture. 3D makes the slice in front look larger than it is.", skill: "python.charts-with-matplotlib.interpret" },
      ],
      hints: ["Time, ranking, relation: each has its own chart.", "Look at where the axis starts.", "Ask what is lost if there is no chart."],
      docs: [["In short", "Time: a line. Ranking: sorted bars. Relation: points. Two or three numbers: a sentence."]],
      takeaway: "Start from the question. The chart follows.",
    },
  ],
};
