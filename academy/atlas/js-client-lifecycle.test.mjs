// ATLAS JS INTEGRATION REVIEW 01 — JSI-004 lifecycle tests with a simulated
// transport. They exercise the real Academy client module in Node by replacing
// only the browser transport globals (iframe document, window messages,
// MessageChannel, timers, fetch config); no learner code is evaluated here.
import test from "node:test";
import assert from "node:assert/strict";

import {
  createAtlasJsClient,
  ATLAS_JS_PROTOCOL,
  ATLAS_JS_ENGINE,
  ATLAS_JS_HANDSHAKE_TIMEOUT_MS,
} from "./js-client.mjs";

const REAL_SET_TIMEOUT = globalThis.setTimeout.bind(globalThis);
const ACADEMY_ORIGIN = "http://127.0.0.1:18795";
const RUNNER_ORIGIN = "http://localhost:18797";
const SERVED_SHA = "b".repeat(40);

function handshake(type) {
  return {
    v: 1,
    type,
    protocol: ATLAS_JS_PROTOCOL,
    engine: ATLAS_JS_ENGINE,
    limits: { timeoutMs: 1000 },
    runner: { workerReadyMs: 7 },
  };
}

const validReady = () => handshake("ready");
const validConnected = () => handshake("connected");
const validResult = (id, kind) => ({
  v: 1,
  type: "result",
  id,
  kind,
  status: "ok",
  console: [],
  snapshotHtml: '<main id="root"></main>',
  elements: [],
  error: null,
  timings: { executeMs: 1, totalMs: 2 },
});

async function settle() {
  for (let i = 0; i < 12; i++) await Promise.resolve();
}

async function waitFor(predicate, attempts = 200) {
  for (let i = 0; i < attempts; i++) {
    if (predicate()) return;
    await Promise.resolve();
  }
  throw Error("microtask wait did not become ready");
}

async function outcomeWithin(promise, wallMs = 400) {
  return Promise.race([
    promise.then(
      (value) => ({ status: "resolved", value }),
      (error) => ({ status: "rejected", error }),
    ),
    new Promise((resolve) => {
      REAL_SET_TIMEOUT(() => resolve({ status: "pending" }), wallMs);
    }),
  ]);
}

async function expectRejected(promise, pattern, wallMs = 400) {
  const outcome = await outcomeWithin(promise, wallMs);
  assert.notEqual(outcome.status, "pending", "the start/command promise stayed pending instead of failing explicitly");
  assert.equal(outcome.status, "rejected", `expected rejection ${pattern}, got ${JSON.stringify(outcome)}`);
  assert.match(String(outcome.error?.message ?? outcome.error), pattern);
  return outcome.error;
}

async function expectResolved(promise, wallMs = 400) {
  const outcome = await outcomeWithin(promise, wallMs);
  assert.notEqual(outcome.status, "pending", "the promise stayed pending instead of resolving");
  assert.equal(outcome.status, "resolved", `expected resolution, got ${outcome.error?.message ?? outcome.status}`);
  return outcome.value;
}

