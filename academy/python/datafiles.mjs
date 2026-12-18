// Data files of an activity or a project template that are too large to
// ship inside the content modules (Module 4 onwards). They are static files
// under academy/python/, fetched from Academy's own origin only when an
// activity runs or a project is created, then kept for the page's life.
const cache = new Map();
// Resolved when needed: in the single-file preview modules are blob: URLs,
// which cannot be a base (Python does not run there anyway).
const dataRoot = () => {
  try {
    return new URL("./", import.meta.url);
  } catch {
    throw Error("data files are available only when Academy is served (python3 academy/tools/serve-python.py)");
  }
};

export async function loadDataFiles(map = {}) {
  const out = {};
  for (const [name, path] of Object.entries(map)) {
    if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*\.(csv|json|txt|html)$/.test(path)) throw Error("bad data path " + path);
    if (!cache.has(path))
      cache.set(
        path,
        fetch(new URL(path, dataRoot())).then((r) => {
          if (!r.ok) throw Error(`could not load ${path} (${r.status})`);
          return r.text();
        }),
      );
    try {
      out[name] = await cache.get(path);
    } catch (e) {
      cache.delete(path);
      throw e;
    }
  }
  return out;
}
