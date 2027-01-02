// Offline support for the runner: the runtime is precached on install, then
// served cache-first. Versioned cache name; older caches are deleted.
//
// v2 (QA-001): the page is cached as "./" (what Academy opens), never as
// "index.html". The hosted runner redirects /index.html to /, and v1 cached
// that redirected response: the browser refuses a redirected response for a
// page load, so every start after the first one failed. A redirected
// response is now never stored nor served.
// v3 (QA5): runner.mjs now accepts inert .html project files; bumping the
// cache name makes existing QA4 profiles fetch the updated runner instead of
// keeping the cached QA4 copy (reproduced in the QA4->QA5 upgrade check).
// v4: failed checks say what the code gave (harness.py), and the files that a
// project writes are sent back. python/runner-cache.test.mjs asks for a new name
// when a cached file changes.
// v5 (QA12 INDEPENDENT FINAL FIX 01, D-273): runner.mjs fixes worker-generation
// recovery after a failed initialization (first failure replaced, handshake
// follows the active generation, Stop during initialization). A new cache name
// ensures a QA9 profile (v3) or QA12 rehearsal profile (v4) fetches this runner.
// v6: runner.mjs and worker.mjs no longer count the arrival and start of pandas,
// NumPy or matplotlib in the time of the learner's program.
// v7: worker.mjs says at once that the main file of Python, or a package, was
// lost on the way; a file cut on the way is never stored (Firefox keeps the half
// it received, and Python could not start again).
const CACHE = "skilltrail-python-runner-314.0.8-v7";
const CORE = ["./", "runner.mjs", "worker.mjs", "harness.py", "pyodide/pyodide.mjs", "pyodide/pyodide.asm.mjs", "pyodide/pyodide.asm.wasm", "pyodide/python_stdlib.zip", "pyodide/pyodide-lock.json"];
// How a file cut on the way is seen: Pyodide's files by their size (they change
// only with fetch-pyodide.sh), ours by their last line.
const SIZES = { "pyodide.mjs": 17758, "pyodide.asm.mjs": 1250259, "pyodide.asm.wasm": 9597892, "python_stdlib.zip": 2545550, "pyodide-lock.json": 119077 };
const CORE_PATHS = CORE.map((p) => new URL(p, self.registration.scope).pathname);

async function store(cache, request, res) {
  const size = SIZES[new URL(res.url).pathname.split("/").pop()];
  const body = await res.arrayBuffer();
  if (size ? body.byteLength !== size : !/end of file( -->)?\s*$/.test(new TextDecoder().decode(body))) throw new Error(`runner cache: ${res.url} was cut`);
  // The bytes that were checked: Safari stored nothing from a response read through its clone.
  await cache.put(request, new Response(body, { headers: res.headers }));
}

async function precache() {
  const cache = await caches.open(CACHE);
  for (const p of CORE) {
    const res = await fetch(p, { cache: "no-store" });
    if (!res.ok || res.redirected) throw new Error(`runner precache: ${p} answered ${res.status}${res.redirected ? " after a redirect" : ""}`);
    await store(cache, p, res);
  }
}

self.addEventListener("install", (e) => e.waitUntil(precache().then(() => self.skipWaiting())));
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
    if (hit && !hit.redirected) return hit;
    if (hit) await cache.delete(e.request, { ignoreSearch: true });
    const res = await fetch(e.request);
    if (res.ok && !res.redirected && CORE_PATHS.includes(url.pathname)) e.waitUntil(store(cache, e.request, res.clone()).catch(() => {}));
    return res;
  })());
});
