// Bounded ZIP reader for importing a Python project (no dependency).
//
// Nothing in the archive is trusted: sizes written in its headers are only
// used to refuse early; the real limits are enforced while decompressing
// (the stream is stopped as soon as a file or the total goes over), so a
// "zip bomb" costs at most the limits below. Refused: encrypted entries,
// ZIP64, methods other than stored (0) and deflate (8), absolute paths,
// "..", backslashes, links and other special entries, names that collide
// once letter case is ignored, files that are not valid UTF-8 text, and
// paths the project rules refuse (python/projects.mjs checkPath).
//
// Returns { files: { path: text }, skipped: [names], root, entry } (entry: the
// file to run named by one of our own exports, else null) or throws an
// Error whose message can be shown as is.

import { checkPath, PROJECT_LIMITS, typeOf } from "./projects.mjs";

export const UNZIP_LIMITS = Object.freeze({
  archiveBytes: 6_000_000,
  entries: 200, // directory and ignored entries included
  files: PROJECT_LIMITS.files,
  totalBytes: PROJECT_LIMITS.totalChars,
  ratio: 200, // uncompressed / compressed, per file, above 64 KB
});

// Added to our exports next to the files of the project: read, never counted or kept.
const MANIFEST = "skilltrail-project.json";
function entryIn(text, files) {
  try {
    const { entry } = JSON.parse(text);
    return typeof entry === "string" && Object.hasOwn(files, entry) && typeOf(entry) === "python" ? entry : null;
  } catch {
    return null;
  }
}

const LEAVE_OUT = "If the folder has a .venv, make the .zip without it.";

const IGNORED = (name) => /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|__pycache__|\.ipynb_checkpoints|\.pytest_cache|\.venv|\.git|\.gitignore|\.vscode|\.idea)(\/|$)/.test(name) || /\.pyc$/.test(name);

