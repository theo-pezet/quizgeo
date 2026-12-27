// The advice shown for beginner mistakes, on messages from a real Python.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { explain, explainCheck } from "./errors.mjs";

const real = spawnSync("python3", ["-c", "import sys; print(sys.version_info >= (3, 12))"], { encoding: "utf8" }).stdout?.trim() === "True";
const run = (code) => {
  const made = spawnSync("python3", ["-I", "-c", "import sys, traceback\ntry:\n    exec(compile(sys.stdin.read(), 'main.py', 'exec'), {})\nexcept BaseException:\n    traceback.print_exc()"], { input: code, encoding: "utf8" });
  return made.stderr;
};

test("a common mistake gets its own advice", { skip: real ? false : "needs Python 3.12" }, () => {
  for (const [code, advice] of [
    ["clicks = 3\nprint(click)", "Did you mean clicks?"],
    ["Print(3)", "Did you mean print?"],
    ["[].apend(3)", "Did you mean append?"],
    ["print((1 + 2)", "Add the missing )"],
    ["a = [1, 2", "Add the missing ]"],
    ["print(3))", "one closing bracket too many"],
    ['print("hello)', "add the missing quote"],
    ["print(“hello”)", "curly"],
    ["a = 6 ÷ 2", "Use / to divide"],
    ["a = 6\nb = a / 2 x 100", "write * and not x"],
    ["for i in range(3)\n    print(i)", "Add a colon"],
    ["a = 3\nif a = 3:\n    print(a)", "write =="],
    ["for i in range(3):\nprint(i)", "4 more spaces"],
    ["a = 3\n  b = 4", "spaces it does not need"],
    ["if True:\n        a = 1\n    b = 2", "between two levels"],
    ["a = 07", "Write 7, not 07"],
    ["2nd = 4", "cannot start with a digit"],
    ['print("a" 3)', "missing comma"],
    ["a = 3\nb = a(4)", "missing * or comma"],
    ["def f(a):\n    return a\nf(1, 2)", "more arguments"],
    ["def f(a):\n    return a\nf()", "fewer arguments"],
    ["a = '3' + 4", "Convert the text"],
    ["round(...)", "placeholder"],
  ]) {
    const found = explain(run(code));
    assert.ok(found?.fix.includes(advice), `${code}\n→ ${found?.type}: ${found?.message}\n→ ${found?.fix}`);
  }
});

test("an unclear message keeps the general advice", () => {
  const found = explain('  File "main.py", line 2\n    a b\n      ^\nSyntaxError: invalid syntax\n');
  assert.match(found.fix, /missing colon/);
  assert.match(explain("NameError: name 'zzz' is not defined").fix, /Check the spelling/);
});

