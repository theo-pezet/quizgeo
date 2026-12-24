// Explains a Python traceback in plain English: where (the line of the
// learner's code), what, and the usual fix. The full traceback stays visible.
// Each explanation names the mobile units that teach the error.

const E = {
  SyntaxError: ["Python could not read this line: something is missing or misplaced.", "Look for a missing colon after if / for / def, an unclosed bracket or quote, or = used instead of ==.", ["py-err-1", "py-7"]],
  IndentationError: ["The indentation (spaces at the start of lines) does not match the structure.", "Lines inside an if, a loop or a function are indented by 4 spaces; lines at the same level line up exactly.", ["py-err-1"]],
  NameError: ["A name is used that Python does not know (yet).", "Check the spelling and capitals, and that the variable or function is defined above the line that uses it.", ["py-err-1", "py-7"]],
  TypeError: ["An operation got a value of the wrong type.", "Print the values and their type(): text read from a file is a str until you convert it with int() or float().", ["py-err-2", "py-7"]],
  ValueError: ["The type is right but the value is not usable here.", "int('12.5') or float('') fail: check what the text really contains (spaces, commas, empty cells).", ["py-err-2", "py-7"]],
  ZeroDivisionError: ["A division by zero happened.", "Guard the division: decide what the result should be when the denominator is 0 (often 0 or None) and test for it first.", ["py-err-2", "py-7"]],
  KeyError: ["A dictionary was asked for a key it does not contain.", "Check the exact key (spelling, case). Use d.get(key, default) when the key may be missing.", ["py-err-2", "py-7"]],
  IndexError: ["A list position does not exist.", "Positions start at 0 and the last one is len(list) - 1. An empty list has no position 0.", ["py-err-2", "py-7"]],
  AttributeError: ["The value has no attribute or method with this name.", "Check the spelling, and the type: a list has .append(), a str has .upper(); None has nothing (a function returned nothing?).", ["py-err-2"]],
  UnboundLocalError: ["A variable is used inside a function before it gets a value there.", "Give it a value at the start of the function, or pass it as a parameter.", ["py-err-2"]],
  RecursionError: ["A function called itself too many times.", "Make sure the recursion has a stopping case, or use a loop.", ["py-err-2"]],
  FileNotFoundError: ["The file does not exist at this path.", "Files of the exercise are in /data (for example /data/urls.csv). Check the name and extension.", ["py-err-3", "py-13"]],
  ModuleNotFoundError: ["This module cannot be imported here.", "The workspace offers Python's standard library only for now.", ["py-err-3"]],
  AssertionError: ["An assert in your code failed.", "The condition after assert was False: print the values it checks.", ["py-pratiques-1", "py-test-1"]],
  MemoryError: ["The program used too much memory.", "Look for a list that grows without end.", ["py-err-2"]],
  KeyboardInterrupt: ["The program was stopped (Stop button or time limit).", "If it was not on purpose, look for a loop whose condition never becomes False.", ["py-start-4"]],
};

// The usual fix for one exact message, or null when the message does not settle it.
function precise({ type, message }, stderr) {
  const near = message.match(/Did you mean:? '([^']+)'\?/);
  if (near && (type === "NameError" || type === "AttributeError" || type === "ImportError" || type === "ModuleNotFoundError"))
    return `Did you mean ${near[1]}? Spelling and capitals must match exactly.`;
  if (type === "TypeError" && /object is not callable/.test(message))
    return "Brackets ( ) right after a value call it like a function. Look for a missing * or comma, or a variable that has the name of a function.";
  if (type === "TypeError" && /takes \d+ positional arguments? but \d+ (?:was|were) given/.test(message)) return "A function was called with more arguments than it has parameters.";
  if (type === "IndentationError") {
    if (/expected an indented block/.test(message)) return "The line after a colon (if, for, def…) must start with 4 more spaces.";
    if (/unexpected indent/.test(message)) return "This line starts with spaces it does not need. Remove them, or check the line above ends with a colon.";
    if (/unindent does not match/.test(message)) return "This line starts between two levels. Give it the same number of spaces as the line it goes with.";
  }
  if (type !== "SyntaxError") return null;
  if (/invalid character '[“”‘’«»]'/.test(message)) return "This quote mark is curly. Python needs straight ones: \" or '.";
  if (/invalid character '[÷×−–—]'/.test(message)) return "Python does not know this sign. Use / to divide, * to multiply and - to subtract.";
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

// Returns null when the text holds no recognisable Python error.
export function explain(stderr) {
  if (typeof stderr !== "string" || !stderr) return null;
  const lines = stderr.trimEnd().split("\n");
  let last = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = lines[i].match(/^([A-Za-z_][\w.]*(?:Error|Exception|Interrupt)|KeyboardInterrupt)(?::\s?(.*))?$/);
    if (m) {
      last = { type: m[1].split(".").pop(), message: (m[2] ?? "").trim() };
      break;
    }
  }
  if (!last) return null;
  const mainLines = [...stderr.matchAll(/File "main\.py", line (\d+)/g)].map((m) => Number(m[1]));
  const line = mainLines.length ? mainLines.at(-1) : null;
  const known = E[last.type];
  let detail = known?.[1] ?? "Read the last line of the traceback: it names the error and the line.";
  // A few frequent, specific cases.
  if (last.type === "TypeError" && /can only concatenate str|unsupported operand type\(s\) for [+\-*/]+: '(int|float)' and 'str'|'str' and '(int|float)'/.test(last.message))
    detail = "Text and numbers were mixed in one operation. Convert the text with int() or float(), or the number with str() / an f-string, depending on what you want.";
  if (last.type === "TypeError" && /ellipsis/.test(last.message)) detail = "There is still a ... placeholder in your code: replace it with your own expression.";
  if (last.type === "TypeError" && /'NoneType'/.test(last.message)) detail = "A value is None: often a function that prints instead of returning. Add return.";
  if (last.type === "TypeError" && /missing \d+ required positional argument/.test(last.message)) detail = "A function was called with fewer arguments than it has parameters.";
  if (last.type === "ValueError" && /invalid literal for int\(\)/.test(last.message)) detail = "int() received text that is not a whole number (for example '12.5' or ' 12'). Use float() for decimals, and .strip() for spaces.";
  detail = precise(last, stderr) ?? detail;
  return { type: last.type, message: last.message, line, what: known?.[0] ?? `Python raised ${last.type}.`, fix: detail, mobile: known?.[2] ?? [] };
}

export const KNOWN_ERRORS = Object.keys(E);
