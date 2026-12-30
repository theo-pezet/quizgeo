// ATLAS JavaScript workspace — learner-friendly and bounded technical error
// explanations shared by free execution (Run) and pilot evaluation (Run tests).
// Diagnostics are execution facts, never pedagogical proofs or skill credits.

export function friendlyJsError(error) {
  if (!error) return "";
  const name = typeof error.name === "string" ? error.name : "Error";
  const message = typeof error.message === "string" ? error.message : "";
  if (name === "SyntaxError") return "Syntax error: JavaScript could not be parsed. Check quotes, parentheses, braces and semicolons. " + message;
  if (name === "ReferenceError") {
    if (/Unsupported browser API:/i.test(message)) return "Unavailable browser API: the isolated JavaScript Runner does not expose browser, network, storage or timer APIs. " + message;
    return "Unknown name: a variable or function used here is not defined (or is outside the supported synchronous subset). " + message;
  }
  if (name === "TypeError") return "Type problem: a value or API was used with an unsupported type or argument. " + message;
  if (name === "UncaughtValueError") return "The script threw a value that is not an Error object; execution did not complete successfully. " + message;
  if (name === "UnhandledRejectionError") return "The script left a Promise rejection unhandled. Promise/async are experimental and outside the evaluated synchronous contract. " + message;
  if (name === "TimeoutError") return "The script exceeded the 1000 ms execution limit and was interrupted. Check for an infinite loop. " + message;
  if (name === "MemoryLimitError") return "The script exceeded the isolated runtime memory limit. " + message;
  if (name === "StackLimitError") return "The script exceeded the stack limit; check for infinite recursion. " + message;
  if (name === "OutputLimitError") return "Console output exceeded the configured bound. " + message;
  if (name === "MicrotaskLimitError") return "Asynchronous microtask work exceeded the configured bound; evaluated activities should use synchronous JavaScript. " + message;
  if (name === "DomLimitError") return "The script exceeded a virtual DOM, host-call or snapshot limit. " + message;
  if (name === "StoppedError") return "Execution was stopped. " + message;
  if (name === "UnsupportedApiError" || name === "UnsupportedSelectorError" || name === "UnsupportedEventError") return "Unsupported virtual DOM feature: " + message;
  if (name === "UnknownElementError" || name === "NoActiveSessionError") return "No matching virtual element or active session: " + message;
  if (name === "RunnerError" || name === "RunnerWatchdogError") return "The isolated Runner reported an internal or protocol failure; this is not a success. " + message;
  return name + ": " + message;
}

export function technicalJsError(error) {
  if (!error) return "";
  const name = typeof error.name === "string" ? error.name : "Error";
  const message = typeof error.message === "string" ? error.message : "";
  let text = name + ": " + message;
  if (Number.isInteger(error.line)) text += " (line " + error.line + (Number.isInteger(error.column) ? ", column " + error.column : "") + ")";
  return text;
}

// QA13.1-LIVE-002: distinguish a failure caused by the learner's program from
// an internal engine failure, a technical timeout, a user Stop, a source that
// was not run, or a result that was not evaluated. Technical failures must
// never be presented as the learner's fault.
export function jsFailureClass(result) {
  const status = typeof result?.status === "string" ? result.status : "";
  const errorName = typeof result?.error?.name === "string" ? result.error.name : "";
  if (status === "ok") return "ok";
  if (status === "error") return "program-error";
  if (status === "timeout") return errorName === "TimeoutError" ? "program-timeout" : "runner-timeout";
  if (status === "runner_error") return "runner-error";
  if (status === "stopped") return "stopped";
  if (status === "out_of_scope") return "not-run";
  if (["memory", "stack", "output_limit", "microtask_limit", "dom_limit"].includes(status)) return "program-limit";
  return "not-evaluated";
}

const JS_FAILURE_TEXT = Object.freeze({
  "ok": "",
  "program-error": "Your code stopped on an error.",
  "program-timeout": "Your code did not finish within 1 second.",
  "program-limit": "Your code reached an execution limit and stopped.",
  "runner-error": "The JavaScript engine hit an internal error. Nothing was recorded; your code was not judged.",
  "runner-timeout": "The JavaScript engine did not answer in time and was restarted. Nothing was recorded.",
  "stopped": "Stopped.",
  "not-run": "Your code was not run.",
  "not-evaluated": "The result was not evaluated. Nothing was recorded.",
});

export function jsFailureText(result) {
  return JS_FAILURE_TEXT[jsFailureClass(result)] ?? JS_FAILURE_TEXT["not-evaluated"];
}

export function isTechnicalJsFailure(result) {
  const kind = jsFailureClass(result);
  return kind === "runner-error" || kind === "runner-timeout" || kind === "not-evaluated";
}
