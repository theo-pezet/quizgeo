// A name that exists in JavaScript, in SQL, in a spreadsheet or in another
// Python type: items.length, text.toUpperCase(), math.max(…). The advice gives
// the Python way of writing it. Python itself proposes the nearest name it
// knows, or nothing: for math.min, “sin”.
const set = (words) => new Set(words.split(" "));
const LENGTH = set("length len size");
const HOLDS = set("includes include contains has has_key hasOwnProperty exists");
const FIRST = set("first head"), LAST = set("last tail end");
const LOOP = set("forEach foreach each");
const TEXT_ONLY = set("upper lower strip lstrip rstrip split replace startswith endswith title capitalize toUpperCase toLowerCase trim replaceAll splitlines isdigit substring substr charAt");
const DICT_ONLY = set("keys values items get entries setdefault");
const LIST_ONLY = set("append push add insert extend concat sort sorted reverse reversed pop shift unshift splice");

// Each function gets the wrong name and x, the value as written in the code.
const text = (name, x) => {
  const same = { toUpperCase: "upper", toUpper: "upper", toLowerCase: "lower", toLower: "lower", trim: "strip", ltrim: "lstrip", trimStart: "lstrip", rtrim: "rstrip", trimEnd: "rstrip", startsWith: "startswith", starts_with: "startswith", endsWith: "endswith", ends_with: "endswith", split_lines: "splitlines" }[name];
  if (same) return `In Python, it is ${x}.${same}(…).`.replace(/(upper|lower|strip|splitlines)\(…\)/, "$1()");
  if (/^(?:isNumeric|is_number|is_digit)$/.test(name)) return `In Python, it is ${x}.isdigit(). It says yes for whole numbers only.`;
  if (/^(?:exists|is_file|read_text|write_text|suffix|stem|parent)$/.test(name)) return `This path is a text. Write Path(${x}).${name}, with from pathlib import Path.`;
  if (/^(?:toString|to_string)$/.test(name)) return "This is already a text.";
  if (/^replace_?all$/i.test(name)) return `In Python, ${x}.replace("old", "new") already replaces all of them.`;
  if (/^(?:indexOf|index_of|search)$/.test(name)) return `In Python, it is ${x}.find("word"): it gives the position, or -1.`;
  if (/^(?:substring|substr|slice)$/.test(name)) return `Python takes a part of a text with brackets: ${x}[0:3] gives the first three characters.`;
  if (name === "charAt") return `Python takes one character with brackets: ${x}[0].`;
  if (/^(?:push|add|concat|insert)$/.test(name)) return `A text does not change. Join texts with +: ${x} + "more". To collect several values, start from a list [ ].`;
  if (/^reversed?$/.test(name)) return `A text is reversed with ${x}[::-1].`;
  if (/^(?:padStart|lpad)$/.test(name)) return `In Python, it is ${x}.rjust(5), or ${x}.zfill(5) to fill with zeros.`;
  if (/^(?:toFixed|round|abs|floor)$/.test(name)) return `This is a text, not a number, even if it looks like one. Convert it first: float(${x}).`;
  if (DICT_ONLY.has(name)) return "This is a text, not a dictionary. If you loop over a dictionary, you get its keys: loop over row.items() to have the values too. If it is JSON, json.loads() reads it.";
  if (/^(?:year|month|day|weekday|strftime|days)$/.test(name)) return `This date is still a text. Convert it first: date.fromisoformat(${x}).`;
  if (/^(?:is_?empty)$/i.test(name)) return `To know if a text is empty, write: if ${x} == "":`;
  return null;
};
const list = (name, x) => {
  if (/^(?:push|add|append_item|addItem)$/.test(name)) return `To add an item to a list, write ${x}.append(…).`;
  if (name === "concat" || name === "merge" || name === "addAll") return `Two lists are joined with +, or with ${x}.extend(other).`;
  if (/^(?:indexOf|findIndex|index_of)$/.test(name)) return `In Python, it is ${x}.index(…). It stops the program when the item is not there: test with “in” first.`;
  if (name === "join") return `In Python, the separator comes first: ", ".join(${x}). The items must be texts.`;
  if (/^(?:filter|find)$/.test(name)) return `Python writes this with a loop, or in brackets: [item for item in ${x} if item > 3].`;
  if (name === "map") return `Python writes this with a loop, or in brackets: [item * 2 for item in ${x}].`;
  if (name === "reduce") return `For a total, write sum(${x}). For anything else, use a loop.`;
  if (name === "sorted") return `Write sorted(${x}) for a new list, or ${x}.sort() to change this one.`;
  if (name === "reversed" || name === "toReversed") return `Write ${x}[::-1] for a new list, or ${x}.reverse() to change this one.`;
  if (/^(?:avg|average|mean)$/.test(name)) return `Write the average as sum(${x}) / len(${x}). With NumPy, make an array first: np.array(${x}).mean().`;
  if (/^(?:sum|min|max)$/.test(name)) return `In Python, the function comes first: ${name}(${x}).`;
  if (/^(?:unique|distinct)$/.test(name)) return `set(${x}) keeps each value once.`;
  if (name === "shift") return `In Python, it is ${x}.pop(0).`;
  if (name === "unshift") return `In Python, it is ${x}.insert(0, …).`;
  if (/^(?:slice|splice)$/.test(name)) return `Python takes a part of a list with brackets: ${x}[1:3].`;
  if (/^(?:delete|discard)$/.test(name)) return `Write ${x}.remove(value), or del ${x}[0] for a position.`;
  if (name === "shuffle") return `Write random.shuffle(${x}), with import random.`;
  if (name === "update") return `To add several items, write ${x}.extend(other). To change one, write ${x}[0] = value.`;
  if (/^is_?empty$/i.test(name)) return `To know if a list is empty, write: if not ${x}:`;
  return null;
};
const dict = (name, x) => {
  if (/^(?:append|push|add|insert|put|set)$/.test(name)) return `To add to a dictionary, give a value to a new key: ${x}["name"] = value.`;
  if (/^getOrDefault$/.test(name)) return `In Python, it is ${x}.get(key, 0): the second value is used when the key is missing.`;
  if (/^(?:entries|iteritems|map|filter)$/.test(name)) return `Go through a dictionary with: for key, value in ${x}.items():`;
  if (/^(?:delete|remove|discard)$/.test(name)) return `Remove a key with del ${x}["name"], or ${x}.pop("name").`;
  if (/^sort(?:ed)?$/.test(name)) return `sorted(${x}.items()) gives the pairs in the order of the keys.`;
  if (/^(?:sum|min|max)$/.test(name)) return `In Python, the function comes first: ${name}(${x}.values()).`;
  if (name === "merge") return `Write ${x}.update(other), or a new one with {**${x}, **other}.`;
  if (name === "clone") return `In Python, it is ${x}.copy().`;
  return null;
};
const many = (name, x, kind) => {
  if (kind === "tuple" && LIST_ONLY.has(name)) return `This is a tuple, written with ( ): it cannot change. Make a list first: list(${x}).`;
  if (kind === "set") {
    if (/^(?:append|push|insert)$/.test(name)) return `This is a set: write ${x}.add(…).`;
    if (/^(?:sort|sorted)$/.test(name)) return `A set has no order. sorted(${x}) gives a list in order.`;
    if (/^(?:sum|min|max)$/.test(name)) return `In Python, the function comes first: ${name}(${x}).`;
    if (/^(?:index|indexOf|get)$/.test(name)) return `A set has no positions. Make a list first: sorted(${x}).`;
  }
  if (kind === "tuple" && /^(?:indexOf|sum|min|max|join|avg|average|slice|unique)$/.test(name)) return list(name, x);
  return null;
};
const number = (name, x, kind) => {
  if (/^(?:toFixed|round|to_fixed)$/.test(name)) return `Write round(${x}, 2), or f"{${x}:.2f}" for a text with two decimals.`;
  if (/^(?:toString|to_string|str)$/.test(name)) return `In Python, it is str(${x}).`;
  if (name === "abs") return `In Python, the function comes first: abs(${x}).`;
  if (/^(?:floor|ceil|sqrt)$/.test(name)) return `Write math.${name}(${x}), with import math.`;
  if (/^(?:pow|power)$/.test(name)) return `A power is written with **: ${x} ** 2.`;
  if (LENGTH.has(name)) return `This is one number: it has no length. For its digits, write len(str(${x})).`;
  if (name === "format") return `Write f"{${x}:,.2f}".`;
  if (LIST_ONLY.has(name) || LOOP.has(name)) return `This is one ${kind === "int" ? "whole number" : "number"}, not a list. Look where ${x} gets its value.`;
  return null;
};
const module = (name, x) => {
  if (x === "math") {
    if (/^(?:min|max|sum|abs|round)$/.test(name)) return `${name}() needs no module. Write ${name}(…), without math.`;
    if (/^(?:random|rand|randint)$/.test(name)) return "Random numbers are in another module: import random, then random.randint(1, 6).";
    if (/^(?:average|avg|mean|median)$/.test(name)) return "This is in another module: import statistics, then statistics.mean(values).";
    if (name === "PI") return "In Python, it is math.pi, in small letters.";
  }
  if (x === "statistics") {
    if (/^(?:average|avg)$/.test(name)) return "In this module, the average is statistics.mean(values).";
    if (/^(?:std|stddev|stdDev|sd)$/.test(name)) return "In this module, it is statistics.stdev(values).";
    if (/^(?:min|max|sum|abs|round|sorted|len)$/.test(name)) return `${name}() needs no module. Write ${name}(…), without statistics.`;
    if (/^(?:count|counts)$/.test(name)) return "Write len(values) for how many there are, or values.count(x) for how many times x is there.";
  }
  if (x === "json") {
    if (/^(?:parse|decode|read|read_text|from_string)$/.test(name)) return "In Python, json.loads(text) reads a text, and json.load(file) reads an open file.";
    if (/^(?:stringify|encode|write|to_string)$/.test(name)) return "In Python, json.dumps(data) gives a text, and json.dump(data, file) writes in an open file.";
  }
  if (x === "random") {
    if (/^(?:rand|int|integer|randInt|random_int|randrange_int)$/.test(name)) return "Write random.randint(1, 6) for a whole number, or random.random() for one between 0 and 1.";
    if (/^(?:pick|select|get)$/.test(name)) return "To take one item, write random.choice(items).";
  }
  return null;
};
const file = (name, x) => {
  if (TEXT_ONLY.has(name) || name === "count" || name === "find") return `This is the open file, not its text. Read it first: ${x}.read().${name}(…).`;
  if (/^(?:append|add|push)$/.test(name)) return 'Write with .write("text\\n"). To add at the end of a file, open it with mode "a".';
  if (/^(?:json|parse|loads?)$/.test(name)) return `Write json.load(${x}).`;
  if (LENGTH.has(name)) return `This is the open file, not its text. Write len(${x}.read()).`;
  return null;
};
const span = (name, x) => {
  if (/^(?:day|total_days|in_days|as_days)$/.test(name)) return `This is a time between two dates: write ${x}.days.`;
  if (/^(?:hour|hours|minutes|minute|seconds_total)$/.test(name)) return `This is a time between two dates: write ${x}.total_seconds() / ${/^h/.test(name) ? 3600 : 60}.`;
  if (/^(?:month|months|year|years|weeks|week)$/.test(name)) return `This is a time between two dates: it only knows ${x}.days.`;
  return null;
};
const day = (name, x) => {
  if (/^(?:format|toString|to_string|toLocaleDateString)$/.test(name)) return `Write ${x}.strftime("%d/%m/%Y") to choose how it looks, or ${x}.isoformat() for 2026-01-31.`;
  if (/^(?:days|total_seconds)$/.test(name)) return "This is one date. A number of days comes from two dates: (end - start).days.";
  if (/^(?:getDay|dayofweek|day_of_week|week_day)$/.test(name)) return `Write ${x}.weekday(): Monday is 0.`;
  if (/^(?:getMonth|getFullYear|getDate|getYear|months|years)$/.test(name)) return `Write ${x}.year, ${x}.month or ${x}.day, without ( ).`;
  if (/^(?:day_name|month_name)$/.test(name)) return `Write ${x}.strftime("${name === "day_name" ? "%A" : "%B"}").`;
  return null;
};