export async function unzipProject(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  if (bytes.length > UNZIP_LIMITS.archiveBytes) throw Error(`This file is larger than ${UNZIP_LIMITS.archiveBytes / 1e6} MB. ${LEAVE_OUT}`);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // End of central directory: in the last 22 + 65535 bytes.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--)
    if (dv.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  if (eocd < 0) throw Error("This is not a .zip file.");
  const count = dv.getUint16(eocd + 10, true);
  const cdSize = dv.getUint32(eocd + 12, true);
  const cdOffset = dv.getUint32(eocd + 16, true);
  if (count === 0xffff || cdOffset === 0xffffffff) throw Error("ZIP64 archives are not supported.");
  if (count > UNZIP_LIMITS.entries) throw Error(`Too many entries in this archive (${count}; at most ${UNZIP_LIMITS.entries}). ${LEAVE_OUT}`);
  if (cdOffset + cdSize > eocd) throw Error("This archive is damaged.");
  const dec = new TextDecoder("utf-8", { fatal: true });
  const entries = [];
  let p = cdOffset;
  for (let n = 0; n < count; n++) {
    if (p + 46 > eocd || dv.getUint32(p, true) !== 0x02014b50) throw Error("This archive is damaged.");
    const flags = dv.getUint16(p + 8, true);
    const method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const usize = dv.getUint32(p + 24, true);
    const nlen = dv.getUint16(p + 28, true);
    const xlen = dv.getUint16(p + 30, true);
    const clen = dv.getUint16(p + 32, true);
    const madeBy = dv.getUint16(p + 4, true) >> 8;
    const external = dv.getUint32(p + 38, true);
    const local = dv.getUint32(p + 42, true);
    let name;
    try {
      name = dec.decode(bytes.subarray(p + 46, p + 46 + nlen));
    } catch {
      throw Error("A file name in this archive is not valid text.");
    }
    entries.push({ name, flags, method, csize, usize, local, unixMode: madeBy === 3 ? external >>> 16 : 0 });
    p += 46 + nlen + xlen + clen;
  }
  const kept = [];
  const skipped = [];
  for (const e of entries) {
    if (e.name.includes("\\") || e.name.startsWith("/") || /^[A-Za-z]:/.test(e.name) || e.name.split("/").some((x) => x === ".."))
      throw Error(`Refused: “${e.name.slice(0, 80)}” points outside the project.`);
    if (e.name.endsWith("/") || IGNORED(e.name)) {
      skipped.push(e.name);
      continue;
    }
    const type = e.unixMode & 0o170000;
    if (type && type !== 0o100000) throw Error(`Refused: “${e.name.slice(0, 80)}” is a link or a special file.`);
    if (e.flags & 1) throw Error("Encrypted archives are not supported.");
    if (e.method !== 0 && e.method !== 8) throw Error(`“${e.name.slice(0, 80)}” uses a compression this page cannot read.`);
    kept.push(e);
  }
  // A single top folder (as in our exports: campaign_report/main.py) is removed.
  const tops = new Set(kept.map((e) => (e.name.includes("/") ? e.name.split("/")[0] : "")));
  const root = tops.size === 1 && !tops.has("") ? [...tops][0] : "";
  const files = {};
  let manifest = null;
  const lower = new Set();
  let total = 0;
  for (const e of kept) {
    const path = root ? e.name.slice(root.length + 1) : e.name;
    const bad = checkPath(path);
    if (bad) throw Error(`Refused: “${path.slice(0, 80)}”: ${bad}.`);
    if (lower.has(path.toLowerCase())) throw Error(`Refused: two files are named “${path}” (letter case aside).`);
    lower.add(path.toLowerCase());
    if (path !== MANIFEST && Object.keys(files).length >= UNZIP_LIMITS.files) throw Error(`At most ${UNZIP_LIMITS.files} files per project.`);
    const cap = typeOf(path) === "data" ? PROJECT_LIMITS.dataChars : PROJECT_LIMITS.fileChars;
    if (e.usize > cap) throw Error(`“${path}” is too large (${e.usize} bytes).`);
    if (e.usize > 65536 && e.csize > 0 && e.usize / e.csize > UNZIP_LIMITS.ratio) throw Error(`“${path}” is suspiciously compressed: refused.`);
    if (dv.getUint32(e.local, true) !== 0x04034b50) throw Error("This archive is damaged.");
    const start = e.local + 30 + dv.getUint16(e.local + 26, true) + dv.getUint16(e.local + 28, true);
    if (start + e.csize > bytes.length) throw Error("This archive is damaged.");
    const raw = bytes.subarray(start, start + e.csize);
    const data = e.method === 0 ? raw : await inflate(raw, Math.min(cap, UNZIP_LIMITS.totalBytes - total), path);
    if (data.length > cap) throw Error(`“${path}” is too large.`);
    total += data.length;
    if (total > UNZIP_LIMITS.totalBytes) throw Error("This project is too large once unpacked.");
    try {
      const text = dec.decode(data);
      if (path === MANIFEST) manifest = text;
      else files[path] = text;
    } catch {
      throw Error(`“${path}” is not UTF-8 text.${path.endsWith(".csv") ? " In your spreadsheet, save it again as “CSV UTF-8”, then make the .zip again." : ""}`);
    }
  }
  if (!Object.keys(files).length) throw Error("No project file found in this archive.");
  return { files, skipped, root, entry: manifest === null ? null : entryIn(manifest, files) };
}

// Inflates with the browser's own decompressor and stops past `cap` bytes,
// whatever the archive claims.
async function inflate(raw, cap, path) {
  const reader = new Blob([raw]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
  const parts = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > cap) {
        await reader.cancel().catch(() => {});
        throw Error(`“${path}” is too large once unpacked: refused.`);
      }
      parts.push(value);
    }
  } catch (e) {
    if (/too large/.test(e.message)) throw e;
    throw Error(`“${path}” could not be unpacked (damaged archive).`);
  }
  const out = new Uint8Array(size);
  let i = 0;
  for (const part of parts) out.set(part, i), (i += part.length);
  return out;
}