// Real messages of the workspace's own Python (Pyodide, 3.14), with pandas,
// NumPy and SQLite: [the learner's line, the last line, how the advice starts,
// does the traceback go through pandas].
const REAL = [
  ["for a, b in [(1, 2, 3)]: print(a)", "ValueError: too many values to unpack (expected 2, got 3)", "There are more values on the right than names"],
  ["a, b = \"x,y,z\".split(\",\")", "ValueError: too many values to unpack (expected 2, got 3)", "There are more values on the right than names"],
  ["a, b, c = [1, 2]", "ValueError: not enough values to unpack (expected 3, got 2)", "There are fewer values on the right than"],
  ["for x in 5: print(x)", "TypeError: 'int' object is not iterable", "A number cannot be repeated by itself. To"],
  ["n = 5; print(n[0])", "TypeError: 'int' object is not subscriptable", "Square brackets [ ] read an item of a list, a"],
  ["row = \"abc\"; print(row[\"name\"])", "TypeError: string indices must be integers, not 'str'", "This value is a text, so [ ] needs a"],
  ["rows = [{\"a\": 1}]; print(rows[\"a\"])", "TypeError: list indices must be integers or slices, not str", "This is a list: take one item first, with a"],
  ["print(sum([\"1\", \"2\"]))", "TypeError: unsupported operand type(s) for +: 'int' and 'str'", "Text and numbers were mixed in one operation."],
  ["print(\"3\" > 2)", "TypeError: '>' not supported between instances of 'str' and 'int'", "Text and numbers were mixed in one operation."],
  ["x = \"5\" * \"3\"", "TypeError: can't multiply sequence by non-int of type 'str'", "Both values are texts. Convert them with"],
  ["x = [1].append(2); x.append(3)", "AttributeError: 'NoneType' object has no attribute 'append'", "The value before the dot is None. Some"],
  ["d = {\"a\": 1}; print(d.a)", "AttributeError: 'dict' object has no attribute 'a'", "A key is read with brackets, not with a dot:"],
  ["print(\"abc\"[10])", "IndexError: string index out of range", "Positions start at 0 and the last one is"],
  ["[1, 2].push(3)", "AttributeError: 'list' object has no attribute 'push'", "To add an item to a list, write"],
  ["print(len(5))", "TypeError: object of type 'int' has no len()", "len() counts the items of a list or the"],
  ["d = {[1]: 2}", "TypeError: cannot use 'list' as a dict key (unhashable type: 'list')", "A dictionary key (or an item of a set) cannot"],
  ["if True: print(true)", "NameError: name 'true' is not defined. Did you mean: 'True'?", "Did you mean True? Spelling and capitals must"],
  ["x = null", "NameError: name 'null' is not defined", "In Python, “no value” is written"],
  ["print(math.sqrt(4))", "NameError: name 'math' is not defined. Did you forget to import 'math'?", "Add this line at the top of the file: import"],
  ["x = 3; print(x.upper())", "AttributeError: 'int' object has no attribute 'upper'", "This value is a number, and this method works"],
  ["f()", "TypeError: f() missing 1 required positional argument: 'a'", "A function was called with fewer arguments"],
  ["f(b=2)", "TypeError: f() got an unexpected keyword argument 'b'", "This function has no parameter named b. Check"],
  ["print \"hello\"", "SyntaxError: Missing parentheses in call to 'print'. Did you mean print(...)?", "Put what follows in brackets:"],
  ["else if 2 > 1:", "SyntaxError: expected ':'", "In Python, “else if” is one word:"],
  ["class = 3", "SyntaxError: invalid syntax", "“class” is a word of Python and cannot be a"],
  ["SyntaxError: 'return' outside function", "SyntaxError: 'return' outside function", "return only works inside a def. Check that"],
  ["f(3) = 4", "SyntaxError: cannot assign to function call here. Maybe you meant '==' instead of '='?", "The left of = must be one name, without"],
  ["x = 5 +", "SyntaxError: invalid syntax", "The line stops too early: a value is missing"],
  ["if x = 3: pass", "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?", "To compare two values, write == (two signs)."],
  ["def f()", "SyntaxError: expected ':'", "Add a colon at the end of this"],
  ["y = 2", "TabError: inconsistent use of tabs and spaces in indentation", "This file mixes tabs and spaces. Indent every"],
  ["from math import squareroot", "ImportError: cannot import name 'squareroot' from 'math' (unknown location)", "math has nothing named squareroot. Check the"],
  ["import json; json.loads(\"{'a': 1}\")", "json.decoder.JSONDecodeError: Expecting property name enclosed in double quotes: line 1 column 2 (char 1)", "JSON only accepts double quotes: {\"name\": 1}."],
  ["import json; json.loads(\"\")", "json.decoder.JSONDecodeError: Expecting value: line 1 column 1 (char 0)", "There is no JSON here: the text is empty, or"],
  ["int(\"\")", "ValueError: invalid literal for int() with base 10: ''", "The text is empty. Decide what an empty cell"],
  ["int(\"12.5\")", "ValueError: invalid literal for int() with base 10: '12.5'", "int() received text that is not a whole"],
  ["float(\"1,200\")", "ValueError: could not convert string to float: '1,200'", "float() reads 1200.50, not 1,200.50 nor"],
  ["float(\"€12\")", "ValueError: could not convert string to float: '€12'", "The text holds more than a number (a currency"],
  ["import math; math.sqrt(-1)", "ValueError: expected a nonnegative input, got -1.0", "This calculation does not exist for this"],
  ["for k in d: del d[k]", "RuntimeError: dictionary changed size during iteration", "The dictionary (or set) changes while the"],
  ["total += 1", "UnboundLocalError: cannot access local variable 'total' where it is not associated with a value", "Give it a value at the start of the function,"],
  ["raise Exception(\"boom\")", "Exception: boom", "This line stops the program on purpose, with"],
  ["x()", "TypeError: 'int' object is not callable", "Brackets ( ) right after a value call it like"],
  ["print(\"a\" + 1)", "TypeError: can only concatenate str (not \"int\") to str", "Text and numbers were mixed in one operation."],
  ["print(f\"{x\")", "SyntaxError: f-string: expecting '}'", "Something is wrong inside the { } of this"],
  ["print(\"it's\" 'ok\" )", "SyntaxError: unterminated string literal (detected at line 1)", "A text is not closed: add the missing quote"],
  ["else:", "SyntaxError: invalid syntax", "This line must be lined up with the if, for"],
  ["x ==", "SyntaxError: invalid syntax", "The line stops too early: a value is missing"],
  ["round(\"3.2\")", "TypeError: type str doesn't define __round__ method", "This value is a text. Convert it with int()"],
  ["[3, \"a\"].sort()", "TypeError: '<' not supported between instances of 'str' and 'int'", "Text and numbers were mixed in one operation."],
  ["max([])", "ValueError: max() iterable argument is empty", "The list is empty, so it has no smallest or"],
  ["open(\"sales.csv\")", "FileNotFoundError: [Errno 44] No such file or directory: 'sales.csv'", "Files of the exercise are in /data (for"],
  ["[1,2,3].index(9)", "ValueError: list.index(x): x not in list", "This value is not in the list. Test with “if"],
  ["\"abc\".join(5)", "TypeError: can only join an iterable", "join() takes a list of texts, not one"],
  ["\",\".join([1, 2])", "TypeError: sequence item 0: expected str instance, int found", "join() needs texts. Convert each value first:"],
  ["range(2.5)", "TypeError: 'float' object cannot be interpreted as an integer", "A whole number is needed here. Dividing with"],
  ["[1,2][1.0]", "TypeError: list indices must be integers or slices, not float", "A position is a whole number. Dividing with /"],
  ["min(None, 3)", "TypeError: '<' not supported between instances of 'int' and 'NoneType'", "A value is None: often a function that prints"],
  ["None + 1", "TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'", "A value is None: often a function that prints"],
  ["sorted([{\"a\":1},{\"a\":2}])", "TypeError: '<' not supported between instances of 'dict' and 'dict'", "Python cannot order dictionaries. Say what to"],
  ["x = input(\"name?\")", "EOFError: EOF when reading a line", "input() cannot ask a question here: nobody"],
  ["from decimal import Decimal; Decimal(\"a\")", "decimal.InvalidOperation: [<class 'decimal.ConversionSyntax'>]", "Decimal() received a text that is not a"],
  ["import datetime; datetime.datetime.strptime(\"2024/01/02\", \"%Y-%m-%d\")", "ValueError: time data '2024/01/02' does not match format '%Y-%m-%d'", "The date is not written like the format."],
  ["print(i)", "IndentationError: expected an indented block after 'for' statement on line 1", "The line after a colon (if, for, def…) must"],
  ["print(1))", "SyntaxError: unmatched ')'", "There is one closing bracket too many, or the"],
  ["x = [1, 2", "SyntaxError: '[' was never closed", "Add the missing ] on this line."],
  ["print(f(2, 3))", "TypeError: f() takes 1 positional argument but 2 were given", "A function was called with more arguments"],
  ["prices[\"Lamp\"]", "KeyError: 'Lamp'", "Check the exact key (spelling, case). Use"],
  ["x = 10 if 3 > 2", "SyntaxError: expected 'else' after 'if' expression", "An if written on one line needs its else: x ="],
  ["\"abc\"[0] = \"x\"", "TypeError: 'str' object does not support item assignment", "A text cannot be changed in place. Build a"],
  ["(1, 2)[0] = 3", "TypeError: 'tuple' object does not support item assignment", "A tuple ( ) cannot be changed. Use a list [ ]"],
  ["d = dict(); d.append(3)", "AttributeError: 'dict' object has no attribute 'append'", "To add to a dictionary, give a value to a new"],
  ["import csv; next(csv.reader([]))", "StopIteration", "next() found nothing more to read. Give a"],
  ["y = 2", "IndentationError: unexpected indent", "This line starts with spaces it does not"],
  ["for i in range(3)", "SyntaxError: expected ':'", "Add a colon at the end of this"],
  ["12abc = 3", "SyntaxError: invalid decimal literal", "A name cannot start with a digit, and a"],
  ["a-b = 3", "SyntaxError: cannot assign to expression here. Maybe you meant '==' instead of '='?", "The left of = must be one name, without"],
  ["\"a\" = 3", "SyntaxError: cannot assign to literal here. Maybe you meant '==' instead of '='?", "The left of = must be one name, without"],
  ["True = 3", "SyntaxError: cannot assign to True", "True, False and None are words of Python."],
  ["print(undefined_name)", "NameError: name 'undefined_name' is not defined", "Check the spelling and capitals, and that the"],
  ["list = [1]; list(\"abc\")", "TypeError: 'list' object is not callable", "Brackets ( ) right after a value call it like"],
  ["abs(\"3\")", "TypeError: bad operand type for abs(): 'str'", "This value is a text. Convert it with int()"],
  ["\"3\" - 1", "TypeError: unsupported operand type(s) for -: 'str' and 'int'", "Text and numbers were mixed in one operation."],
  ["int([1])", "TypeError: int() argument must be a string, a bytes-like object or a real number, not 'list'", "Print the values and their type(): text read"],
  ["import statistics; statistics.mean([])", "statistics.StatisticsError: mean requires at least one data point", "The list has too few values for this"],
  ["assert 1 == 2", "AssertionError", "The condition after assert was False: print"],
  ["import pandas as pd; df = pd.DataFrame({\"city\": [\"a\"], \"amount\": [2]}); df[\"Amount\"]", "KeyError: 'Amount'", "No column or row has this name. Print", true],
  ["df[[\"city\", \"Amount\"]]", "KeyError: \"['Amount'] not in index\"", "One of these columns does not exist. Print", true],
  ["import pandas as pd; df = pd.DataFrame({\"city\": [\"a\"], \"amount\": [2]}); df.amounts", "AttributeError: 'DataFrame' object has no attribute 'amounts'. Did you mean: 'amount'?", "Did you mean amount? Spelling and capitals"],
  ["df[df.amount > 1 and df.city == \"a\"]", "ValueError: The truth value of a Series is ambiguous. Use a.empty, a.bool(), a.item(), a.any() or a.all().", "This compares a whole column (or array), so"],
  ["df[df.amount > 1 & df.city == \"a\"]", "TypeError: unsupported operand type(s) for &: 'int' and 'StringArray'", "Put each condition in its own brackets: (a >"],
  ["import pandas as pd; df = pd.DataFrame({\"city\": [\"a\", \"b\"]}); df[\"x\"] = [1, 2, 3]", "ValueError: Length of values (3) does not match length of index (2)", "The new column has 3 values and the table has"],
  ["import pandas as pd; df = pd.DataFrame({\"city\": [\"a\", \"b\"]}); df[\"city\"] > 3", "TypeError: '>' not supported between instances of 'str' and 'int'", "Text and numbers were mixed in one operation."],
  ["import pandas as pd; pd.read_csv(\"sales.csv\")", "FileNotFoundError: [Errno 44] No such file or directory: 'sales.csv'", "Files of the exercise are in /data (for"],
  ["df[\"amount\"].astype(float)", "ValueError: could not convert string to float: 'x'", "This text is not a number. Look at the data:"],
  ["df.groupby(\"town\")", "KeyError: 'town'", "No column or row has this name. Print", true],
  ["import pandas as pd; df = pd.DataFrame({\"city\": [\"a\", \"b\"], \"amount\": [2, 3]}); df.mean()", "TypeError: Cannot perform reduction 'mean' with string dtype", "One column is made of texts. Choose the"],
  ["a.merge(b, on=\"id\")", "KeyError: 'id'", "No column or row has this name. Print", true],
  ["import pandas as pd; df = pd.DataFrame({\"amount\": [2, 3]}); df.loc[5]", "KeyError: 5", "No column or row has this name. Print", true],
  ["import pandas as pd; df = pd.DataFrame({\"amount\": [2, 3]}); df.iloc[5]", "IndexError: single positional indexer is out-of-bounds", "The table has fewer rows than that. The first"],
  ["import pandas as pd; pd.to_datetime(pd.Series([\"2024-13-45\"]))", "pandas._libs.tslibs.parsing.DateParseError: month must be in 1..12, not 13: 2024-13-45", "This text is not a date that pandas can read."],
  ["import pandas as pd; df = pd.DataFrame({\"amount\": [2, 3]}); df[\"amount\"].dt.month", "AttributeError: Can only use .dt accessor with datetimelike values. Did you mean: 'at'?", "This column is not made of dates yet. Convert"],
  ["import pandas as pd; df = pd.DataFrame({\"amount\": [2, 3]}); df[\"amount\"].str.lower()", "AttributeError: Can only use .str accessor with string values, not integer. Did you mean: 'std'?", "This column is not made of texts. Convert it"],
  ["import pandas as pd; df = pd.DataFrame({\"amount\": [2, 3]}); df(1)", "TypeError: 'DataFrame' object is not callable", "A column or a row is chosen with [ ], not"],
  ["import numpy as np; np.array([1,2]) + np.array([1,2,3])", "ValueError: operands could not be broadcast together with shapes (2,) (3,) ", "The two arrays do not have matching sizes."],
  ["if a > 1: pass", "ValueError: The truth value of an array with more than one element is ambiguous. Use a.any() or a.all()", "This compares a whole column (or array), so"],
  ["import numpy as np; np.array(1, 2, 3)", "TypeError: array() takes from 1 to 2 positional arguments but 3 were given", "Put the values in one list: np.array([1, 2,"],
  ["import numpy as np; np.array([1,2])[5]", "IndexError: index 5 is out of bounds for axis 0 with size 2", "Positions start at 0 and the last one is"],
  ["import numpy as np; np.zeros(2,3)", "TypeError: Cannot interpret '3' as a data type", "Give the size as one value, in its own"],
  ["import numpy as np; np.array([[1,2],[3,4]]) @ np.array([1,2,3])", "ValueError: matmul: Input operand 1 has a mismatch in its core dimension 0, with gufunc signature (n?,k),(k,m?)->(n?,m?) (size 3 is different from 2)", "The two arrays do not have matching sizes."],
  ["import sqlite3; c = sqlite3.connect(\":memory:\"); c.execute(\"SELECT * FORM sales\")", "sqlite3.OperationalError: near \"FORM\": syntax error", "SQL stopped at “FORM”. The mistake is on this"],
  ["import sqlite3; c = sqlite3.connect(\":memory:\"); c.execute(\"SELECT * FROM sales\")", "sqlite3.OperationalError: no such table: sales", "The database has no table sales. Check its"],
  ["c.execute(\"SELECT b FROM s\")", "sqlite3.OperationalError: no such column: b", "No column is named b. Check its name; a text"],
  ["c.execute(\"SELECT a FROM s WHERE a = ?\")", "sqlite3.ProgrammingError: Incorrect number of bindings supplied. The current statement uses 1, and there are 0 supplied.", "Give one value for each ?, in a list or a"],
  ["c.execute(\"SELECT a FROM s WHERE a = ?\", \"abc\")", "sqlite3.ProgrammingError: Incorrect number of bindings supplied. The current statement uses 1, and there are 3 supplied.", "Give one value for each ?, in a list or a"],
  ["c.execute(\"SELECT a, SUM(b FROM s\")", "sqlite3.OperationalError: near \"FROM\": syntax error", "Look just before FROM: a comma too many after"],
  ["c.execute(\"SELECT a FROM s HAVING b > 1\")", "sqlite3.OperationalError: HAVING clause on a non-aggregate query", "HAVING keeps groups, so it needs GROUP BY"],
  ["c.execute(\"SELECT a, RANK() OVER (ORDER BY b) AS r FROM s WHERE r = 1\")", "sqlite3.OperationalError: misuse of aliased window function r", "r needs OVER ( … ), and it cannot be used in WHERE."],
  ["c.execute(\"SELECT LAG(b) FROM s\")", "sqlite3.OperationalError: misuse of window function LAG()", "LAG needs OVER ( … )"],
  ["c.execute(\"SELECT a FROM s GROUP BY SUM(b)\")", "sqlite3.OperationalError: aggregate functions are not allowed in the GROUP BY clause", "Group by a column, not by a SUM"],
  ["c.execute(\"SELECT x.a FROM s\")", "sqlite3.OperationalError: no such column: x.a", "Either x is not in FROM or JOIN, or it has no column a."],
  ["c.execute(\"SELECT a FROM s LIMIT 1 ORDER BY a\")", "sqlite3.OperationalError: near \"ORDER\": syntax error", "SQL did not expect ORDER here."],
  ["c.execute(\"SELECT DATE_TRUNC('month', a) FROM s\")", "sqlite3.OperationalError: no such function: DATE_TRUNC", "DATE_TRUNC belongs to another database"],
  ["c.execute(\"SELECT a FROM s WHERE a = 'x\")", "sqlite3.OperationalError: unrecognized token: \"'x\"", "A text is not closed: add the missing single quote"],
  ["c.execute(\"SELECT a FROM s WHERE b => 2\")", "sqlite3.OperationalError: near \">\": syntax error", "SQL has its own signs: AND, OR, >="],
  ["c.execute(\"WITH t AS (SELECT 1), SELECT 1\")", "sqlite3.OperationalError: near \"SELECT\": syntax error", "Look just before SELECT: a comma too many"],
  ["c.execute(\"SELECT COUNT(DISTINCT a, b) FROM s\")", "sqlite3.OperationalError: wrong number of arguments to function COUNT()", "COUNT did not get the right number"],
  ["c.execute(\"SELECT * FROM s UNION SELECT 1\")", "sqlite3.OperationalError: SELECTs to the left and right of UNION do not have the same number of result columns", "The two SELECT must give the same number"],
  ["c.execute(\"SELECT a FROM s WHERE a IN (SELECT a, b FROM s)\")", "sqlite3.OperationalError: sub-select returns 2 columns - expected 1", "The query between brackets must give one column"],
  ["c.execute(\"SELECT a FROM s; SELECT 1\")", "sqlite3.ProgrammingError: You can only execute one statement at a time.", "Python runs one query at a time."],
  ["c.execute(\"SELECT a FROM s WHERE SUM(b) > 3\")", "sqlite3.OperationalError: misuse of aggregate function SUM()", "SUM, COUNT or AVG cannot be in WHERE, which"],
  ["c.execute(\"SELECT a FROM s JOIN t\")", "sqlite3.OperationalError: ambiguous column name: a", "Two tables have a column a. Say which one:"],
  ["for r in csv.DictReader(io.StringIO(\"a;b\\n1;2\")): print(r[\"a\"])", "KeyError: 'a'", "No column has this name. Print the row: with"],
  ["import datetime; datetime.date(\"2024-01-02\")", "TypeError: 'str' object cannot be interpreted as an integer", "date() takes three numbers: date(2024, 1,"],
  ["import datetime; datetime.date(2024, 2, 30)", "ValueError: day 30 must be in range 1..29 for month 2 in year 2024", "This date does not exist in the calendar."],
  ["import datetime; datetime.date(2024, 1, 2) - \"2024-01-01\"", "TypeError: unsupported operand type(s) for -: 'datetime.date' and 'str'", "One of the two dates is still a text. Convert"],
  ["import datetime; datetime.datetime.now() - datetime.date(2024,1,1)", "TypeError: unsupported operand type(s) for -: 'datetime.datetime' and 'datetime.date'", "One value has a time and the other has none."],
  ["import re; re.compile(\"(a\")", "re.PatternError: missing ), unterminated subpattern at position 0", "This search pattern is not valid: a bracket"],
  ["import re; print(re.match(\"a\", \"b\").group())", "AttributeError: 'NoneType' object has no attribute 'group'", "The pattern was not found in the text, so re"],
  ["import urllib.parse; urllib.parse.urlparse(\"a\").query[\"utm\"]", "TypeError: string indices must be integers, not 'str'", "This value is a text, so [ ] needs a"],
  ["import json; json.dumps({\"a\": {1, 2}})", "TypeError: Object of type set is not JSON serializable", "JSON has no such type: set. Convert it first,"],
  ["import json; json.load(\"a.json\")", "AttributeError: 'str' object has no attribute 'read'", "json.load() takes an open file. For a text,"],
  ["open(\"/data/out.csv\", \"r\").read()", "FileNotFoundError: [Errno 44] No such file or directory: '/data/out.csv'", "Files of the exercise are in /data (for"],
  ["f = open(\"/tmp/zz\", \"w\"); f.read()", "io.UnsupportedOperation: not readable", "The file is open for writing. Open it with"],
  ["f = open(\"/tmp/zz\", \"w\"); f.write(5)", "TypeError: write() argument must be str, not int", "A file receives text. Convert the value with"],
  ["import scipy.stats as st; st.ttest_ind([1,2])", "TypeError: ttest_ind() missing 1 required positional argument: 'b'", "A function was called with fewer arguments"],
  ["[1] + 2", "TypeError: can only concatenate list (not \"int\") to list", "+ joins two lists. To add one item, write"],
  ["[1, 2] / 2", "TypeError: unsupported operand type(s) for /: 'list' and 'int'", "A calculation does not apply to a whole list."],
  ["\"4\" / \"2\"", "TypeError: unsupported operand type(s) for /: 'str' and 'str'", "Both values are texts. Convert them with"],
  ["df = pd.DataFrame()", "NameError: name 'pd' is not defined. Did you mean: 'id'?", "Add this line at the top of the file: import"],
  ["int(\" \")", "ValueError: invalid literal for int() with base 10: ' '", "The text is empty. Decide what an empty cell"],
  ["{\"a\": 1}.item()", "AttributeError: 'dict' object has no attribute 'item'. Did you mean: 'items'?", "Did you mean items? Spelling and capitals"],
  ["from math import sqr", "ImportError: cannot import name 'sqr' from 'math' (unknown location). Did you mean: 'sqrt'?", "Did you mean sqrt? Spelling and capitals must"],
  ["x++", "SyntaxError: invalid syntax", "Python has no ++. Write count +="],
  ["if 3 > 2 && 1: pass", "SyntaxError: invalid syntax", "In Python, write and, or: not && and"],
  ["import nothere", "ModuleNotFoundError: No module named 'nothere'", "Check its spelling. The workspace offers"],
  ["\"abc\".uppper()", "AttributeError: 'str' object has no attribute 'uppper'. Did you mean: 'upper'?", "Did you mean upper? Spelling and capitals"],
  ["[1].lower()", "AttributeError: 'list' object has no attribute 'lower'", ".lower() works on one item, not on the whole"],
  ["SyntaxError: 'break' outside loop", "SyntaxError: 'break' outside loop", "This word only works inside a for or while"],
  ["raise ValueError(\"bad price\")", "ValueError: bad price", "This line stops the program on purpose, with"],
  ["import math; math.log(0)", "ValueError: expected a positive input", "This calculation does not exist for this"],
  ["x = {\"a\": 1, \"b\": 2", "SyntaxError: '{' was never closed", "Add the missing } on this line."],
  ["x = [1, 2 3]", "SyntaxError: invalid syntax. Perhaps you forgot a comma?", "Two values follow each other. Add the missing"],
  ["for i in 3: print(i)", "TypeError: 'int' object is not iterable", "A number cannot be repeated by itself. To"],
  ["names = [\"a\"]; names[1]", "IndexError: list index out of range", "Positions start at 0 and the last one is"],
  ["import pandas as pd; pd.DataFrame({\"a\": [1, 2], \"b\": [1]})", "ValueError: All arrays must be of the same length", "Every column needs the same number of values."],
  ["import pandas as pd; pd.DataFrame({\"a\": [1]}).sort(\"a\")", "AttributeError: 'DataFrame' object has no attribute 'sort'", "To sort a table, write .sort_values(\"column\")."],
  ["import pandas as pd; pd.DataFrame({\"a\": [1]}).sort_values(\"b\")", "KeyError: 'b'", "No column or row has this name. Print", true],
  ["print[3]", "TypeError: 'builtin_function_or_method' object is not subscriptable", "A function is called with ( ), not with ["],
  ["\"ab\" * 2.5", "TypeError: can't multiply sequence by non-int of type 'float'", "One value is a text or a list, not a number."],
  ["\"a\".append(\"b\")", "AttributeError: 'str' object has no attribute 'append'", "A text has no .append(). Join texts with +,"],
  ["import sqlite3; c = sqlite3.connect(\":memory:\"); c.execute(\"SELECT (1\")", "sqlite3.OperationalError: incomplete input", "The SQL text ends too early: a bracket or a"],
  ["import json; json.loads('{\"a\": 1 \"b\": 2}')", "json.decoder.JSONDecodeError: Expecting ',' delimiter: line 1 column 9 (char 8)", "This text is not valid JSON at the line and"],
  ["total[3]", "TypeError: 'function' object is not subscriptable", "A function is called with ( ), not with ["],
  // Met on purpose in the first steps with pandas, web data and models
  ["import pandas as pd; df = pd.DataFrame({\"price\": [2]}); df.amount", "AttributeError: 'DataFrame' object has no attribute 'amount'. Did you mean: 'count'?", "A table has no column and no method named amount."],
  ["df[\"order\", \"price\"]", "KeyError: ('order', 'price')", "Several columns go in a list", true],
  ["orders.sort_values()", "TypeError: DataFrame.sort_values() missing 1 required positional argument: 'by'", "A function was called with fewer arguments than it has parameters. Missing: 'by'."],
  ["orders.sort_values(\"price\", ascending=[True, False])", "ValueError: Length of ascending (2) != length of by (1)", "The two lists must go together: by has 1 column and"],
  ["orders.groupby(\"channel\").mean()", "TypeError: dtype 'str' does not support operation 'mean'", "This calculation meets a column of texts."],
  ["orders.merge(orders, on=\"product\", validate=\"one_to_one\")", "pandas.errors.MergeError: Merge keys are not unique in either left or right dataset; not a one-to-one merge.", "validate found a key that comes several times"],
  ["pd.Series([1, None]).astype(int)", "pandas.errors.IntCastingNaNError: Cannot convert non-finite values (NA or inf) to integer.", "An empty cell has no whole number."],
  ["order[\"customer\"][\"email\"]", "TypeError: 'NoneType' object is not subscriptable", "The value before [ ] is None. Either the data holds nothing"],
  ["order[\"customer\"].get(\"email\")", "AttributeError: 'NoneType' object has no attribute 'get'", "The value before the dot is None. Either the data holds nothing"],
  ["raise \"HTTP 500\"", "TypeError: exceptions must derive from BaseException", "raise needs an error, not a text"],
  ["zip([1], [2])[0]", "TypeError: 'zip' object is not subscriptable", "This can be read with a for loop"],
  ["[1, 2] >= 3", "TypeError: '>=' not supported between instances of 'list' and 'int'", "A list is compared with one number."],
  ["math.exp([1, 2])", "TypeError: must be real number, not list", "This function takes one number, and it got a list."],
  ["w, b = 0.5", "TypeError: cannot unpack non-iterable float object", "There are several names on the left and one number"],
  ["round(None, 2)", "TypeError: type NoneType doesn't define __round__ method", "round() got None"],
  ["exp(-1)", "NameError: name 'exp' is not defined", "exp is in the math module."],
  ["urlencode({})", "NameError: name 'urlencode' is not defined", "Add this line at the top of the file: from urllib.parse import urlencode"],
  ["T().feed(\"x\")", "TypeError: T.handle_data() takes 1 positional argument but 2 were given", "Python gives a method the object itself first."],
  ["T().feed(\"x\")", "AttributeError: 'T' object has no attribute 'rawdata'", "Your class has its own __init__"],
  ["self.titles.append(data)", "AttributeError: 'T' object has no attribute 'titles'", "This object has no titles yet."],
];

