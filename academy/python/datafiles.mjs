// Data files of an activity or a project template that are too large to
// ship inside the content modules (Module 4 onwards). They are static files
// under academy/python/, fetched from Academy's own origin only when an
// activity runs or a project is created, then kept for the page's life.
const cache = new Map();
export const DATA_ROOT = new URL("./", import.meta.url);

export async function loadDataFiles(map = {}) {
  const out = {};
  for (const [name, path] of Object.entries(map)) {
    if (!/^[a-z0-9-]+(\/[a-z0-9-]+)*\.(csv|json|txt)$/.test(path)) throw Error("bad data path " + path);
    if (!cache.has(path))
      cache.set(
        path,
        fetch(new URL(path, DATA_ROOT)).then((r) => {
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
