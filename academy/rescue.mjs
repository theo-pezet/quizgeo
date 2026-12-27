// A way out when the saved Python or ATLAS work cannot be read. The page never
// writes over such a save, so without this the learner could not save anything
// again on this device. As in Finance: download it as it is, or copy it to a
// separate place, check the copy, and start again. Nothing is deleted without
// a checked copy, and only when the learner asks.
import { VERSION as PYTHON_VERSION } from "./python/store.mjs";
import { DB_NAME as PYTHON_DB, LEGACY_KEY } from "./python/idb.mjs";
import { ATLAS_STATE_VERSION } from "./atlas/contract.mjs";

const ATLAS_DB = "skilltrail-atlas"; // atlas/storage.mjs is loaded later, with ATLAS
export const SAVES = Object.freeze({
  python: Object.freeze({ db: PYTHON_DB, version: PYTHON_VERSION, legacy: LEGACY_KEY, name: "Python" }),
  atlas: Object.freeze({ db: ATLAS_DB, version: ATLAS_STATE_VERSION, legacy: null, name: "ATLAS" }),
});
export const ASIDE = "aside-";
const asked = (r) => new Promise((ok, ko) => ((r.onsuccess = () => ok(r.result)), (r.onerror = () => ko(r.error))));
const finished = (tx) => new Promise((ok, ko) => ((tx.oncomplete = () => ok()), (tx.onabort = tx.onerror = () => ko(tx.error ?? Error("interrupted")))));
const open = (idb, name) => {
  const r = idb.open(name, 1);
  r.onupgradeneeded = () => r.result.createObjectStore("kv");
  return asked(r);
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// What is saved, untouched: { state, meta, legacy }.
async function found(db, save, legacyStorage) {
  const kv = db.transaction("kv", "readonly").objectStore("kv");
  const state = asked(kv.get("state")), meta = asked(kv.get("meta"));
  const out = { state: (await state) ?? null, meta: (await meta) ?? null, legacy: null };
  if (!out.state && save.legacy) out.legacy = legacyStorage?.getItem(save.legacy) ?? null;
  return out;
}
const textOf = ({ state, legacy }) => (typeof state?.text === "string" ? state.text : state ? JSON.stringify(state) : legacy);
const isNewer = (text, save) => {
  try {
    return JSON.parse(text).version > save.version;
  } catch {
    return false;
  }
};

export async function readSave(which, { indexedDB: idb = globalThis.indexedDB, legacy = globalThis.localStorage } = {}) {
  const db = await open(idb, SAVES[which].db);
  try {
    return textOf(await found(db, SAVES[which], legacy));
  } finally {
    db.close();
  }
}

export async function setSaveAside(which, { indexedDB: idb = globalThis.indexedDB, legacy = globalThis.localStorage, now = () => new Date().toISOString() } = {}) {
  const save = SAVES[which], db = await open(idb, save.db);
  try {
    const old = await found(db, save, legacy), text = textOf(old);
    if (text == null && !old.meta) throw Error("Nothing is saved here.");
    if (text != null && isNewer(text, save)) throw Error("This work was saved by a newer version of the page. Reload the page: the newer version can read it.");
    const key = ASIDE + now().replace(/[:.]/g, "-");
    let tx = db.transaction("kv", "readwrite");
    tx.objectStore("kv").add(old, key); // add, not put: never over an older copy
    await finished(tx);
    const copy = await asked(db.transaction("kv", "readonly").objectStore("kv").get(key));
    if (!same(copy, old)) throw Error("The copy could not be checked. Nothing was changed.");
    // The original goes only if it is still what was copied.
    tx = db.transaction("kv", "readwrite");
    const kv = tx.objectStore("kv");
    const [state, meta] = await Promise.all([asked(kv.get("state")), asked(kv.get("meta"))]);
    if (!same(state ?? null, old.state) || !same(meta ?? null, old.meta)) {
      tx.abort();
      throw Error("The save changed in another tab. Nothing was changed.");
    }
    kv.delete("state");
    kv.delete("meta");
    await finished(tx);
    if (old.legacy != null && legacy.getItem(save.legacy) === old.legacy) legacy.removeItem(save.legacy);
    return key;
  } finally {
    db.close();
  }
}

export const rescueHtml = (which) => `<div class="section panel" id="rescue-${which}"><h2>Get your ${SAVES[which].name} work moving again</h2>
 <p class="muted">The save on this device cannot be read, and nothing new can be saved until you decide. First download it: somebody may be able to repair it.</p>
 <div class="actions"><button type="button" class="btn primary" data-action="rescue-download-${which}">Download the unreadable save</button><button type="button" class="btn" data-action="rescue-ask-${which}">Set it aside…</button></div>
 <div id="rescueAsk-${which}" hidden><p>The save is copied to a separate place in this browser, and the copy is checked. Then you start again with an empty ${SAVES[which].name} record, and new work is saved. Nothing is deleted. Finance and your other work do not change.</p><div class="actions"><button type="button" class="btn" data-action="rescue-aside-${which}">Set aside and start again</button></div></div>
 <p id="rescueSaid-${which}" role="status"></p></div>`;

// One click on a “rescue-…” button.
export async function rescueAction(action, { writable, download, reload, doc = document }) {
  const [, kind, which] = /^rescue-(download|ask|aside)-(python|atlas)$/.exec(action) ?? [];
  if (!which) return;
  const say = (text) => { doc.getElementById("rescueSaid-" + which).textContent = text; };
  if (kind === "ask") {
    const box = doc.getElementById("rescueAsk-" + which);
    box.hidden = false;
    box.querySelector("button").focus();
    return;
  }
  try {
    if (kind === "download") {
      const text = await readSave(which);
      if (text == null) return say("Nothing is saved here.");
      download(`skilltrail-${which}-unreadable-save.txt`, text);
      return say("Downloaded, exactly as it is saved here. Keep this file.");
    }
    if (!writable()) return say("Another tab is saving your work. Close the other Academy tabs, reload this one, and try again.");
    await setSaveAside(which);
    reload();
  } catch (e) {
    say("Not done: " + (e?.message ?? e));
  }
}
