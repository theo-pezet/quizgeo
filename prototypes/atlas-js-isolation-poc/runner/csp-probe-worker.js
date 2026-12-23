// Test-only CSP probe worker served from the Runner origin. It attempts a
// network fetch to verify that the CSP response header on this worker script
// (connect-src 'self') is actually enforced by the browser. Never used by the
// learner execution path.
self.onmessage = async (event) => {
  const url = event.data && typeof event.data.url === "string" ? event.data.url : "";
  let fetched = false;
  let error = null;
  try {
    await fetch(url, { mode: "cors", cache: "no-store" });
    fetched = true;
  } catch (err) {
    error = String((err && err.name) || err || "error");
  }
  self.postMessage({ v: 1, type: "csp-probe-result", fetched, error });
};
