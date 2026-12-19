/*
Tiny in-process TTL cache with single-flight de-duplication.

Dashboard style reads are expensive aggregations that every admin hits on page
load. A short TTL keeps the numbers fresh enough for a dashboard while
collapsing bursts of identical requests into one database call.
*/

const store = new Map();
const inflight = new Map();

const get = (key) => {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  return entry.value;
};

const set = (key, value, ttl) => {
  store.set(key, { value, expiresAt: Date.now() + ttl });
  return value;
};

const del = (key) => {
  store.delete(key);
  inflight.delete(key);
};

const clear = () => {
  store.clear();
  inflight.clear();
};

/**
 * Runs `producer` at most once per key per ttl. Concurrent callers that ask for
 * the same key while the first call is still running share that same promise
 * instead of issuing their own database round trip.
 */
const remember = async (key, ttl, producer) => {
  const cached = get(key);
  if (cached !== undefined) return cached;

  const pending = inflight.get(key);
  if (pending) return pending;

  const promise = (async () => {
    try {
      return set(key, await producer(), ttl);
    } finally {
      inflight.delete(key);
    }
  })();

  inflight.set(key, promise);
  return promise;
};

const sweep = () => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expiresAt <= now) store.delete(key);
  }
};

// Bounded by the number of distinct query combinations seen in a ttl window.
const timer = setInterval(sweep, 60 * 1000);
if (typeof timer.unref === "function") timer.unref();

module.exports = { remember, del, clear };
