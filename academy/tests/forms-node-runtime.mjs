// Test helper: runs the real forms runtime (same files, same QuickJS-WASM
// engine as the Worker) inside Node, without a browser. Not shipped.
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

const POC = new URL("../../prototypes/atlas-js-isolation-poc/", import.meta.url);
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith("/shared/") ? new URL(specifier.slice(1), POC).href : specifier, context);
  },
});

export async function createNodeFormsRunner() {
  const [core, variant, protocol, subset, forms, runtime] = await Promise.all(
    ["runner/vendor/quickjs/quickjs-core.mjs", "runner/vendor/quickjs/quickjs-release-sync.mjs", "shared/protocol.mjs", "shared/js-subset.mjs", "shared/forms-protocol.mjs", "runner/forms-runtime.mjs"].map((p) => import(new URL(p, POC).href)),
  );
  // The Worker's own helpers, taken from its source so tests cannot drift.
  const source = readFileSync(new URL("runner/worker.js", POC), "utf8");
  const cut = (name) => {
    const start = source.indexOf(`function ${name}(`);
    return source.slice(start, source.indexOf("\n}\n", start) + 3);
  };
  const names = source.slice(source.indexOf("const BROWSER_API_NAMES"), source.indexOf("]);", source.indexOf("const BROWSER_API_NAMES")) + 3);
  const lockdown = source.slice(source.indexOf("const EVALUATION_LOCKDOWN_CODE"), source.indexOf("})();`;") + 6);
  const functions = ["clampLine", "extractLocation", "normalizeError", "limitError", "classifyFailure", "describeConsoleArg", "normalizeValidation"];
  const tools = new Function("LIMITS", `${names}\n${lockdown}\n${functions.map(cut).join("\n")}\nreturn { lockdownCode: EVALUATION_LOCKDOWN_CODE, ${functions.join(", ")} };`)(protocol.LIMITS);
  // The engine loads its .wasm with fetch(), which Node refuses for files.
  const nativeFetch = globalThis.fetch;
  globalThis.fetch = async (url) => new Response(readFileSync(new URL(url)), { headers: { "Content-Type": "application/wasm" } });
  let quickjs;
  try {
    quickjs = await core.newQuickJSWASMModuleFromVariant(variant.default);
  } finally {
    globalThis.fetch = nativeFetch;
  }
  const instance = runtime.createFormsRuntime({ ...tools, LIMITS: protocol.LIMITS, intrinsics: core.DefaultIntrinsics, validateSource: subset.validateSynchronousSource });
  // The engine reports an internal abort only on stderr: make it a test failure.
  const aborts = [];
  const nativeError = console.error;
  console.error = (...args) => (/Abort/.test(String(args[0])) ? aborts.push(args.join(" ")) : nativeError(...args));
  let seq = 0;
  const send = (message) => {
    const request = { v: 1, id: `node-${++seq}`, ...message };
    const checked = forms.validateFormsRequest(request);
    if (!checked.ok) return { type: "rejected", reason: checked.reason };
    const raw = request.type === "form-event" ? instance.event(checked.value) : instance.execute(quickjs, checked.value);
    if (aborts.length) throw Error("QuickJS aborted: " + aborts[0]);
    const result = forms.validateFormsResult(structuredClone(raw), checked.value);
    if (!result.ok) throw Error(`invalid result: ${result.reason} ${JSON.stringify(raw).slice(0, 600)}`);
    return { type: "result", result: result.value };
  };
  return {
    forms, send,
    evaluateForm: async ({ code, document, actions, observeIds }) => send({ type: "evaluate-form", code, document, actions, observeIds }),
    runForm: ({ code, document }) => send({ type: "run-form", code, document }),
    formEvent: ({ runId, action }) => send({ type: "form-event", runId, action }),
  };
}
