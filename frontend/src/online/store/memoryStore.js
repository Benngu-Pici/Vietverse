// Bộ chuyển OnlineStore trong bộ nhớ cho node --test (docs/specs/T19.md mục 2).
// Nhiều client chia sẻ một cây dữ liệu. KHÔNG mô phỏng Security Rules.

const SV_TIMESTAMP = Object.freeze({ '.sv': 'timestamp' });
const PUSH_CHARS = '-0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz';

const splitPath = (p) => String(p ?? '').split('/').filter(Boolean);
const joinPath = (parts) => parts.join('/');
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isSv = (v) => isObj(v) && v['.sv'] === 'timestamp' && Object.keys(v).length === 1;

/** Thay sentinel thời gian, bỏ null / object rỗng (như RTDB). Trả undefined nếu rỗng. */
function normalize(value, now) {
  if (value === null || value === undefined) return undefined;
  if (isSv(value)) return now;
  if (Array.isArray(value)) {
    const obj = {};
    value.forEach((v, i) => { obj[i] = v; });
    return normalize(obj, now);
  }
  if (isObj(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      const n = normalize(v, now);
      if (n !== undefined) out[k] = n;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) return undefined;
  return value;
}

/** Thứ tự RTDB: null < false < true < số < chuỗi < object. */
function rank(v) {
  if (v === null || v === undefined) return 0;
  if (v === false) return 1;
  if (v === true) return 2;
  if (typeof v === 'number') return 3;
  if (typeof v === 'string') return 4;
  return 5;
}
function compareValues(a, b) {
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 3 || ra === 4) return a < b ? -1 : a > b ? 1 : 0;
  return 0;
}
const compareKeys = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Áp query lên giá trị tại path. Trả object con đã lọc (hoặc null). */
function applyQuery(value, query) {
  if (!query || !isObj(value)) return value ?? null;
  const by = query.orderBy || 'key';
  const sortVal = (k, v) => (by === 'key' ? k : isObj(v) ? v[by] ?? null : null);
  let entries = Object.entries(value).map(([k, v]) => ({ k, v, s: sortVal(k, v) }));
  const cmp = by === 'key'
    ? (x, y) => compareKeys(x.k, y.k)
    : (x, y) => compareValues(x.s, y.s) || compareKeys(x.k, y.k);
  entries.sort(cmp);
  const cmpTo = (s, bound) => (by === 'key' ? compareKeys(s, String(bound)) : compareValues(s, bound));
  if (query.equalTo !== undefined) entries = entries.filter((e) => cmpTo(e.s, query.equalTo) === 0);
  if (query.startAt !== undefined) entries = entries.filter((e) => cmpTo(e.s, query.startAt) >= 0);
  if (query.endAt !== undefined) entries = entries.filter((e) => cmpTo(e.s, query.endAt) <= 0);
  if (typeof query.limitToFirst === 'number') entries = entries.slice(0, query.limitToFirst);
  if (typeof query.limitToLast === 'number') entries = entries.slice(Math.max(0, entries.length - query.limitToLast));
  if (!entries.length) return null;
  const out = {};
  for (const e of entries) out[e.k] = e.v;
  return out;
}

/**
 * @param {{ now?: () => number }} [opts]
 */
