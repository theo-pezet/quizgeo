// Lines copied from tutorials and assistants, with the messages of the workspace's own Python.
import assert from "node:assert/strict";
import test from "node:test";
import { explain } from "./errors.mjs";

const says = (code, last, line = code.split("\n").length) => {
  const shown = /^SyntaxError/.test(last) ? `    ${code.split("\n")[line - 1]}\n    ^\n` : "";
  return explain(`Traceback (most recent call last):\n  File "main.py", line ${line}, in <module>\n${shown}${last}\n`, code);
};
const CASES = [
  ['name = input("Your name? ")', "OSError: [Errno 29] I/O error", /^input\(\) cannot ask/],
  ["!pip install pandas", "SyntaxError: invalid syntax", /for a terminal/],
  ["pip install requests", "SyntaxError: invalid syntax", /for a terminal/],
  ["%matplotlib inline", "SyntaxError: invalid syntax", /for a notebook/],
  ['import urllib.request\nurllib.request.urlopen("https://example.com")', "urllib.error.URLError: <urlopen error [Errno 23] Host is unreachable>", /^The workspace is closed/],
  ['import socket\nsocket.create_connection(("example.com", 80), 2)', "OSError: [Errno 23] Host is unreachable", /^The workspace is closed/],
  ['import subprocess\nsubprocess.run(["ls"])', "OSError: [Errno 138] emscripten does not support processes.", /os\.listdir/],
  ["import threading\nthreading.Thread(target=print).start()", "RuntimeError: can't start new thread", /Call the function directly/],
  ["import requests", "ModuleNotFoundError: requests is not installed in this copy of the workspace. Whoever runs it can add the scientific packages: python3 a.py numpy.", /^requests asks a website/],
  ["from openai import OpenAI", "ModuleNotFoundError: openai, requests is not installed in this copy of the workspace. Whoever runs it…", /secret key/],
  ["import anthropic", "ModuleNotFoundError: No module named 'anthropic'", /secret key/],
  ["import seaborn as sns", "ModuleNotFoundError: No module named 'seaborn'", /matplotlib/],
  ['df.to_excel("a.xlsx")', "ModuleNotFoundError: No module named 'openpyxl'", /to_csv/],
  ["print(df.to_markdown())", "ImportError: `Import tabulate` failed.  Use pip or conda to install the tabulate package.", /to_string/],
  ["from google.colab import files", "ModuleNotFoundError: No module named 'google'", /Google Colab/],
  ["import polars", "ModuleNotFoundError: polars is not installed in this copy of the workspace. Whoever runs it…", /^polars is a real package/],
  ["import sklearn", "ModuleNotFoundError: The module 'sklearn' is included in the Pyodide distribution, but it is not installed.", /^sklearn is a real package/],
  ["import tkinter", "ModuleNotFoundError: The module 'tkinter' is removed from the Python standard library in the Pyodide distribution due to browser limitations.", /^tkinter is a real package/],
  ["display(df)", "NameError: name 'display' is not defined", /print/],
  ['import os\nkey = os.environ["OPENAI_API_KEY"]', "KeyError: 'OPENAI_API_KEY'", /environ\.get/],
  ['pd.date_range("2026-01-01", periods=2, freq="M")', `ValueError: Invalid frequency: M. Failed to parse with error message: ValueError("'M' is no longer supported for offsets. Please use 'ME' instead.")`, /"M" with "ME"/],
  ["all = all.append(new)", "AttributeError: 'DataFrame' object has no attribute 'append'", /pd\.concat/],
  ["df.applymap(str)", "AttributeError: 'DataFrame' object has no attribute 'applymap'", /\.map/],
  ["s.iteritems()", "AttributeError: 'Series' object has no attribute 'iteritems'", /\.items\(\)/],
];
test("a line that works elsewhere is told why it stops here, and what to write", () => {
  for (const [code, last, advice] of CASES) {
    const found = says(code, last);
    assert.match(found?.fix ?? "", advice, code);
    assert.ok(found.fix.length < 260, `${code}: ${found.fix.length}`);
  }
});
test("other errors that look alike keep their own advice", () => {
  for (const [code, last, never] of [
    ['open("a.csv")', "OSError: [Errno 29] I/O error", /input/],
    ['totals["Paris"]', "KeyError: 'Paris'", /secret/],
    ["import panda", "ModuleNotFoundError: No module named 'panda'", /website|AI/],
    ["share = 10 % price price", "SyntaxError: invalid syntax", /notebook/],
    ["df.apend(1)", "AttributeError: 'DataFrame' object has no attribute 'apend'", /concat/],
  ]) assert.doesNotMatch(says(code, last)?.fix ?? "", never, code);
});