const KINDS = { str: text, list, dict, tuple: many, set: many, frozenset: many, int: number, float: number, "_io.TextIOWrapper": file, TextIOWrapper: file, "datetime.timedelta": span, "datetime.date": day, "datetime.datetime": day, date: day, datetime: day };
const SIZED = set("str list dict tuple set frozenset Counter collections.defaultdict defaultdict collections.deque deque range dict_keys dict_values dict_items");

export function borrowedName(type, message, code, source = "") {
  if (type !== "AttributeError") return null;
  const m = /^(?:'([\w.]+)' object|module '(\w+)') has no attribute '(\w+)'/.exec(message);
  if (!m) return null;
  const [, kind, from, name] = m;
  if (from) return module(name, from);
  // row.count without ( ) is a key read with a dot; an older rule says so.
  const called = new RegExp(`\\.${name}\\s*\\(`).test(code);
  if (kind === "dict" && !called && name !== "length") return null;
  if (/^(?:list|tuple)$/.test(kind) && /^(?:mean|sum|min|max)$/.test(name) && /\bnumpy\b/.test(source)) return null;
  // items, row["tags"] or self.items: what stands before the wrong name.
  const before = new RegExp(`([A-Za-z_][\\w.]*(?:\\[[^\\][]*\\])?)\\.${name}\\b`).exec(code)?.[1] ?? "x";
  if (SIZED.has(kind)) {
    if (LENGTH.has(name) || (name === "count" && /^(?:dict|set)$/.test(kind))) return `In Python, the function comes first: len(${before}).`;
    if (HOLDS.has(name) && !(kind === "str" && name === "exists")) return `Python writes this with “in”: ${kind === "str" ? `"word" in ${before}` : kind === "dict" ? `"name" in ${before}` : `value in ${before}`}.`;
    if (LOOP.has(name)) return kind === "dict" ? `Python writes this with a loop: for key, value in ${before}.items():` : `Python writes this with a loop: for item in ${before}:`;
    if (/^(?:str|list|tuple)$/.test(kind) && FIRST.has(name)) return `The first one is ${before}[0].`;
    if (/^(?:str|list|tuple)$/.test(kind) && LAST.has(name)) return `The last one is ${before}[-1].`;
    if (kind !== "str" && /^(?:toString|to_string)$/.test(name)) return `In Python, it is str(${before}).`;
  }
  return Object.hasOwn(KINDS, kind) ? KINDS[kind](name, before, kind) : null;
}
