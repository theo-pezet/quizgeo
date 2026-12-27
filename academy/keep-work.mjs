// Two protections against losing work, which lives in this browser only:
// a reminder for a learner who has never saved a file, and a request to the
// browser not to delete the data when the device runs short of space.

export const FIRST_BACKUP_AFTER = 10; // checked answers

export const firstBackupDue = ({ checked, downloads }) => checked >= FIRST_BACKUP_AFTER && !Object.keys(downloads).length;

// "" when this browser cannot tell; never a promise it did not make.
export async function keepState(storage = globalThis.navigator?.storage) {
  if (typeof storage?.persisted !== "function" || typeof storage.persist !== "function") return "";
  try {
    return (await storage.persisted()) ? "kept" : "ask";
  } catch {
    return "";
  }
}

export async function askToKeep(storage = globalThis.navigator?.storage) {
  try {
    return (await storage.persist()) ? "kept" : "refused";
  } catch {
    return "refused";
  }
}

export const KEEP_TEXT = Object.freeze({
  ask: "When this device runs short of space, the browser may delete your work without asking you.",
  kept: "This browser agreed not to delete your work when the device runs short of space. Clearing its data yourself still removes it.",
  refused: "The browser did not agree. Nothing is lost, but save a file regularly.",
});

// Safari's engine, which every browser of an iPhone or an iPad uses: what a site
// saved is deleted after seven days of use without a visit to that site.
// https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/
export const forgetsAfterAWeek = (agent = globalThis.navigator?.userAgent ?? "") => /AppleWebKit/.test(agent) && !/Chrome|Chromium|Android/.test(agent);
export const WEEK_TEXT = "On iPhone, on iPad and in Safari, the browser deletes what a site saved after seven days of use without opening that site. Before a holiday, or any long break, save a file.";
