// Reads the local-only JavaScript Runner origin configuration without
// importing the forms protocol/client code into the shell summary.
import { isApprovedJsRunnerOrigin } from "./activation.mjs";

const isRecord = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);

let configPromise = null;

// The Python Runner origin is published by the same local Academy server at
// /python/runner-origin.json (tracked default null). A local configuration
// must never point the JavaScript Runner at the Python Runner origin: the two
// isolated runners are distinct trust boundaries. A missing/unreadable file
// simply means no Python Runner origin is known for the comparison.
async function readPythonRunnerOrigin() {
  try {
    const response = await fetch(new URL("../python/runner-origin.json", import.meta.url), { cache: "no-store" });
    if (!response.ok) return null;
    const data = await response.json();
    if (!isRecord(data) || typeof data.runnerOrigin !== "string" || !data.runnerOrigin) return null;
    try {
      return new URL(data.runnerOrigin).origin;
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

// The Runner address is read once per page: a short network cut at that moment
// must not turn every Run button off. Only a request without answer is resent.
async function fetchThroughCut(url, waits = [1000, 3000, 6000]) {
  for (const wait of waits) {
    try {
      return await fetch(url, { cache: "no-store" });
    } catch {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
  return fetch(url, { cache: "no-store" });
}

// What a learner reads; the technical reason stays in the workbench.
export const JS_ENGINE_TEXT = Object.freeze({
  absent: "The JavaScript engine is not available here. You can read and write code, but not run it. If your connection was cut, reload the page.",
  notStarted: "The JavaScript engine did not start, so nothing was run. Your code was not sent to the engine. Check your connection, then try again. If your connection works, reload the page: you may need to sign in again.",
});

// Reads the local-only Runner origin configuration. The tracked source file
// contains {"runnerOrigin": null}; only the local integration server/hosted
// configuration may provide a real Runner origin, and it must differ from the
// Academy origin and from the Python Runner origin. Missing/null configuration
// disables the workspace cleanly.
export function loadAtlasJsRunnerConfig() {
  configPromise ??= (async () => {
    try {
      const response = await fetchThroughCut(new URL("./js-runner-origin.json", import.meta.url));
      if (!response.ok) return { status: "unavailable", reason: `JavaScript Runner configuration unavailable (HTTP ${response.status}).` };
      const data = await response.json();
      if (!isRecord(data)) return { status: "unavailable", reason: "JavaScript Runner configuration is invalid." };
      if (data.runnerOrigin === null || data.runnerOrigin === undefined || data.runnerOrigin === "") {
        return { status: "disabled", reason: "No JavaScript Runner origin is configured for this local prototype." };
      }
      if (typeof data.runnerOrigin !== "string") return { status: "unavailable", reason: "JavaScript Runner origin configuration is invalid." };
      let parsed;
      try {
        parsed = new URL(data.runnerOrigin);
      } catch {
        return { status: "unavailable", reason: "JavaScript Runner origin configuration is invalid." };
      }
      if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
        return { status: "unavailable", reason: "JavaScript Runner origin must be a clean http(s) origin." };
      }
      if (!isApprovedJsRunnerOrigin(parsed)) {
        return { status: "unavailable", reason: "JavaScript Runner origin must be a local loopback origin or the approved hosted Runner origin." };
      }
      if (parsed.origin === location.origin) {
        return { status: "unavailable", reason: "JavaScript Runner origin must differ from the Academy origin." };
      }
      const pythonRunnerOrigin = await readPythonRunnerOrigin();
      if (pythonRunnerOrigin && parsed.origin === pythonRunnerOrigin) {
        return { status: "unavailable", reason: "JavaScript Runner origin must differ from the Python Runner origin." };
      }
      const servedSha = typeof data.servedSha === "string" ? data.servedSha.slice(0, 64) : null;
      return { status: "ready", origin: parsed.origin, servedSha };
    } catch {
      return { status: "unavailable", reason: "JavaScript Runner configuration is unavailable." };
    }
  })();
  return configPromise;
}
