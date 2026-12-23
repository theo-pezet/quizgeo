// Explicit local-only preview switch for the ATLAS prototype. This is a
// product deactivation mechanism, not authentication or a security boundary:
// it prevents accidental exposure in a normal hosted build; server-side
// packaging/access controls remain the real release boundary.

export const ATLAS_LOCAL_QUERY_PARAM = "atlas";
export const ATLAS_LOCAL_QUERY_VALUE = "1";
// Experimental JavaScript workspace: requires normal local ATLAS activation
// AND a second explicit opt-in (?atlas=1&atlas-js=1 on loopback only).
export const ATLAS_JS_QUERY_PARAM = "atlas-js";
export const ATLAS_JS_QUERY_VALUE = "1";

export function isLocalDevelopmentHost(hostname) {
  const host = String(hostname ?? "").toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]";
}

// Disabled by default. Requires BOTH a genuine local development origin
// (http/https on localhost/loopback) AND an explicit `?atlas=1` opt-in.
export function isAtlasPreviewEnabled(locationLike = globalThis.location) {
  if (!locationLike) return false;
  const protocol = String(locationLike.protocol ?? "").toLowerCase();
  if (protocol !== "http:" && protocol !== "https:") return false;
  if (!isLocalDevelopmentHost(locationLike.hostname)) return false;
  const search = String(locationLike.search ?? "");
  const params = new URLSearchParams(search);
  return params.get(ATLAS_LOCAL_QUERY_PARAM) === ATLAS_LOCAL_QUERY_VALUE;
}

// Explicit local experimental JavaScript workspace request. It never enables
// JavaScript on its own and requires a valid Runner origin configuration
// (js-runner-origin.json) before any workspace or iframe is offered.
export function isAtlasJsWorkspaceRequested(locationLike = globalThis.location) {
  if (!isAtlasPreviewEnabled(locationLike)) return false;
  const params = new URLSearchParams(String(locationLike.search ?? ""));
  return params.get(ATLAS_JS_QUERY_PARAM) === ATLAS_JS_QUERY_VALUE;
}
