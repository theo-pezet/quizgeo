// Explicit local-only preview switch for the ATLAS prototype. This is a
// product deactivation mechanism, not authentication or a security boundary:
// it prevents accidental exposure in a normal hosted build; server-side
// packaging/access controls remain the real release boundary.

import { ATLAS_HOSTED } from "./hosted.mjs";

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

function cleanHttpsOrigin(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value && !isLocalDevelopmentHost(url.hostname) ? value : null;
  } catch {
    return null;
  }
}

// Returns the approved hosted descriptor only when the page really runs on the
// exact https origin packaged by build-qa.py. Any malformed descriptor, other
// host, sibling subdomain, port or scheme fails closed.
export function atlasHostedConfig(locationLike = globalThis.location, hosted = ATLAS_HOSTED) {
  if (!locationLike || !hosted || typeof hosted !== "object") return null;
  const academyOrigin = cleanHttpsOrigin(hosted.academyOrigin);
  const jsRunnerOrigin = cleanHttpsOrigin(hosted.jsRunnerOrigin);
  if (!academyOrigin || !jsRunnerOrigin || academyOrigin === jsRunnerOrigin) return null;
  if (locationLike.origin !== academyOrigin) return null;
  return Object.freeze({ academyOrigin, jsRunnerOrigin });
}

export function isAtlasHosted(locationLike = globalThis.location, hosted = ATLAS_HOSTED) {
  return atlasHostedConfig(locationLike, hosted) !== null;
}

// A JavaScript Runner origin is acceptable on loopback for local development,
// or when it is exactly the origin packaged for the approved hosted page.
export function isApprovedJsRunnerOrigin(url, locationLike = globalThis.location, hosted = ATLAS_HOSTED) {
  const config = atlasHostedConfig(locationLike, hosted);
  if (config) return url.origin === config.jsRunnerOrigin;
  return isLocalDevelopmentHost(url.hostname);
}

// Disabled by default. Requires BOTH a genuine local development origin
// (http/https on localhost/loopback) AND an explicit `?atlas=1` opt-in, or the
// exact approved hosted origin packaged in hosted.mjs.
export function isAtlasPreviewEnabled(locationLike = globalThis.location, hosted = ATLAS_HOSTED) {
  if (!locationLike) return false;
  if (isAtlasHosted(locationLike, hosted)) return true;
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
export function isAtlasJsWorkspaceRequested(locationLike = globalThis.location, hosted = ATLAS_HOSTED) {
  if (isAtlasHosted(locationLike, hosted)) return true;
  if (!isAtlasPreviewEnabled(locationLike)) return false;
  const params = new URLSearchParams(String(locationLike.search ?? ""));
  return params.get(ATLAS_JS_QUERY_PARAM) === ATLAS_JS_QUERY_VALUE;
}