function createFakeEnv() {
  const keys = [
    "location",
    "fetch",
    "document",
    "addEventListener",
    "removeEventListener",
    "MessageChannel",
    "setTimeout",
    "clearTimeout",
    "setInterval",
    "clearInterval",
  ];
  const saved = new Map(keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));

  let nowMs = 0;
  let nextTimerId = 1;
  const timers = new Map();
  const scheduled = [];
  function addTimer(kind, fn, delay) {
    const ms = Number(delay) || 0;
    const id = nextTimerId++;
    timers.set(id, {
      id,
      kind,
      fn,
      delay: ms,
      due: nowMs + ms,
      interval: kind === "interval" ? Math.max(1, ms) : null,
    });
    scheduled.push({ kind, delay: ms });
    return id;
  }
  function clearTimer(id) {
    timers.delete(id);
  }
  function tick(ms) {
    const target = nowMs + ms;
    for (;;) {
      const due = [...timers.values()]
        .filter((entry) => entry.due <= target)
        .sort((a, b) => a.due - b.due || a.id - b.id)[0];
      if (!due) break;
      nowMs = due.due;
      if (due.kind === "interval") {
        due.due += due.interval;
        due.fn();
      } else {
        timers.delete(due.id);
        due.fn();
      }
    }
    nowMs = target;
  }

  const frames = [];
  const channels = [];
  const windowListeners = new Set();
  const postedToFrame = [];

  class FakePort {
    constructor(channel, name) {
      this.channel = channel;
      this.name = name;
      this.onmessage = null;
      this.closed = false;
      this.started = false;
      this.posted = [];
    }
    start() {
      this.started = true;
    }
    close() {
      this.closed = true;
    }
    postMessage(data, transfer) {
      this.posted.push({ data, transfer });
      this.channel.posted.push({ from: this.name, data, transfer });
    }
  }

  class FakeMessageChannel {
    constructor() {
      this.posted = [];
      this.port1 = new FakePort(this, "port1");
      this.port2 = new FakePort(this, "port2");
      channels.push(this);
    }
  }

  function makeFrame() {
    const frame = {
      attrs: {},
      listeners: {},
      removed: false,
      id: "",
      title: "",
      hidden: false,
      src: "",
      postedMessages: [],
      connectPort2: null,
      contentWindow: {
        posted: [],
        postMessage(data, target, transfer) {
          const entry = { data, target, transfer };
          this.posted.push(entry);
          frame.postedMessages.push(entry);
          postedToFrame.push(entry);
          if (data && data.type === "connect" && Array.isArray(transfer)) frame.connectPort2 = transfer[0];
        },
      },
      setAttribute(name, value) {
        this.attrs[name] = String(value);
      },
      addEventListener(type, fn) {
        (this.listeners[type] ||= []).push(fn);
      },
      remove() {
        this.removed = true;
      },
      dispatch(type, event = {}) {
        for (const fn of [...(this.listeners[type] || [])]) fn(event);
      },
      simulateReady(data = validReady()) {
        for (const listener of [...windowListeners]) {
          listener({ source: this.contentWindow, origin: RUNNER_ORIGIN, data });
        }
      },
    };
    frames.push(frame);
    return frame;
  }

  Object.defineProperty(globalThis, "location", { value: { origin: ACADEMY_ORIGIN }, configurable: true, writable: true });
  Object.defineProperty(globalThis, "fetch", {
    value: async (url) => {
      const text = String(url);
      if (text.includes("js-runner-origin.json")) {
        return { ok: true, status: 200, json: async () => ({ runnerOrigin: RUNNER_ORIGIN, servedSha: SERVED_SHA }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "document", {
    value: {
      createElement(tag) {
        assert.equal(tag, "iframe");
        return makeFrame();
      },
      body: { append() {} },
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "addEventListener", {
    value: (type, listener) => {
      if (type === "message") windowListeners.add(listener);
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "removeEventListener", {
    value: (type, listener) => {
      if (type === "message") windowListeners.delete(listener);
    },
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, "MessageChannel", { value: FakeMessageChannel, configurable: true, writable: true });
  Object.defineProperty(globalThis, "setTimeout", { value: (fn, ms) => addTimer("timeout", fn, ms), configurable: true, writable: true });
  Object.defineProperty(globalThis, "clearTimeout", { value: clearTimer, configurable: true, writable: true });
  Object.defineProperty(globalThis, "setInterval", { value: (fn, ms) => addTimer("interval", fn, ms), configurable: true, writable: true });
  Object.defineProperty(globalThis, "clearInterval", { value: clearTimer, configurable: true, writable: true });

  return {
    frames,
    channels,
    windowListeners,
    postedToFrame,
    scheduled,
    tick,
    pending: () => [...timers.values()],
    pendingTimeouts: () => [...timers.values()].filter((entry) => entry.kind === "timeout"),
    pendingIntervals: () => [...timers.values()].filter((entry) => entry.kind === "interval"),
    lastFrame: () => frames[frames.length - 1],
    lastChannel: () => channels[channels.length - 1],
    startRunnerMessage(frame, data) {
      for (const listener of [...windowListeners]) {
        listener({ source: frame.contentWindow, origin: RUNNER_ORIGIN, data });
      }
    },
    deliverFromRunner(data) {
      const channel = this.lastChannel();
      assert.ok(channel, "no MessageChannel created");
      const handler = channel.port1.onmessage;
      assert.equal(typeof handler, "function", "host port is not wired");
      handler({ data });
    },
    restore() {
      for (const [key, descriptor] of saved) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else delete globalThis[key];
      }
    },
  };
}

async function beginHandshake(client, env, expectedFrames) {
  const promise = client.start();
  await waitFor(() => env.frames.length === expectedFrames);
  await settle();
  const frame = env.lastFrame();
  assert.ok(frame, "start() did not create the Runner iframe");
  return { promise, frame };
}

async function connectValid(client, env, expectedFrames) {
  const attempt = await beginHandshake(client, env, expectedFrames);
  attempt.frame.dispatch("load");
  attempt.frame.simulateReady();
  await settle();
  env.deliverFromRunner(validConnected());
  const info = await expectResolved(attempt.promise);
  assert.equal(client.connected(), true);
  return { ...attempt, info };
}

test("JSI-004 handshake timeout stays armed after ready until connected; silence after ready fails and reconnects", async (t) => {
  const env = createFakeEnv();
  const client = createAtlasJsClient();
  t.after(() => {
    try {
      client.destroy();
    } catch {}
    env.restore();
  });
  assert.equal(ATLAS_JS_HANDSHAKE_TIMEOUT_MS, 15000);

  const first = await beginHandshake(client, env, 1);
  assert.equal(env.pendingTimeouts().length, 1);
  assert.equal(env.pendingTimeouts()[0].delay, 15000);
  first.frame.dispatch("load");
  assert.equal(env.pendingIntervals().length, 1);
  first.frame.simulateReady();
  await settle();
  assert.equal(client.connected(), false, "ready alone must not mark the connection active");
  assert.equal(env.pendingIntervals().length, 0, "hello interval stops after a valid ready");
  assert.equal(env.pendingTimeouts().length, 1, "handshake timeout must stay armed until connected");
  assert.equal(env.pendingTimeouts()[0].delay, 15000);

  env.tick(15000);
  await expectRejected(first.promise, /did not complete the handshake within 15 s/i);
  assert.equal(client.connected(), false);
  assert.equal(first.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);

  const second = await beginHandshake(client, env, 2);
  assert.notEqual(second.frame, first.frame);
  second.frame.dispatch("load");
  second.frame.simulateReady();
  await settle();
  env.deliverFromRunner(validConnected());
  const info = await expectResolved(second.promise);
  assert.equal(info.origin, RUNNER_ORIGIN);
  assert.equal(info.servedSha, SERVED_SHA);
  assert.equal(client.connected(), true);
  assert.equal(env.pending().length, 0);
  assert.equal(second.frame.removed, false);
  client.destroy();
  assert.equal(second.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
});

test("JSI-004 silence before ready times out and frame error fails explicitly; both reconnect", async (t) => {
  const env = createFakeEnv();
  const client = createAtlasJsClient();
  t.after(() => {
    try {
      client.destroy();
    } catch {}
    env.restore();
  });

  const silent = await beginHandshake(client, env, 1);
  silent.frame.dispatch("load");
  assert.equal(env.pendingIntervals().length, 1);
  env.tick(15000);
  await expectRejected(silent.promise, /did not complete the handshake within 15 s/i);
  assert.equal(silent.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0, "hello interval and handshake timeout must be cleared after failure");

  const connected = await connectValid(client, env, 2);
  client.destroy();
  assert.equal(connected.frame.removed, true);
  assert.equal(env.pending().length, 0);

  // Fresh client for the inaccessible page (iframe error event), then recovery.
  const client2 = createAtlasJsClient();
  t.after(() => {
    try {
      client2.destroy();
    } catch {}
  });
  const broken = await beginHandshake(client2, env, 3);
  broken.frame.dispatch("error");
  await expectRejected(broken.promise, /could not be opened/i);
  assert.equal(broken.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  const recovered = await connectValid(client2, env, 4);
  assert.equal(recovered.info.origin, RUNNER_ORIGIN);
  client2.destroy();
});

test("JSI-004 malformed ready/connected handshakes fail explicitly, clean up and recover", async (t) => {
  const env = createFakeEnv();
  const client = createAtlasJsClient();
  t.after(() => {
    try {
      client.destroy();
    } catch {}
    env.restore();
  });

  const first = await beginHandshake(client, env, 1);
  first.frame.dispatch("load");
  first.frame.simulateReady({ ...validReady(), engine: "tampered" });
  await expectRejected(first.promise, /invalid ready handshake/i);
  assert.equal(first.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);

  const second = await beginHandshake(client, env, 2);
  second.frame.dispatch("load");
  second.frame.simulateReady();
  await settle();
  assert.equal(env.pendingTimeouts().length, 1);
  env.deliverFromRunner({ ...validConnected(), extra: "tampered" });
  await expectRejected(second.promise, /invalid connected handshake/i);
  const secondChannel = env.channels[env.channels.length - 1];
  assert.equal(secondChannel.port1.closed, true);
  assert.equal(secondChannel.port1.onmessage, null);
  assert.equal(second.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  assert.equal(client.connected(), false);

  const third = await connectValid(client, env, 3);
  assert.equal(third.info.origin, RUNNER_ORIGIN);
  client.destroy();
});

test("JSI-004 cancellation during connection via reset cleans up; late messages and stale results are ignored", async (t) => {
  const env = createFakeEnv();
  const client = createAtlasJsClient();
  t.after(() => {
    try {
      client.destroy();
    } catch {}
    env.restore();
  });

  // Cancel before ready.
  const early = await beginHandshake(client, env, 1);
  assert.equal(client.reset(), true);
  await expectRejected(early.promise, /Execution session reset/i);
  assert.equal(early.frame.removed, true);
  assert.equal(early.frame.src !== "", true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  assert.equal(client.connected(), false);

  // Cancel after ready but before connected.
  const waiting = await beginHandshake(client, env, 2);
  waiting.frame.simulateReady();
  await settle();
  const waitingChannel = env.lastChannel();
  const staleHandler = waitingChannel.port1.onmessage;
  assert.equal(env.pendingTimeouts().length, 1);
  assert.equal(client.reset(), true);
  await expectRejected(waiting.promise, /Execution session reset/i);
  assert.equal(waiting.frame.removed, true);
  assert.equal(waitingChannel.port1.closed, true);
  assert.equal(waitingChannel.port1.onmessage, null);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  // A late message delivered through an already cancelled port does nothing.
  assert.doesNotThrow(() => staleHandler({ data: validResult("js-run-stale", "run") }));

  // Reconnect after the cancellation, run a command, reset while it is in
  // flight and ensure the late result is not delivered; a fresh run works.
  const live = await connectValid(client, env, 3);
  const runPromise = client.run({ code: "console.log('late');" });
  await settle();
  const liveChannel = env.lastChannel();
  const sent = liveChannel.port1.posted[liveChannel.port1.posted.length - 1].data;
  assert.equal(sent.type, "run");
  const liveHandler = liveChannel.port1.onmessage;
  assert.equal(client.reset(), true);
  const resetOutcome = await expectResolved(runPromise);
  assert.equal(resetOutcome.type, "reset");
  assert.equal(resetOutcome.reason, "reset");
  assert.equal(live.frame.removed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  assert.doesNotThrow(() => liveHandler({ data: validResult(sent.id, "run") }));
  assert.equal(client.connected(), false);

  await connectValid(client, env, 4);
  const run2 = client.run({ code: "console.log('fresh');" });
  await settle();
  const channel2 = env.lastChannel();
  const sent2 = channel2.port1.posted[channel2.port1.posted.length - 1].data;
  assert.equal(sent2.type, "run");
  env.deliverFromRunner(validResult(sent2.id, "run"));
  const result2 = await expectResolved(run2);
  assert.equal(result2.type, "result");
  assert.equal(result2.result.status, "ok");
  assert.equal(result2.result.id, sent2.id);
  assert.equal(env.windowListeners.size, 1);
  client.destroy();
  assert.equal(env.windowListeners.size, 0);
});

test("JSI-004 destroy during handshake (workspace close) cancels cleanly and a new client connects", async (t) => {
  const env = createFakeEnv();
  const closing = createAtlasJsClient();
  t.after(() => env.restore());
  const attempt = await beginHandshake(closing, env, 1);
  attempt.frame.simulateReady();
  await settle();
  const channel = env.lastChannel();
  assert.equal(env.pendingTimeouts().length, 1);
  closing.destroy();
  await expectRejected(attempt.promise, /JavaScript client destroyed/i);
  assert.equal(attempt.frame.removed, true);
  assert.equal(channel.port1.closed, true);
  assert.equal(env.windowListeners.size, 0);
  assert.equal(env.pending().length, 0);
  assert.equal(closing.connected(), false);

  const fresh = createAtlasJsClient();
  t.after(() => {
    try {
      fresh.destroy();
    } catch {}
  });
  const connected = await connectValid(fresh, env, 2);
  assert.equal(connected.info.origin, RUNNER_ORIGIN);
  assert.equal(connected.info.servedSha, SERVED_SHA);
  fresh.destroy();
  assert.equal(connected.frame.removed, true);
});
