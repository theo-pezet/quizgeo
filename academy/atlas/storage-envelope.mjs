// Shared lightweight checks for the raw ATLAS IndexedDB records. Both the
// full storage engine and the read-only summary must refuse the same broken
// envelopes before any document is parsed or shown.
import { ATLAS_STATE_SCHEMA, ATLAS_STATE_VERSION } from "./version.mjs";

export const ATLAS_DB_NAME = "skilltrail-atlas";
export const ATLAS_DB_VERSION = 1;
export const ATLAS_STORE_NAME = "kv";
export const ATLAS_STATE_KEY = "state";
export const ATLAS_META_KEY = "meta";

const unreadable = (message) => Object.assign(Error(message), { name: "AtlasUnreadableError" });
const newer = (message) => Object.assign(Error(message), { name: "AtlasNewerVersionError" });

export function validateAtlasStoredEnvelope({ stateRec = null, meta = null } = {}) {
  if (meta) {
    if (meta.schema !== ATLAS_STATE_SCHEMA) throw unreadable("ATLAS storage metadata has an unexpected schema.");
    if (!Number.isInteger(meta.version) || meta.version < 1) throw unreadable("ATLAS storage metadata has an invalid version.");
    if (meta.version > ATLAS_STATE_VERSION) {
      throw newer("ATLAS state: unsupported version " + meta.version + " (written by a newer version; left untouched)");
    }
    if (meta.version < 1 || ![1, ATLAS_STATE_VERSION].includes(meta.version)) {
      throw unreadable("ATLAS storage uses an older format without a registered migration.");
    }
    if (stateRec && Number.isInteger(meta.rev) && meta.rev !== stateRec.rev) {
      throw unreadable("ATLAS storage metadata does not match the saved document.");
    }
    if (!stateRec && Number.isInteger(meta.rev) && meta.rev > 0) {
      throw unreadable("ATLAS storage metadata points to a missing saved document.");
    }
  }
  if (stateRec) {
    if (typeof stateRec !== "object" || typeof stateRec.text !== "string" || !Number.isInteger(stateRec.rev) || stateRec.rev < 1) {
      throw unreadable("The saved ATLAS document is unreadable.");
    }
  }
  return { stateRec, meta };
}