test("each real message of the workspace gets advice about its own cause", () => {
  for (const [code, last, advice, pandas] of REAL) {
    const trace = `Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    ${code}\n${pandas ? '  File "/lib/python3.14/site-packages/pandas/core/frame.py", line 1, in f\n    g()\n' : ""}${last}\n`;
    const found = explain(trace);
    assert.equal(found?.line, 3, last);
    assert.ok(found.fix.startsWith(advice), `${code}\n→ ${last}\n→ ${found.fix}`);
    assert.ok(found.fix.length < 240, found.fix);
  }
});

test("a suggestion is Python's own, except when it only looks alike", () => {
  const says = (last) => explain(`  File "main.py", line 1\n    x\n${last}\n`).fix;
  assert.match(says("AttributeError: 'dict' object has no attribute 'item'. Did you mean: 'items'?"), /Did you mean items/);
  assert.match(says("NameError: name 'pd' is not defined. Did you mean: 'id'?"), /import pandas as pd/);
  assert.match(says("AttributeError: Can only use .dt accessor with datetimelike values. Did you mean: 'at'?"), /pd\.to_datetime/);
});

test("a check that fails on a Python error gets the same advice, with the learner's line", () => {
  const code = "import pandas as pd\ndef best(rows):\n    for i in len(rows):\n        pass\n    return rows['city']";
  assert.match(explainCheck("TypeError: 'int' object is not iterable (line 3 of your code)", code), /range\(len\(values\)\)/);
  assert.match(explainCheck("KeyError: 'city' (line 5 of your code)", code), /df\.columns/);
  assert.match(explainCheck("KeyError: 'city' (line 5 of your code)", "rows = {}"), /exact key/);
  assert.match(explainCheck("KeyError: 'city' (shop/report.py, line 5)"), /exact key/);
  assert.match(explainCheck("TypeError: best() missing 1 required positional argument: 'rows'", code), /start code/);
  assert.match(explainCheck("NameError: name 'best' is not defined"), /Keep the names/);
  assert.match(explainCheck("AttributeError: 'NoneType' object has no attribute 'append' (line 2 of your code)", code), /gives? nothing back|give nothing back/);
  for (const silent of ["got 3, expected 4", "The check failed.", "", "Error rate is 3 (line 2 of your code)", "AttributeError: 'NoneType' object has no attribute 'x'"]) assert.equal(explainCheck(silent, code), null, silent);
});

