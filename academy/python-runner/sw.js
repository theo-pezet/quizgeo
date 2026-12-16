// Offline support for the runner: the runtime is precached on install, then
// served cache-first. Versioned cache name; older caches are deleted.
const CACHE = "skilltrail-python-runner-314.0.8-v1";
const CORE = ["index.html", "runner.mjs", "worker.mjs", "harness.py", "pyodide/pyodide.mjs", "pyodide/pyodide.asm.mjs", "pyodide/pyodide.asm.wasm", "pyodide/python_stdlib.zip", "pyodide/pyodide-lock.json"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) =>
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })()),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // config.json is never cached: it says which Academy origins may talk to the runner.
  if (url.origin !== location.origin || e.request.method !== "GET" || url.pathname.endsWith("/config.json")) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(e.request);
    if (res.ok && CORE.some((p) => url.pathname.endsWith("/" + p))) cache.put(e.request, res.clone());
    return res;
  })());
});
