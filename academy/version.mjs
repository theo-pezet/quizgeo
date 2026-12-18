// UX-003: identify the loaded Skilltrail Academy build without secrets,
// telemetry or external calls. In QA bundles, build-qa.py generates
// version.json from the pinned release metadata. Local builds carry an
// explicit {"release":"local"} marker (or no file at all in standalone mode).
export const VERSION_SCHEMA = "skilltrail.academy.version";
export const VERSION_FORMAT = 1;
export const LOCAL_VERSION_LABEL = "Version locale non packagée";
export const INVALID_VERSION_LABEL = "Version non vérifiée";

const SHA = /^[0-9a-f]{40}$/;
const RELEASE = /^[a-z0-9][a-z0-9-]{0,19}$/;
const PACKAGE = /^[a-z0-9][a-z0-9-]{0,39}$/;

export function parseVersion(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  if (value.schema !== VERSION_SCHEMA || value.version !== VERSION_FORMAT) return null;
  if (typeof value.release !== "string" || !RELEASE.test(value.release) || value.release === "local") return null;
  if (typeof value.source !== "string" || !SHA.test(value.source)) return null;
  if (typeof value.product !== "string" || !SHA.test(value.product)) return null;
  if (typeof value.pyodide !== "string" || !value.pyodide.trim() || value.pyodide.length > 40) return null;
  if (!Array.isArray(value.packages) || value.packages.length > 20 || !value.packages.every((p) => typeof p === "string" && PACKAGE.test(p))) return null;
  return Object.freeze({
    schema: VERSION_SCHEMA,
    version: VERSION_FORMAT,
    release: value.release,
    source: value.source,
    product: value.product,
    pyodide: value.pyodide,
    packages: Object.freeze([...value.packages]),
  });
}

export function formatVersion(meta, state = "packaged") {
  const parsed = parseVersion(meta);
  if (parsed) {
    const release = parsed.release.toUpperCase();
    return {
      state: "packaged",
      text: `${release} · source ${parsed.source.slice(0, 8)} · produit ${parsed.product.slice(0, 8)}`,
      title: `Version ${release} — source ${parsed.source} — produit ${parsed.product} — Pyodide ${parsed.pyodide} — packages: ${parsed.packages.join(", ") || "none"}`,
    };
  }
  if (state === "invalid") {
    return {
      state: "invalid",
      text: INVALID_VERSION_LABEL,
      title: "Fichier version.json présent mais invalide : aucune version packagée vérifiée.",
    };
  }
  return {
    state: "local",
    text: LOCAL_VERSION_LABEL,
    title: "Build local ou fichier version.json absent : aucune version packagée vérifiée.",
  };
}

export async function loadVersion({ fetchImpl = globalThis.fetch, base = import.meta.url } = {}) {
  try {
    const url = new URL("./version.json", base);
    const res = await fetchImpl(url, { cache: "no-store" });
    if (!res || !res.ok) return { state: "local", meta: null };
    let data;
    try {
      data = await res.json();
    } catch {
      return { state: "invalid", meta: null };
    }
    if (data && typeof data === "object" && !Array.isArray(data) && data.schema === VERSION_SCHEMA && data.version === VERSION_FORMAT && data.release === "local") {
      return { state: "local", meta: null };
    }
    const meta = parseVersion(data);
    return meta ? { state: "packaged", meta } : { state: "invalid", meta: null };
  } catch {
    return { state: "local", meta: null };
  }
}

export function showVersion(el, loaded) {
  if (!el) return;
  const info = formatVersion(loaded?.meta ?? null, loaded?.state);
  el.textContent = info.text;
  el.title = info.title;
  el.dataset.versionState = info.state;
}