export function createMemoryBackend(opts = {}) {
  let clock = 1_700_000_000_000;
  const now = typeof opts.now === 'function' ? opts.now : () => clock;
  let root = {};
  const subs = new Set();
  let pending = 0;
  let lastPushTime = 0;
  const lastRandChars = [];

  const enqueue = (fn) => {
    pending += 1;
    queueMicrotask(() => {
      try { fn(); } catch (err) { console.error('[memoryStore] callback lỗi:', err); } finally { pending -= 1; }
    });
  };

  const readRaw = (path) => {
    let node = root;
    for (const part of splitPath(path)) {
      if (!isObj(node) || !(part in node)) return undefined;
      node = node[part];
    }
    return node;
  };

  /** Ghi một path (không thông báo). */
  const writeRaw = (path, value) => {
    const parts = splitPath(path);
    const v = normalize(value, now());
    if (!parts.length) {
      root = isObj(v) ? v : {};
      return;
    }
    if (v === undefined) {
      const stack = [];
      let node = root;
      for (const part of parts.slice(0, -1)) {
        if (!isObj(node) || !(part in node)) return;
        stack.push([node, part]);
        node = node[part];
      }
      if (!isObj(node)) return;
      delete node[parts[parts.length - 1]];
      // Nút cha rỗng tự biến mất
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        const [parent, key] = stack[i];
        if (isObj(parent[key]) && Object.keys(parent[key]).length === 0) delete parent[key];
        else break;
      }
      return;
    }
    let node = root;
    for (const part of parts.slice(0, -1)) {
      if (!isObj(node[part])) node[part] = {};
      node = node[part];
    }
    node[parts[parts.length - 1]] = v;
  };

  const notify = () => {
    for (const sub of subs) sub.check();
  };

  const nextPushKey = () => {
    let t = now();
    const duplicate = t === lastPushTime;
    lastPushTime = t;
    const timeChars = new Array(8);
    for (let i = 7; i >= 0; i -= 1) {
      timeChars[i] = PUSH_CHARS.charAt(t % 64);
      t = Math.floor(t / 64);
    }
    let id = timeChars.join('');
    if (!duplicate) {
      for (let i = 0; i < 12; i += 1) lastRandChars[i] = Math.floor(Math.random() * 64);
    } else {
      let i = 11;
      for (; i >= 0 && lastRandChars[i] === 63; i -= 1) lastRandChars[i] = 0;
      if (i >= 0) lastRandChars[i] += 1;
    }
    for (let i = 0; i < 12; i += 1) id += PUSH_CHARS.charAt(lastRandChars[i]);
    return id;
  };

  const backend = {
    client(uid) {
      let connected = true;
      let disposed = false;
      let disconnectOps = [];
      const connListeners = new Set();
      const mySubs = new Set();

      const assertOnline = () => {
        if (!connected) throw new Error('offline');
      };

      const addSub = (sub) => {
        subs.add(sub);
        mySubs.add(sub);
        return () => {
          subs.delete(sub);
          mySubs.delete(sub);
          sub.active = false;
        };
      };

      const store = {
        uid: () => uid ?? null,
        now: () => now(),
        serverTimestamp: () => SV_TIMESTAMP,
        async get(path, query) {
          const v = applyQuery(clone(readRaw(path)), query);
          return v === undefined ? null : v;
        },
        async set(path, value) {
          assertOnline();
          writeRaw(path, clone(value));
          notify();
        },
        async update(updates) {
          assertOnline();
          for (const [p, v] of Object.entries(updates || {})) writeRaw(p, clone(v));
          notify();
        },
        async remove(path) {
          assertOnline();
          writeRaw(path, null);
          notify();
        },
        newKey() {
          return nextPushKey();
        },
        async push(path, value) {
          assertOnline();
          const key = nextPushKey();
          writeRaw(`${path}/${key}`, clone(value));
          notify();
          return key;
        },
        async transaction(path, fn) {
          assertOnline();
          const current = clone(readRaw(path)) ?? null;
          const next = fn(current);
          if (next === undefined) return { committed: false, value: current };
          writeRaw(path, clone(next));
          notify();
          return { committed: true, value: clone(readRaw(path)) ?? null };
        },
        subscribe(path, cb, query) {
          const sub = {
            active: true,
            last: undefined,
            check() {
              if (!this.active) return;
              const v = applyQuery(clone(readRaw(path)), query) ?? null;
              const json = JSON.stringify(v);
              if (json === this.last) return;
              this.last = json;
              enqueue(() => { if (this.active) cb(v); });
            },
          };
          const off = addSub(sub);
          sub.check();
          return off;
        },
        subscribeChildren(path, cb, query) {
          const sub = {
            active: true,
            prev: {},
            check() {
              if (!this.active) return;
              const v = applyQuery(clone(readRaw(path)), query) ?? null;
              const next = isObj(v) ? v : {};
              const events = [];
              for (const [k, val] of Object.entries(next)) {
                if (!(k in this.prev)) events.push({ type: 'added', key: k, value: val });
                else if (JSON.stringify(this.prev[k]) !== JSON.stringify(val)) events.push({ type: 'changed', key: k, value: val });
              }
              for (const [k, val] of Object.entries(this.prev)) {
                if (!(k in next)) events.push({ type: 'removed', key: k, value: val });
              }
              this.prev = next;
              for (const e of events) enqueue(() => { if (this.active) cb(e); });
            },
          };
          const off = addSub(sub);
          sub.check();
          return off;
        },
        async onDisconnectSet(path, value) {
          assertOnline();
          disconnectOps.push({ path: splitPath(path).join('/'), value: clone(value) });
        },
        async cancelOnDisconnect(path) {
          const p = splitPath(path).join('/');
          disconnectOps = disconnectOps.filter((op) => op.path !== p && !op.path.startsWith(`${p}/`));
        },
        onConnection(cb) {
          const entry = { cb, active: true };
          connListeners.add(entry);
          const state = connected;
          enqueue(() => { if (entry.active) cb(state); });
          return () => {
            entry.active = false;
            connListeners.delete(entry);
          };
        },
        async disconnect() {
          if (!connected) return;
          const ops = disconnectOps;
          disconnectOps = [];
          for (const op of ops) writeRaw(op.path, op.value);
          connected = false;
          notify();
          for (const entry of connListeners) enqueue(() => { if (entry.active) entry.cb(false); });
        },
        async reconnect() {
          if (connected || disposed) return;
          connected = true;
          disconnectOps = [];
          for (const entry of connListeners) enqueue(() => { if (entry.active) entry.cb(true); });
        },
        dispose() {
          disposed = true;
          for (const sub of [...mySubs]) {
            sub.active = false;
            subs.delete(sub);
          }
          mySubs.clear();
          for (const entry of connListeners) entry.active = false;
          connListeners.clear();
        },
      };
      return store;
    },
    async flush() {
      // Nhường vòng lặp sự kiện vài lần để mọi microtask/promise nối tiếp chạy xong.
      for (let i = 0; i < 50; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 0));
        if (pending === 0) {
          await new Promise((resolve) => setTimeout(resolve, 0));
          if (pending === 0) return;
        }
      }
    },
    advance(ms) {
      clock += Number(ms) || 0;
    },
    dump(path) {
      return clone(readRaw(path ?? ''));
    },
    seed(path, value) {
      writeRaw(path, clone(value));
      notify();
    },
  };
  return backend;
}
