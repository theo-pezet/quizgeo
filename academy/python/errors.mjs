// Explains a Python traceback in plain English: where (the line of the
// learner's code), what, and the usual fix. The full traceback stays visible.
// Each explanation names the mobile units that teach the error.
import { workspaceSlip } from "./workspace-slips.mjs";
import { borrowedName } from "./borrowed-names.mjs";
import { chartSlip } from "./chart-slips.mjs";
import { librarySlip } from "./library-slips.mjs";
import { oneSlip, sqlSlip } from "./sql-slips.mjs";

const E = {
  SyntaxError: ["Python could not read this line: something is missing or misplaced.", "Look for a missing colon after if / for / def, an unclosed bracket or quote, or = used instead of ==.", ["py-err-1", "py-7"]],
  IndentationError: ["The indentation (spaces at the start of lines) does not match the structure.", "Lines inside an if, a loop or a function are indented by 4 spaces; lines at the same level line up exactly.", ["py-err-1"]],
  NameError: ["A name is used that Python does not know (yet).", "Check the spelling and capitals, and that the variable or function is defined above the line that uses it.", ["py-err-1", "py-7"]],
  TypeError: ["An operation got a value of the wrong type.", "Print the values and their type(): text read from a file is a str until you convert it with int() or float().", ["py-err-2", "py-7"]],
  ValueError: ["The type is right but the value is not usable here.", "Print the value first: it may be empty, or hold spaces, commas or letters where a number is expected.", ["py-err-2", "py-7"]],
  ZeroDivisionError: ["A division by zero happened.", "Guard the division: decide what the result should be when the denominator is 0 (often 0 or None) and test for it first.", ["py-err-2", "py-7"]],
  KeyError: ["A dictionary was asked for a key it does not contain.", "Check the exact key (spelling, case). Use d.get(key, default) when the key may be missing.", ["py-err-2", "py-7"]],
  IndexError: ["A list position does not exist.", "Positions start at 0 and the last one is len(list) - 1. An empty list has no position 0.", ["py-err-2", "py-7"]],
  AttributeError: ["The value has no attribute or method with this name.", "Check the spelling, and the type: a list has .append(), a str has .upper(); None has nothing (a function returned nothing?).", ["py-err-2"]],
  UnboundLocalError: ["A variable is used inside a function before it gets a value there.", "Give it a value at the start of the function, or pass it as a parameter.", ["py-err-2"]],
  RecursionError: ["A function called itself too many times.", "Make sure the recursion has a stopping case, or use a loop.", ["py-err-2"]],
  FileNotFoundError: ["The file does not exist at this path.", "Files of the exercise are in /data (for example /data/urls.csv). Check the name and extension.", ["py-err-3", "py-13"]],
  ModuleNotFoundError: ["This module cannot be imported here.", "Check its spelling. The workspace offers Python's own modules, and only the packages an exercise uses: others cannot be installed.", ["py-err-3"]],
  AssertionError: ["An assert in your code failed.", "The condition after assert was False: print the values it checks.", ["py-pratiques-1", "py-test-1"]],
  NotImplementedError: ["Python reached a function that is still to write: this is where the work starts, not a fault.", "Open the file where it stopped and write the body of that function. Replace the line raise NotImplementedError with your code.", ["py-err-1"]],
  MemoryError: ["The program used too much memory.", "Look for a list that grows without end.", ["py-err-2"]],
  KeyboardInterrupt: ["The program was stopped (Stop button or time limit).", "If it was not on purpose, look for a loop whose condition never becomes False.", ["py-start-4"]],
};

// What happened, for errors met less often.
const WHAT = {
  JSONDecodeError: "This text could not be read as JSON.",
  OperationalError: "The database refused this SQL.",
  ProgrammingError: "The database refused this call.",
  StatisticsError: "The statistic cannot be calculated on these values.",
  DateParseError: "A text could not be read as a date.",
  PatternError: "The search pattern could not be read.",
  TabError: "The indentation mixes two kinds of spaces.",
  ImportError: "The module exists, but not the name you asked for.",
  EOFError: "The program waited for text that never came.",
  StopIteration: "There was nothing left to read.",
  UnsupportedOperation: "The file is not open for this use.",
  AxisError: "This direction does not exist in the array.",
  _UFuncOutputCastingError: "The result does not fit in this array.",
};
const CONVERT = "Text and numbers were mixed in one operation. Convert the text with int() or float(), or the number with str() / an f-string, depending on what you want.";
const TWO_TESTS = "This compares a whole column (or array), so there are many answers, not one. To combine two conditions, write & or |, each condition in its own brackets: (a > 1) & (b < 5). To test all of it, add .any() or .all().";
const KINDS = { list: "a list", str: "a text", dict: "a dictionary", tuple: "a tuple", int: "a number", float: "a number", set: "a set" };
const said = (type) => KINDS[type] ?? `a ${type}`;

// Names that a learner forgets to import, and where they live.
const IMPORTS = { Path: "pathlib", urlencode: "urllib.parse", quote: "urllib.parse", urlsplit: "urllib.parse", HTMLParser: "html.parser", Counter: "collections", defaultdict: "collections", timedelta: "datetime" };

