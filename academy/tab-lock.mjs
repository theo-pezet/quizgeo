// One tab writes at a time. The others wait for the lock, and may ask the tab
// that holds it to give it up: it saves first, then reloads itself read-only.
// Nothing is taken by force, so two tabs can never write together.

const LOCK = "skilltrail.finance.v2";
const CHANNEL = "skilltrail.academy.tabs";
export const ANSWER_MS = 4000;
// The tab that takes over reloads to read what was saved, which frees the lock
// for a moment. The tabs that let it pass wait until it says it is writing.
const HANDOVER_MS = 15000;
const HANDOVER_KEY = "skilltrail.academy.tab.handover";

// start(writable): called once. free(asked): the lock is now held here, but
// this page may be out of date. leave(force): save, then answer "leaving",
// "unsaved" or "busy"; go(): reload.
export function openTabLock({ start, free, leave, go, locks = navigator.locks, Channel = globalThis.BroadcastChannel }) {
  const me = crypto.randomUUID();
  const channel = typeof Channel === "function" ? new Channel(CHANNEL) : null;
  let writable = false;
  let asking = null;
  let queue = null; // the waiting request, or the lock held without writing
  const untilLeaving = () => new Promise((resolve) => addEventListener("pagehide", resolve, { once: true }));

  function wait() {
    const mine = (queue = { abort: new AbortController(), release: null });
    locks
      .request(LOCK, { signal: mine.abort.signal }, () => {
        const asked = Boolean(asking);
        asking?.settle("done");
        free(asked);
        return Promise.race([untilLeaving(), new Promise((resolve) => (mine.release = resolve))]);
      })
      .catch(() => {});
  }
  let resume = null;
  function waitLater() {
    clearTimeout(resume?.timer);
    const go = () => {
      clearTimeout(resume?.timer);
      resume = null;
      wait();
    };
    resume = { go, timer: setTimeout(go, HANDOVER_MS) };
  }
  function letPass() {
    const old = queue;
    if (!old || asking) return;
    old.abort.abort();
    old.release?.();
    queue = null;
    waitLater();
  }

  if (channel)
    channel.onmessage = async ({ data }) => {
      if (data?.type === "ask" && data.from !== me) {
        if (!writable) return letPass(); // the tab that asked goes first
        const answer = await leave(data.force === true).catch(() => "unsaved");
        channel.postMessage({ type: "answer", to: data.from, answer });
        if (answer === "leaving") {
          mark(true);
          go();
        }
      } else if (data?.type === "writing" && data.from !== me) resume?.go();
      else if (data?.type === "answer" && data.to === me && data.answer !== "leaving") asking?.settle(data.answer);
    };

  // True once after this tab gave the lock up.
  function mark(set) {
    try {
      const was = sessionStorage.getItem(HANDOVER_KEY) !== null;
      if (set) sessionStorage.setItem(HANDOVER_KEY, "1");
      else sessionStorage.removeItem(HANDOVER_KEY);
      return was;
    } catch {
      return false;
    }
  }

  if (mark(false)) {
    waitLater();
    start(false);
  } else
    locks
      .request(LOCK, { ifAvailable: true }, (lock) => {
        writable = Boolean(lock);
        start(writable);
        if (!lock) return wait();
        channel?.postMessage({ type: "writing", from: me });
        return untilLeaving();
      })
      .catch(() => start(false));

  // Resolves to "done" (free() was called), "unsaved", "busy" or "silent".
  return {
    ask(force = false) {
      if (!channel) return Promise.resolve("silent");
      if (asking) return asking.answer;
      const request = {};
      request.answer = new Promise((resolve) => {
        const timer = setTimeout(() => request.settle("silent"), ANSWER_MS);
        request.settle = (answer) => {
          clearTimeout(timer);
          asking = null;
          resolve(answer);
        };
      });
      asking = request;
      resume?.go();
      channel.postMessage({ type: "ask", from: me, force });
      return request.answer;
    },
  };
}