test("a CSV file: the separator, then the invisible sign, and only for a column", () => {
  const program = (options, encoding, line) => `import csv\nwith open("a.csv", encoding="${encoding}") as f:\n    for row in csv.DictReader(f${options}):\n        ${line}\n`;
  const says = (source, key) => explain(`  File "main.py", line 4, in <module>\n    ${source.split("\n")[3].trim()}\nKeyError: '${key}'\n`, source).fix;
  assert.match(says(program("", "utf-8", 'print(row["Produit"])'), "Produit"), /separator may be another one/);
  assert.match(says(program(', delimiter=";"', "utf-8", 'print(row["Produit"])'), "Produit"), /\\ufeff.*utf-8-sig/);
  assert.match(says(program(', delimiter=";"', "utf-8-sig", 'print(row["Produit"])'), "Produit"), /Print the row/);
  assert.match(says(program("", "utf-8", 'totals[row["channel"]] += 1'), "Search"), /exact key/);
});

test("thousands cut by a space, as a French file writes them", () => {
  const says = (text) => explain(`  File "main.py", line 1\n    float(x)\nValueError: could not convert string to float: '${text}'\n`).fix;
  for (const text of ["1 234,50", "1\\xa0234,50", "1\\u202f234", "-12 000 500,5"]) assert.match(says(text), /cut the thousands/, text);
  assert.match(says("12 34"), /more than a number/);
  assert.match(says("1234,50"), /not 1,200\.50/);
});