// The advice for one exact message: [error type, message, advice]. First match
// wins. The messages are those of the workspace's Python (3.14), pandas, NumPy
// and SQLite; `code` is the learner's line that failed.
const RULES = [
  // One value where Python expected another shape
  ["ValueError", /too many values to unpack/, "There are more values on the right than names on the left. Print the value first, then write one name for each part."],
  ["ValueError", /not enough values to unpack/, "There are fewer values on the right than names on the left. Print the value first: a separator may be missing in the text."],
  ["TypeError", /'(?:int|float)' object is not iterable/, (m, code) => (/\bin\s+len\(/.test(code) ? "len() gives one number. To read every item, write “for item in values”. For the positions, write range(len(values))." : /\bfor\b/.test(code) ? "A number cannot be repeated by itself. To repeat 5 times, write range(5)." : "A list was expected here, and this is one number.")],
  ["TypeError", /'NoneType' object is not subscriptable/, "The value before [ ] is None. Either the data holds nothing here (null in JSON), or a function has no return. Print it, then decide what to do with None."],
  ["TypeError", /'(zip|map|filter|generator|dict_keys|dict_values|dict_items|set)' object is not subscriptable/, (m) => (m[1] === "set" ? "A set has no order, so no first item. Make a list: sorted(values)." : "This can be read with a for loop, but not by position. Make a list first: list(…)[0].")],
  ["TypeError", /'(int|float)' object is not subscriptable/, "Square brackets [ ] read an item of a list, a text or a dictionary. This value is one number."],
  ["TypeError", /'(?:function|builtin_function_or_method|method|type)' object is not subscriptable/, "A function is called with ( ), not with [ ]."],
  ["TypeError", /^string indices must be integers/, "This value is a text, so [ ] needs a position. If you wanted a column or a key, you have one text and not the whole row: print it to see."],
  ["TypeError", /^list indices must be integers or slices, not str/, "This is a list: take one item first, with a position or a for loop, then its key. For example rows[0][\"name\"]."],
  ["TypeError", /^list indices must be integers or slices, not float/, "A position is a whole number. Dividing with / gives a decimal: use // instead."],
  ["TypeError", /'float' object cannot be interpreted as an integer/, "A whole number is needed here. Dividing with / gives a decimal: use //, int() or round()."],
  ["TypeError", /'str' object cannot be interpreted as an integer/, (m, code) => (/\bdate/.test(code) ? "date() takes three numbers: date(2024, 1, 31). To read a text, use date.fromisoformat(\"2024-01-31\")." : "A whole number is needed here, and this is a text. Convert it with int().")],
  ["TypeError", /object of type '(?:int|float)' has no len\(\)/, "len() counts the items of a list or the characters of a text. A number has no length."],
  ["TypeError", /unhashable type: '(\w+)'/, (m) => `A dictionary key (or an item of a set) cannot be ${said(m[1])}. Use a text, a number or a tuple.`],
  ["TypeError", /can't multiply sequence by non-int of type 'str'/, "Both values are texts. Convert them with int() or float() before you multiply."],
  ["TypeError", /can't multiply sequence by non-int of type 'float'/, "One value is a text or a list, not a number. Convert the text with float() before you multiply. For a list, make an array: np.array(values) * 1.2."],
  ["TypeError", /'str' object does not support item assignment/, "A text cannot be changed in place. Build a new one, for example with .replace()."],
  ["TypeError", /'tuple' object does not support item assignment/, "A tuple ( ) cannot be changed. Use a list [ ] if its items must change."],
  ["TypeError", /^'[<>]=?' not supported between instances of 'list' and '(?:int|float)'|^'[<>]=?' not supported between instances of '(?:int|float)' and 'list'/, "A list is compared with one number. Compare each item, in a for loop: [x >= 3 for x in values]."],
  ["TypeError", /^must be real number, not (list|str|NoneType)/, (m) => (m[1] === "list" ? "This function takes one number, and it got a list. Call it for each item, in a for loop." : m[1] === "str" ? "This function takes a number, and it got a text. Convert it with float()." : "This function takes a number, and it got None: the value is missing, or a function has no return.")],
  ["TypeError", /^cannot unpack non-iterable (?:int|float) object/, "There are several names on the left and one number on the right. Look at what the function returns: it may need “return a, b”."],
  ["TypeError", /^type NoneType doesn't define __round__/, "round() got None: the value is missing, or a function has no return. Test for None before you round."],
  ["TypeError", /^([A-Z]\w*)\(\) takes no arguments$/, (m, code, stderr, source) => (/\bdataclass\b/.test(source ?? "") ? `The class ${m[1]} has no __init__. Write @dataclass on the line just above class ${m[1]}.` : `The class ${m[1]} has no __init__, so it accepts no value. Write def __init__(self, …) in it, with two _ on each side.`)],
  ["TypeError", /^\w+\.(\w+)\(\) takes (\d+) positional arguments? but (\d+) (?:was|were) given/, (m) => (Number(m[3]) === Number(m[2]) + 1 ? `Python gives a method the object itself first. Look for a missing self: def ${m[1]}(self${m[2] === "0" ? "" : ", …"}). If it is there, the call has one value too many.` : null)],
  ["TypeError", /got an unexpected keyword argument '(\w+)'/, (m) => `This function has no parameter named ${m[1]}. Check its name in the def line, or in the documentation.`],
  ["TypeError", /^sequence item \d+: expected str instance/, "join() needs texts. Convert each value first: \", \".join(str(x) for x in values)."],
  ["TypeError", /^can only join an iterable/, "join() takes a list of texts, not one value."],
  ["TypeError", /'<' not supported between instances of 'dict' and 'dict'/, "Python cannot order dictionaries. Say what to compare: sorted(rows, key=lambda row: row[\"amount\"])."],
  ["TypeError", /^write\(\) argument must be str/, "A file receives text. Convert the value with str() or an f-string."],
  ["TypeError", /Object of type (\w+) is not JSON serializable/, (m) => `JSON has no such type: ${m[1]}. Convert it first, for example with list(), str() or float().`],
  ["TypeError", /bad operand type for abs\(\): 'str'|^type str doesn't define __round__/, "This value is a text. Convert it with int() or float() first."],
  ["TypeError", /'datetime\.datetime' and 'datetime\.date'|can't compare datetime\.datetime to datetime\.date/, "One value has a time and the other has none. Make both the same: add .date() to the one with a time."],
  ["TypeError", /'(?:datetime\.\w+|str)' and '(?:datetime\.\w+|str)'/, (m) => (m[0].includes("datetime") ? "One of the two dates is still a text. Convert it with date.fromisoformat(\"2024-01-31\")." : null)],
  // Values that do not fit
  ["TypeError", /unsupported operand type\(s\) for [-*/%]+: 'str' and 'str'/, "Both values are texts. Convert them with int() or float() before the calculation."],
  ["TypeError", /^can only concatenate list/, "+ joins two lists. To add one item, write values.append(item)."],
  ["TypeError", /unsupported operand type\(s\) for [-+*/%]+: (?:'list' and '\w+'|'\w+' and 'list')/, "A calculation does not apply to a whole list. Use sum(values) or len(values), or a for loop for each item."],
  ["ValueError", /^invalid literal for int\(\) with base 10: '\s*'$/, "The text is empty. Decide what an empty cell means, and test for it before int()."],
  ["ValueError", /^could not convert string to float: (?:np\.str_\()?'(.*?)'/, (m) => (!m[1].trim() ? "The text is empty. Decide what an empty cell means, and test for it before float()." : /^-?\d{1,3}(?:(?: |\\xa0|\\u202f)\d{3})+(?:,\d*)?$/.test(m[1]) ? "The spaces cut the thousands. Remove them with .replace(): the sign can also be \\u00a0 or \\u202f. Then replace a decimal comma with a point." : /^\s*[\d\s.,]*,\d*\s*$/.test(m[1]) ? "float() reads 1200.50, not 1,200.50 nor 1200,50. Remove or replace the comma first, with .replace()." : /\d/.test(m[1]) ? "The text holds more than a number (a currency sign, a unit…). Remove the rest first, with .replace() or .strip()." : "This text is not a number. Look at the data: a header, a missing value or another column may have been read.")],
  ["ValueError", /math domain error|expected a (?:non-?negative|positive) input/, "This calculation does not exist for this number: no square root of a negative one, no logarithm of 0. Test the value first."],
  ["ValueError", /iterable argument is empty|empty sequence/, "The list is empty, so it has no smallest or largest value. Test for it first, or write max(values, default=0)."],
  ["StatisticsError", /at least/, "The list has too few values for this calculation. Test its length first."],
  ["ValueError", /is not in list|not in list$/, "This value is not in the list. Test with “if x in values” first."],
  ["ValueError", /^time data .* does not match format/, "The date is not written like the format. Compare the two sign by sign: %Y is 2024, %m is 01, %d is 31, and - is not /."],
  ["ValueError", /must be in (?:range )?\d+\.\.\d+/, "This date does not exist in the calendar. Check the order: year, month, day."],
  ["DateParseError", /./, "This text is not a date that pandas can read. Check the order of day and month (format=\"%d/%m/%Y\"), or write errors=\"coerce\" to get an empty date."],
  // Names, attributes, imports
  ["NameError", /^name '(\w+)' is not defined\. Did you forget to import/, (m) => `Add this line at the top of the file: import ${m[1]}`],
  ["NameError", /^name '(pd|np|plt)' is not defined/, (m) => `Add this line at the top of the file: import ${{ pd: "pandas as pd", np: "numpy as np", plt: "matplotlib.pyplot as plt" }[m[1]]}`],
  ["NameError", /^name '(exp|sqrt|log|floor|ceil|pi)' is not defined/, (m) => `${m[1]} is in the math module. Write import math at the top of the file, then math.${m[1]}.`],
  ["NameError", /^name '(\w+)' is not defined/, (m) => (Object.hasOwn(IMPORTS, m[1]) ? `Add this line at the top of the file: from ${IMPORTS[m[1]]} import ${m[1]}` : null)],
  ["NameError", /^name '(null|undefined)' is not defined/, "In Python, “no value” is written None."],
  ["AttributeError", /^'NoneType' object has no attribute '(?:group|groups|start|end|span)'/, "The pattern was not found in the text, so re gave None. Test the result with “if match:” before .group()."],
  ["AttributeError", /^'NoneType' object has no attribute '(?:get|keys|values|items|lower|upper|strip|split|replace)'/, "The value before the dot is None. Either the data holds nothing here (null in JSON), or a function has no return. Print it, then decide what to do with None."],
  ["AttributeError", /^'NoneType' object has no attribute/, "The value before the dot is None. Some methods change a list and give nothing back: write values.append(3) or values.sort() alone, without “x =”. Or a function of yours has no return."],
  ["AttributeError", /^'list' object has no attribute '(?:push|add)'/, "To add an item to a list, write .append()."],
  ["AttributeError", /^'list' object has no attribute '(\w+)'/, (m) => (/^(?:lower|upper|strip|split|replace|get|keys|items|values|startswith|endswith)$/.test(m[1]) ? `.${m[1]}() works on one item, not on the whole list. Use a for loop, or take one item with [0].` : null)],
  ["AttributeError", /^'dict' object has no attribute '(\w+)'/, (m) => (/^(?:append|add|push)$/.test(m[1]) ? "To add to a dictionary, give a value to a new key: d[\"name\"] = value." : `A key is read with brackets, not with a dot: d["${m[1]}"].`)],
  ["AttributeError", /^'(?:int|float)' object has no attribute/, "This value is a number, and this method works on texts or lists. Convert it with str() if you need a text."],
  ["AttributeError", /^'str' object has no attribute 'append'/, "A text has no .append(). Join texts with +, or start from a list [ ]."],
  ["AttributeError", /^'str' object has no attribute 'read'/, "json.load() takes an open file. For a text, use json.loads() with an s; for a path, open the file first."],
  ["AttributeError", /^Can only use \.dt accessor/, "This column is not made of dates yet. Convert it first: pd.to_datetime(df[\"day\"])."],
  ["AttributeError", /^Can only use \.str accessor/, "This column is not made of texts. Convert it first with .astype(str)."],
  ["ModuleNotFoundError", /could not be loaded here/, "Your import is right: the package did not arrive. Check the connection, then press Run again."],
  ["ModuleNotFoundError", /is not installed in this copy/, "Your import is right, but this copy of the workspace does not have the package. The message says how to add it."],
  ["ImportError", /^cannot import name '(\w+)' from '([\w.]+)'/, (m) => `${m[2]} has nothing named ${m[1]}. Check the spelling; if one of your own files is also called ${m[2]}.py, rename it.`],
  // Tables: pandas, NumPy, SQL
  ["ValueError", /truth value of (?:a|an) (?:Series|DataFrame|array)/, TWO_TESTS],
  ["TypeError", /unsupported operand type\(s\) for [&|]|Cannot perform 'r?(?:and|or)_'/, "Put each condition in its own brackets: (a > 1) & (b == \"x\"). Without them, Python does the & first."],
  ["KeyError", /^\('/, (m, code, stderr) => (/\/pandas\/|\bpd\.|\bdf\b/.test(stderr) ? "Several columns go in a list, inside the brackets: df[[\"order\", \"price\"]]." : null)],
  ["ValueError", /^Length of ascending \((\d+)\) != length of by \((\d+)\)/, (m) => `The two lists must go together: by has ${m[2]} column${m[2] === "1" ? "" : "s"} and ascending has ${m[1]} answer${m[1] === "1" ? "" : "s"}.`],
  ["TypeError", /^dtype '(?:str|object)' does not support operation '(\w+)'|^agg function failed/, "This calculation meets a column of texts. Choose the column of numbers first: df.groupby(\"channel\")[\"price\"].mean()."],
  ["MergeError", /^Merge keys are not unique/, "validate found a key that comes several times, so merge would repeat rows. Group that table first, to have one row per key."],
  ["IntCastingNaNError", /./, "An empty cell has no whole number. Choose what to do first: dropna(), or fillna(0) if an empty cell really means 0."],
  ["KeyError", /not in index/, "One of these columns does not exist. Print df.columns to see the exact names."],
  ["KeyError", /./, (m, code, stderr, source) => (/\/pandas\/|\bpd\.|\bdf\b/.test(stderr) ? "No column or row has this name. Print df.columns to see the exact names: capitals and spaces count." : fromCsv(m.input, stderr, code, source) ? (/delimiter\s*=/.test(source) && !/utf-8-sig/.test(source) ? "No column has this name. Print the row: if the first name starts with \\ufeff, open the file with encoding=\"utf-8-sig\"." : "No column has this name. Print the row: with a CSV file, the separator may be another one, such as ;") : null)],
  ["ValueError", /^Length of values \((\d+)\) does not match length of index \((\d+)\)/, (m) => `The new column has ${m[1]} values and the table has ${m[2]} rows. There must be one value for each row.`],
  ["ValueError", /^All arrays must be of the same length/, "Every column needs the same number of values. Count them with len()."],
  ["AttributeError", /^'\w+' object has no attribute '(?:rawdata|lasttag|convert_charrefs)'/, "Your class has its own __init__, so the parser was never started. Write super().__init__() as the first line in it."],
  ["AttributeError", /^'(?:DataFrame|Series)' object has no attribute '(\w+)'/, (m) => (m[1] === "sort" ? "To sort a table, write .sort_values(\"column\")." : `A table has no column and no method named ${m[1]}. Print df.columns to see the exact names.`)],
  ["TypeError", /^Cannot perform reduction|Could not convert .* to numeric/, "One column is made of texts. Choose the number columns first, or add numeric_only=True."],
  ["TypeError", /'(DataFrame|Series)' object is not callable/, "A column or a row is chosen with [ ], not with ( )."],
  ["IndexError", /positional indexer is out-of-bounds/, "The table has fewer rows than that. The first row is .iloc[0], the last one .iloc[-1]."],
  ["ValueError", /could not be broadcast|mismatch in its core dimension|shapes .* not aligned/, "The two arrays do not have matching sizes. Print the .shape of each one."],
  ["TypeError", /^Cannot interpret '\d+' as a data type/, "Give the size as one value, in its own brackets: np.zeros((2, 3))."],
  ["TypeError", /^array\(\) takes from/, "Put the values in one list: np.array([1, 2, 3])."],
  // Signs changed by a phone or a document: SQL takes them for letters.
  ["OperationalError", /^(?:no such column: [“”‘’„]|near "[^"]*[“”‘’„])/, "The quotes around this text are curly. SQL needs straight single quotes: 'Paris'."],
  ["OperationalError", /^near "[≥≤≠×÷]/, "SQL does not know this sign. Write >=, <=, <>, * or /."],
  ["OperationalError", /^near "[—–−]/, "This dash is too long: SQL needs -, and -- before a note."],
  ["OperationalError", /^near "[^"]*\u00a0/, "There is a special space in this query, often copied from a web page. Delete it and type a normal space."],
  ["OperationalError", /^near "(where|group|having|order|limit|join|left)": syntax error/i, (m) => `SQL did not expect ${m[1].toUpperCase()} here. The order is always SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT, and each word comes once. A comma left just before it gives the same error.`],
  ["OperationalError", /^near "(from)": syntax error/i, "Look just before FROM: a comma too many after the last column, a bracket left open, or a CASE without its END."],
  ["OperationalError", /^near "(select)": syntax error/i, "Look just before SELECT: a comma too many after the last step of WITH, or a query inside a query without its brackets."],
  ["OperationalError", /^near "[&|>=!]+": syntax error/, "SQL has its own signs: AND, OR, >=, <= and <>."],
  ["OperationalError", /^near "(.+?)": syntax error/, (m) => `SQL stopped at “${m[1]}”. The mistake is on this word or just before it: a wrong spelling (FORM for FROM), a missing comma, or a bracket left open.`],
  ["OperationalError", /^incomplete input/, "The SQL text ends too early: a bracket or a quote is still open, or the last condition has no end."],
  ["OperationalError", /^no such table: (\S+)/, (m) => `The database has no table ${m[1]}. Check its name, and that it is created before this line.`],
  ["OperationalError", /^no such column: (\w+)\.(\w+)/, (m) => `Either ${m[1]} is not in FROM or JOIN, or it has no column ${m[2]}. If the table has a short name in the query, use that name.`],
  ["OperationalError", /^no such column: (\S+)/, (m) => `No column is named ${m[1]}. Check its name; a text goes between single quotes: 'Paris'.`],
  ["OperationalError", /^ambiguous column name: (\S+)/, (m) => `Two tables have a column ${m[1]}. Say which one: sales.${m[1]}.`],
  ["OperationalError", /^aggregate functions are not allowed in the GROUP BY/, "Group by a column, not by a SUM or a COUNT. To keep some groups by their total, use HAVING."],
  ["OperationalError", /^(?:HAVING clause on a non-aggregate query|a GROUP BY clause is required before HAVING)/, "HAVING keeps groups, so it needs GROUP BY before it. To keep rows, use WHERE."],
  ["OperationalError", /^misuse of (?:aliased )?window function (\w+)/, (m) => `${m[1]} needs OVER ( … ), and it cannot be used in WHERE. To filter on it, name this query WITH step AS ( … ), then write SELECT … FROM step WHERE …`],
  ["OperationalError", /^no such function: (\w+)/i, (m) => `SQLite has no function ${m[1]}. Check the spelling. Other databases have other functions: for dates, use strftime here.`],
  ["OperationalError", /^wrong number of arguments to function (\w+)/i, (m) => `${m[1]} did not get the right number of values between its brackets.`],
  ["OperationalError", /^unrecognized token: "'/, "A text is not closed: add the missing single quote ' at its end."],
  ["OperationalError", /^SELECTs to the left and right of/, "The two SELECT must give the same number of columns."],
  ["OperationalError", /^sub-select returns \d+ columns/, "The query between brackets must give one column only."],
  ["ProgrammingError", /^You can only execute one statement at a time/, "Python runs one query at a time. Remove what follows the semicolon, or run it in a second call."],
  ["OperationalError", /^misuse of aggregate/, "SUM, COUNT or AVG cannot be in WHERE, which looks at one row at a time. Use HAVING, after GROUP BY. They cannot be inside one another either: compute the first one in WITH step AS ( … )."],
  ["ProgrammingError", /^Incorrect number of bindings supplied/, "Give one value for each ?, in a list or a tuple. For one value, keep the comma: (name,). A text alone counts as many letters."],
  // Files and data formats
  ["JSONDecodeError", /double quotes/, "JSON only accepts double quotes: {\"name\": 1}. Single quotes and a comma after the last item are refused."],
  ["JSONDecodeError", /^Expecting value: line 1 column 1 /, "There is no JSON here: the text is empty, or it is something else (a file path, a web page). Print it."],
  ["JSONDecodeError", /./, "This text is not valid JSON at the line and column given. Look for a missing comma, quote or bracket just before."],
  ["UnsupportedOperation", /not (readable|writable)/, (m) => (m[1] === "readable" ? "The file is open for writing. Open it with \"r\" to read it." : "The file is open for reading. Open it with \"w\" to write in it.")],
  ["EOFError", /./, "input() cannot ask a question here: nobody can type an answer. Give the value to a variable instead."],
  ["PatternError", /./, "This search pattern is not valid: a bracket is missing, or a sign such as ( . ? needs a \\ before it."],
  ["InvalidOperation", /./, "Decimal() received a text that is not a number, or a calculation that does not exist, such as 0 ÷ 0."],
  ["RuntimeError", /changed size during iteration/, "The dictionary (or set) changes while the loop reads it. Loop on a copy: for key in list(d)."],
  ["Exception", /./, "The code stopped on purpose, with raise. Its message, on the last line, says why."],
  ["StopIteration", /^/, "next() found nothing more to read. Give a value for this case: next(rows, None)."],
  // The structure of the code
  ["TabError", /./, "This file mixes tabs and spaces. Indent every line with spaces only, 4 for each level."],
  ["SyntaxError", /^Missing parentheses in call to '(\w+)'/, (m) => `Put what follows in brackets: ${m[1]}(…).`],
  ["SyntaxError", /./, (m, code) => (/^\s*else\s+if\b/.test(code) ? "In Python, “else if” is one word: elif." : null)],
  ["SyntaxError", /./, (m, code) => (/&&|\|\|/.test(code) ? "In Python, write and, or: not && and ||." : /\+\+|--\s*$/.test(code) ? "Python has no ++. Write count += 1." : null)],
  ["SyntaxError", /^'(return|yield)' outside function/, (m) => `${m[1]} only works inside a def. Check that this line is indented under it, or use print().`],
  ["SyntaxError", /^'(break|continue)' outside loop|^'continue' not properly/, "This word only works inside a for or while loop. Check the indentation."],
  ["SyntaxError", /^f-string/, "Something is wrong inside the { } of this f-string: a missing bracket, or nothing between them."],
  ["SyntaxError", /^expected 'else' after 'if' expression/, "An if written on one line needs its else: x = 10 if a > 2 else 0."],
  ["SyntaxError", /^cannot assign to (?:True|False|None)/, "True, False and None are words of Python. Choose another name for your variable."],
  ["SyntaxError", /^cannot assign to (?:expression|literal|function call|comparison|subscript|attribute|f-string)/, (m, code) => (/^\s*(?:if|elif|while)\b/.test(code) ? null : `The left of = must be one name, without spaces or -. To compare two values, write == (two signs).`)],
  ["SyntaxError", /./, (m, code) => {
    const word = code.match(/^\s*(class|for|if|in|is|from|import|def|return|pass|not|and|or|with|as|try|while|lambda|global|del)\s*=[^=]/)?.[1];
    return word ? `“${word}” is a word of Python and cannot be a name. Choose another one.` : null;
  }],
  ["SyntaxError", /./, (m, code) => (/^\s*(?:else|elif|except|finally)\b/.test(code) ? "This line must be lined up with the if, for or try it belongs to, and come right after its block." : null)],
  ["SyntaxError", /^invalid syntax$/, (m, code) => (/(?:[-+*/%=,]|\b(?:and|or|not|in))\s*$/.test(code) ? "The line stops too early: a value is missing at its end." : null)],
];

// Met in the first steps with arrays, dates, chance, patterns and tests. They
// are read before Python's “Did you mean”, which proposes count for round.
const FIRST = [
  // Arrays
  ["AttributeError", /^'(?:list|tuple)' object has no attribute '(?:mean|std|sum|round|shape|reshape|max|min|astype|T)'/, (m) => (/'(?:sum|max|min|round)'$/.test(m[0]) ? "A list has no such method. Write sum(values), max(values) or min(values), or round each item in a loop. With NumPy, make an array first: np.array(values)." : "This is a list, and only a NumPy array can do this. Make one first: np.array(values).")],
  ["AttributeError", /^'numpy\.ndarray' object has no attribute '(?:append|add|push)'/, "An array keeps its size. Add the item to a list first, then make the array: np.array(values)."],
  ["TypeError", /^only integer scalar arrays can be converted to a scalar index/, "A list cannot be read with an array between [ ]. Make an array first: np.array(values)[mask]."],
  ["TypeError", /^'numpy\.ndarray' object is not callable/, "The values of an array are read with [ ], not with ( )."],
  ["AxisError", /^axis (-?\d+) is out of bounds for array of dimension (\d+)/, (m) => (m[2] === "2" ? `There is no axis ${m[1]}. A table has two: axis=0 goes down the rows, axis=1 goes across the columns.` : `There is no axis ${m[1]}: this array has ${m[2]} dimension${m[2] === "1" ? ", so only axis=0" : "s"}. Print its .shape.`)],
  ["IndexError", /^index (-?\d+) is out of bounds for axis (\d+) with size (\d+)/, (m) => (m[3] === "0" ? "This array is empty: it has no value to read." : `Positions start at 0 and the last one is ${Number(m[3]) - 1}, or -1. There is no ${m[2] === "0" ? "row (or value)" : m[2] === "1" ? "column" : "position"} ${m[1]} here.`)],
  ["IndexError", /^too many indices for array: array is (\d+)-dimensional/, (m) => (m[1] === "1" ? "This array is a simple line of values, without rows and columns. Read it with one position only: values[0]." : "There are more positions between [ ] than dimensions. Print the .shape.")],
  ["IndexError", /^boolean index did not match/, "The mask and the array do not have the same length. Make the mask from the array you are reading: values[values > 10]."],
  ["ValueError", /^cannot reshape array of size (\d+)/, (m) => `The new shape must hold exactly ${m[1]} values: rows × columns = ${m[1]}. Write -1 for one of the two, and NumPy computes it.`],
  ["ValueError", /^setting an array element with a sequence/, "The rows do not all have the same length, so they do not make a table. Count the values of each row."],
  ["_UFuncOutputCastingError", /./, "This array holds whole numbers, and the result has decimals. Make a new array: values = values * 1.2, not values *= 1.2."],
  ["TypeError", /^The 'out' kwarg is necessary when using the string|^the resolved dtypes are not compatible|dtype\('<U\d+'\)/, "This array holds texts, not numbers. Convert it first: values.astype(float)."],
  // Dates
  ["ValueError", /^Invalid isoformat string/, "fromisoformat reads 2026-02-28: year, month, day, with 2 digits each and -. For another order, use datetime.strptime(text, \"%d/%m/%Y\")."],
  ["TypeError", /^unsupported operand type\(s\) for [-+]=?: 'datetime\.(?:date|datetime)' and '(?:int|float)'/, "Python does not know 30 of what. Write the unit: day + timedelta(days=30)."],
  ["TypeError", /'(?:datetime\.)?timedelta' and '(?:int|float)'|'(?:int|float)' and '(?:datetime\.)?timedelta'/, "One value is a duration, the other one a number. Take the number of days of the duration: (b - a).days."],
  ["TypeError", /^unsupported operand type\(s\) for -: 'str' and 'str'/, (m, code) => (/\d{4}-\d\d|date|day|deliver|order/i.test(code) ? "Both values are texts. For dates, convert them with date.fromisoformat() first. For numbers, use int() or float()." : null)],
  ["TypeError", /offset-naive and offset-aware/, "One moment has a time zone and the other has none. Give both a zone, for example datetime(2026, 1, 1, tzinfo=timezone.utc)."],
  ["TypeError", /^tzinfo argument must be/, "A time zone is expected, not a number of hours. Write timezone(timedelta(hours=1))."],
  ["TypeError", /^fromisoformat: argument must be str/, "This value is not a text. It may already be a date: print its type()."],
  ["TypeError", /unexpected keyword argument '(?:months?|years?)'/, "timedelta counts days, hours and weeks. Months and years do not all have the same length: build the date with date(year, month, day)."],
  ["ValueError", /^time data '[^']*%/, "The two values are in the wrong order. First the text to read, then the format: datetime.strptime(text, \"%d/%m/%Y\")."],
  ["ValueError", /^unconverted data remains: ?(.*)/, (m) => `The format ends before the text: “${m[1].trim()}” is left over. Add what is missing to the format, or cut the text.`],
  ["AttributeError", /^'datetime\.date' object has no attribute '(?:astimezone|hour|minute|second|tzinfo|timestamp)'/, "This is a day, without a time. Keep the full moment, a datetime, and take .date() from it at the end."],
  ["AttributeError", /^module 'datetime' has no attribute '(\w+)'/, () => "The module and the class have the same name. Write from datetime import date, datetime at the top, then date.fromisoformat(…)."],
  ["TypeError", /^'module' object is not callable/, (m, code) => (/\bdatetime\(/.test(code) ? "The module and the class have the same name. Write from datetime import datetime at the top, or datetime.datetime(…)." : /\brandom\(/.test(code) ? "random is the module. Call one of its functions: random.random()." : "This is a module: call one of its functions, with a dot: module.function().")],
  ["TypeError", /between instances of '(?:builtin_function_or_method|method|function)' and|between instances of '\w+' and '(?:builtin_function_or_method|method|function)'/, "One side is a function that was not called. Add ( ) after its name, for example day.weekday()."],
  ["TypeError", /^'(?:int|tuple)' object is not callable/, (m, code) => { const name = code.match(/\.(days|seconds|year|month|day|hour|minute|shape|size|ndim)\(/)?.[1]; return name ? `.${name} is a value, not a function. Remove the ( ) after it.` : null; }],
  // Chance
  ["IndexError", /^Cannot choose from an empty/, "The list is empty, so there is nothing to draw from it."],
  ["ValueError", /^Sample larger than population/, "sample never takes the same item twice, so it cannot take more items than the list has. choices(values, k=10) can take one again."],
  ["TypeError", /^(?:Random\.)?random\(\) takes no arguments/, "random() takes nothing: it gives a number between 0 and 1. To choose a seed, write rng = random.Random(7), then rng.random()."],
  ["TypeError", /'complex'/, "This is the square root of a negative number. Look at the calculation just before it: a difference may be the wrong way round."],
  ["TypeError", /^object of type 'NoneType' has no len\(\)/, "This value is None. Some methods change a list and give nothing back: write rng.shuffle(values) or values.sort() alone, without “x =”. Or a function of yours has no return."],
  // Patterns
  ["TypeError", /^'NoneType' object is not subscriptable/, (m, code) => (/\bre\.|\bmatch\b|\bfound\b/.test(code) ? "The pattern was not found in the text, so re gave None. Test the result with “if match:” before you read it." : /\.(?:sort|shuffle|append|reverse|extend)\(/.test(code) ? "This method changes the list and gives nothing back. Write it alone on its line, then use the list." : null)],
  ["TypeError", /^expected string or bytes-like object, got '(\w+)'/, (m) => (m[1] === "list" ? "The pattern is searched in one text, and this is a list. Use a for loop to look at each text." : m[1] === "NoneType" ? "The pattern is searched in a text, and this is None: the value is missing." : "The pattern is searched in a text, and this is a number. Convert it with str().")],
  ["TypeError", /^first argument must be string or compiled pattern/, "The pattern comes first, and it is a text: re.findall(r\"\\d+\", text)."],
  ["IndexError", /^no such group/, "The pattern has no group with this number or name. A group is a pair of ( ) in the pattern; the first one is number 1."],
  ["AttributeError", /^'list' object has no attribute '(?:group|groups)'/, "findall already gives the texts, in a list. Read them with [0] or a for loop: .group() is for search and fullmatch."],
  // Errors and tests
  ["SyntaxError", /^expected ':'/, (m, code) => (/^\s*else\s+if\b/.test(code) ? null : "Add a colon at the end of this line.")],
  ["SyntaxError", /^expected 'except' or 'finally' block/, "A try needs its except just after it. Write except ValueError: at the same level as try, then what to do."],
  ["TypeError", /^catching classes that do not inherit/, "After except, write the name of the error without quotes: except ValueError:"],
  ["ModuleNotFoundError", /^No module named 'pytest'/, "pytest is not available here, and you do not need it: write functions whose name starts with test_, with assert, and Academy runs them."],
  ["IndentationError", /^expected an indented block after function definition/, "The lines of a function start with 4 more spaces than its def. If it has no line yet, write pass."],
];

// The learner's own line that failed. The workspace shows it for a syntax error
// only: for the others it is read in the code that ran.
function failedLine(stderr, code = "") {
  const lines = stderr.split("\n");
  const at = lines.findLastIndex((l) => /File "main\.py", line \d+/.test(l));
  if (at < 0) return "";
  return /^ {4}/.test(lines[at + 1] ?? "") ? lines[at + 1] : (code.split("\n")[/line (\d+)/.exec(lines[at])[1] - 1] ?? "");
}

// Python often says only "invalid syntax". The line itself tells more.
const KEYWORDS = "and as assert break class continue def del elif else except finally for from global if import in is lambda not or pass raise return try while with yield".split(" ");
const CLOSES = { "(": ")", "[": "]", "{": "}" };
const count = (text, sign) => text.split(sign).length - 1;
function syntaxAdvice(message, code) {
  if (!code.trim()) return null;
  const bare = code.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""').replace(/#.*/, "");
  let m;
  const oddQuotes = /["']/.test(bare.replaceAll('""', ""));
  if (/^\s*(?:if|elif|else|for|while|def|class|try|with)\b.*\{\s*$/.test(bare) && /never closed|invalid syntax|expected ':'/.test(message)) return "Python has no { } around a block. End this line with a colon, and start the next lines with 4 spaces.";
  if (/^invalid character '[€£$%]'|^leading zeros/.test(message) && oddQuotes) return "A quote is missing on this line: part of a text is read as code.";
  if (/^leading zeros/.test(message)) return "A number cannot start with 0. Write 7, not 07. A decimal needs its dot: 0.25.";
  if ((m = /^closing parenthesis '(.)' does not match opening parenthesis '(.)'/.exec(message))) return `The ${m[2]} opened before it is still open. Add ${CLOSES[m[2]]} before this ${m[1]}, or remove the bracket that is too many.`;
  if (/^(?:invalid syntax|expected ':')/.test(message)) {
    if (/Maybe you meant '=='/.test(message)) return null;
    const first = /^\s*([A-Za-z]+)\b/.exec(bare)?.[1] ?? "";
    const words = (bare.match(/\.?\b[A-Za-z]+\b(?!\s*[(=.])/g) ?? []).filter((w) => w[0] !== "." && !KEYWORDS.includes(w));
    const capital = words.find((w) => KEYWORDS.includes(w.toLowerCase()));
    if (capital) return `Python writes ${capital.toLowerCase()} without a capital.`;
    if (/^\s*\w+\s+\S/.test(bare) && !KEYWORDS.includes(first)) {
      const near = KEYWORDS.find((k) => k.length > 2 && oneSlip(first, k));
      if (near) return `Did you mean ${near}?`;
    }
    if (/"[^"]*"\s+"[^"]*"\s*:/.test(code)) return "A comma is missing between two pairs: {\"a\": 1, \"b\": 2}.";
    for (const [opening, closing] of Object.entries(CLOSES)) if (count(bare, opening) > count(bare, closing) && !/[([{,]\s*$/.test(bare)) return `Count the ${opening} and the ${closing} on this line: one ${closing} is missing.`;
    if ((m = /(?:""|[)\]])([a-z]\w{2,})\s*\(/.exec(bare))) return `A dot is missing before ${m[1]}.`;
    if ((m = /^\s*for\s+(\w+)\s+(\w+)\s+in\b/.exec(bare))) return `Two names take a comma between them: for ${m[1]}, ${m[2]} in …`;
    if (/^\s*from\s+[\w.]+\s+(?!import\b)\w+/.test(bare)) return "Write from module import name: the word import is missing or misspelled.";
    if (/[\w)\]]\s+x\s+[\w(]/.test(bare)) return "To multiply, write * and not x.";
    if ((m = /^\s*(?:return|print\(|\w+\s*=)(?:.*?[^\w.])??\b([A-Za-z_]\w*)\s+([A-Za-z_]\w*)/.exec(bare)) && !KEYWORDS.includes(m[1]) && !KEYWORDS.includes(m[2])) return `${m[1]} and ${m[2]} follow each other. Add the missing comma, or the sign between them.`;
    if ((m = /(?:^|[^\w.])([A-Za-z_]\w*)\s+""/.exec(bare)) && !KEYWORDS.includes(m[1]) && !/^print$/.test(m[1])) return `${m[1]} and a text follow each other. Add the missing comma, or the sign between them.`;
    const unnamed = bare.replace(/([(,]\s*)\w+\s*=(?!=)/g, "$1"); // round(x, ndigits=2) is not a comparison
    if (!/forgot a comma/.test(message) && /\b(?:if|while|elif|assert|return|not|and|or)\b.*[^=!<>:+\-*/]=(?!=)/.test(unnamed)) return "To compare two values, write == (two signs). One = gives a value to a name.";
  }
  return null;
}

// The key is written on the line that failed, in a program that reads a CSV file.
// totals[row["channel"]] fails on a value of the file: its name is not a column.
const fromCsv = (message, stderr, code, source) => /DictReader/.test(stderr) || (/DictReader/.test(source) && /^'[^']+'$/.test(message) && new RegExp(`\\[\\s*["']${message.slice(1, -1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']\\s*\\]`).test(code));

function byRule({ type, message }, stderr, source) {
  const code = failedLine(stderr, source);
  const elsewhere = workspaceSlip(type, message, code, source);
  if (elsewhere) return elsewhere;
  if (type === "SyntaxError") {
    const text = syntaxAdvice(message, code);
    if (text) return text;
  }
  if (type === "OperationalError") {
    const text = sqlSlip(message, source);
    if (text) return text;
  }
  const slip = chartSlip(type, message, code, source) ?? librarySlip(type, message, code, source) ?? borrowedName(type, message, code, source);
  if (slip) return slip;
  // losersappend for losers.append
  const glued = type === "NameError" && /^name '\w+?((?:append|items|values|keys|get|split|strip|lower|upper|replace|join|sort|format|startswith|endswith|execute|fetchall|setdefault))' is not defined/.exec(message);
  const instead = /Did you mean: '(\w+)'/.exec(message)?.[1];
  if (glued && !/'\w*from(?:iso)?(?:format|keys)'/.test(message) && !/'\w+isoformat'/.test(message) && (!instead || message.includes(`'${instead}${glued[1]}'`))) {
    const [whole] = /'\w+'/.exec(message), start = whole.slice(1, -1 - glued[1].length);
    if (new RegExp(`\\b${start}${glued[1]}\\s*\\(`).test(code)) return `A dot is missing: ${start}.${glued[1]}(…)`;
  }
  if (!/^\s*raise\b/.test(code))
    for (const [kind, pattern, advice] of FIRST) {
      const m = kind === type && message.match(pattern);
      const text = m && (typeof advice === "string" ? advice : advice(m, code, stderr));
      if (text) return text;
    }
  // Python's own suggestion is better, except where pandas proposes any near name.
  const near = message.match(/Did you mean:? '([^']+)'/)?.[1];
  const asked = near && message.match(/^'(?:DataFrame|Series)' object has no attribute '(\w+)'/)?.[1];
  const alike = !asked || near.toLowerCase() === asked.toLowerCase() || near.replace(/s$/, "") === asked.replace(/s$/, "") || near[0] === asked[0];
  if (near && alike && !/^Can only use|^name '(?:pd|np|plt)'/.test(message)) return null;
  if (/^exceptions must derive from/.test(message)) return "raise needs an error, not a text: raise ValueError(\"why\").";
  if (/^\s*raise\b/.test(code) && !/^(?:Syntax|Indentation|Tab)Error$/.test(type)) return "This line stops the program on purpose, with raise. The message says why: look at the test just above it.";
  for (const [kind, pattern, advice] of RULES) {
    const m = kind === type && message.match(pattern);
    const text = m && (typeof advice === "string" ? advice : advice(m, code, stderr, source));
    if (text) return text;
  }
  return null;
}

// The usual fix for one exact message, or null when the message does not settle it.
function precise({ type, message }, stderr) {
  const near = message.match(/Did you mean:? '([^']+)'\?/);
  if (near && type === "TypeError" && /unexpected keyword argument/.test(message)) return `Did you mean ${near[1]}=? Spelling and capitals must match exactly.`;
  if (near && (type === "NameError" || type === "AttributeError" || type === "ImportError" || type === "ModuleNotFoundError"))
    return `Did you mean ${near[1]}? Spelling and capitals must match exactly.`;
  if (type === "TypeError" && /object is not callable/.test(message))
    return "Brackets ( ) right after a value call it like a function. Look for a missing * or comma, or a variable that has the name of a function.";
  if (type === "AttributeError" && /^'[A-Z]\w*' object has no attribute '\w+'$/.test(message) && !/^'(?:DataFrame|Series|NoneType|Path|PosixPath|Index|Timestamp|Connection|Cursor)'/.test(message)) {
    const name = message.match(/attribute '(\w+)'/)[1];
    if (/\bself\./.test(stderr)) return `This object has no ${name} yet. Create it in __init__: self.${name} = …`;
  }
  if (type === "TypeError" && /takes \d+ positional arguments? but \d+ (?:was|were) given/.test(message)) return "A function was called with more arguments than it has parameters.";
  if (type === "IndentationError") {
    if (/expected an indented block/.test(message)) return "The line after a colon (if, for, def…) must start with 4 more spaces.";
    if (/unexpected indent/.test(message)) return "This line starts with spaces it does not need. Remove them, or check the line above ends with a colon.";
    if (/unindent does not match/.test(message)) return "This line starts between two levels. Give it the same number of spaces as the line it goes with.";
  }
  if (type !== "SyntaxError") return null;
  if (/invalid character '[“”‘’«»]'/.test(message)) return "This quote mark is curly. Python needs straight ones: \" or '.";
  if (/invalid character '[÷×−–—]'/.test(message)) return "Python does not know this sign. Use / to divide, * to multiply and - to subtract.";
  if (/invalid character '[≠≤≥]'/.test(message)) return "Python does not know this sign. Write !=, <= or >=.";
  if (/invalid character '…'/.test(message)) return "This is one single character that looks like three dots. Python has no use for it here: write the missing code.";
  if (/^invalid character '[^\x00-\u024f]'/.test(message)) return "This sign can only stand inside a text or after a #. Look for a missing quote on this line, or on a line above.";
  if (/^invalid non-printable character/.test(message)) return "There is a special space on this line, often copied from a web page. Delete it and type a normal space.";
  const open = message.match(/^'([([{])' was never closed/);
  if (open) return `Add the missing ${{ "(": ")", "[": "]", "{": "}" }[open[1]]} on this line.`;
  if (/^unmatched '[)\]}]'/.test(message)) return "There is one closing bracket too many, or the opening one is missing.";
  if (/unterminated (?:triple-quoted )?f?-?string literal/.test(message)) return "A text is not closed: add the missing quote at its end.";
  if (/expected ':'/.test(message)) return "Add a colon at the end of this line.";
  if (/Maybe you meant '=='/.test(message)) return "To compare two values, write == (two signs). One = gives a value to a name.";
  if (/leading zeros/.test(message)) return "A number cannot start with 0. Write 7, not 07.";
  if (/invalid decimal literal/.test(message)) return "A name cannot start with a digit, and a number cannot touch letters.";
  if (/Perhaps you forgot a comma/.test(message)) return "Two values follow each other. Add the missing comma, or the sign between them.";
  const code = stderr.trimEnd().split("\n").at(-3) ?? "";
  if (/[\w)\]]\s+x\s+[\w(]/.test(code) && /invalid syntax/.test(message)) return "To multiply, write * and not x.";
  return null;
}

// Returns null when the text holds no recognisable Python error. `source` is
// the main.py that ran.
export function explain(stderr, source = "") {
  if (typeof stderr !== "string" || !stderr) return null;
  const lines = stderr.trimEnd().split("\n");
  let last = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(/^((?:[A-Za-z_][\w.]*)?(?:Error|Exception|Interrupt|StopIteration|InvalidOperation|UnsupportedOperation))(?::\s?(.*))?$/);
    if (m) {
      last = { type: m[1].split(".").pop(), message: (m[2] ?? "").trim() };
      break;
    }
  }
  if (!last) return null;
  const mainLines = [...stderr.matchAll(/File "main\.py", line (\d+)/g)].map((m) => Number(m[1]));
  const line = mainLines.length ? mainLines.at(-1) : null;
  // Where it stopped in the learner's own files: a library's path starts with another "/".
  const own = [...stderr.matchAll(/File "(?:\/project\/)?([^"/<][^"]*)", line (\d+)/g)].at(-1);
  const at = own ? { file: own[1], line: Number(own[2]) } : null;
  const known = E[last.type];
  let detail = known?.[1] ?? "Read the last line of the traceback: it names the error and the line.";
  // A few frequent, specific cases.
  if (last.type === "TypeError" && /can only concatenate str|unsupported operand type\(s\) for [+\-*/]+: '(int|float)' and 'str'|'str' and '(int|float)'/.test(last.message))
    detail = CONVERT;
  if (last.type === "TypeError" && /ellipsis/.test(last.message)) detail = "There is still a ... placeholder in your code: replace it with your own expression.";
  if (last.type === "TypeError" && /'NoneType'/.test(last.message)) detail = "A value is None: often a function that prints instead of returning. Add return.";
  if (last.type === "TypeError" && /missing \d+ required positional argument/.test(last.message)) {
    const names = last.message.match(/arguments?: (.+)$/)?.[1];
    detail = `A function was called with fewer arguments than it has parameters.${names ? ` Missing: ${names}.` : ""}`;
  }
  if (last.type === "ValueError" && /invalid literal for int\(\)/.test(last.message)) detail = "int() received text that is not a whole number (for example '12.5' or ' 12'). Use float() for decimals, and .strip() for spaces.";
  detail = byRule(last, stderr, source) ?? precise(last, stderr) ?? detail;
  return { type: last.type, message: last.message, line, at, what: known?.[0] ?? WHAT[last.type] ?? `Python raised ${last.type}.`, fix: detail, mobile: known?.[2] ?? [] };
}

// The advice for a check that failed on a Python error, or null. The message is
// the one of the harness: "KeyError: 'x' (line 4 of your code)". `code` is what
// the learner ran; without it, the advice relies on the message alone.
export function explainCheck(message, code = "") {
  const m = String(message).match(/^([A-Za-z_]\w*: ?[\s\S]*?)(?: \((?:line (\d+) of your code|([\w./-]+), line (\d+))\))?$/);
  if (!m || !/^(?:\w*(?:Error|Exception)|StopIteration|InvalidOperation|UnsupportedOperation):/.test(m[1])) return null;
  if (!m[2] && !m[3]) {
    // No line of the learner's: the check itself could not use the function.
    if (/^TypeError: .*(?:takes (?:from )?\d|missing \d|unexpected keyword argument)/.test(m[1])) return "The check could not call your function: its parameters changed. Take the def line of the start code again.";
    if (/^NameError: name '\w+' is not defined/.test(m[1])) return "The check looks for this name in your code. Keep the names of the start code.";
    return null;
  }
  const line = m[2] ? (code.split("\n")[m[2] - 1] ?? "") : "";
  const pandas = /^\s*(?:import|from) pandas\b/m.test(code) ? '  File "/pandas/"\n' : "";
  return explain(`  File "main.py", line ${m[2] ?? m[4]}\n    ${line.trim()}\n${pandas}${m[1].replace(/\s*\n[\s\S]*$/, "")}\n`, code)?.fix ?? null;
}

export const KNOWN_ERRORS = Object.keys(E);
