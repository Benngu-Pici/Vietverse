// Bộ chuyển OnlineStore trên Firebase RTDB thật (docs/specs/T19.md mục 2).
// File DUY NHẤT trong online/ import 'firebase/database'. Không import config/firebase.js:
// người gọi truyền { rtdb, auth } vào để test không khởi tạo app.
import {
  endAt,
  equalTo,
  get,
  limitToFirst,
  limitToLast,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  onDisconnect,
  onValue,
  orderByChild,
  orderByKey,
  push,
  query as rtdbQuery,
  ref,
  remove,
  runTransaction,
  serverTimestamp,
  set,
  startAt,
  update,
} from 'firebase/database';

/**
 * @param {{ rtdb: import('firebase/database').Database, auth: import('firebase/auth').Auth }} deps
 */
export function createFirebaseStore({ rtdb, auth }) {
  const unsubs = new Set();
  let offset = 0;

  const track = (off) => {
    let done = false;
    const wrapped = () => {
      if (done) return;
      done = true;
      unsubs.delete(wrapped);
      try { off(); } catch { /* đã huỷ */ }
    };
    unsubs.add(wrapped);
    return wrapped;
  };

  track(onValue(ref(rtdb, '.info/serverTimeOffset'), (snap) => {
    const v = snap.val();
    offset = typeof v === 'number' ? v : 0;
  }, () => { offset = 0; }));

  const nodeRef = (path) => (path ? ref(rtdb, path) : ref(rtdb));

  const build = (path, q) => {
    const base = nodeRef(path);
    if (!q) return base;
    const cons = [];
    if (q.orderBy === 'key') cons.push(orderByKey());
    else if (q.orderBy) cons.push(orderByChild(q.orderBy));
    if (q.equalTo !== undefined) cons.push(equalTo(q.equalTo));
    if (q.startAt !== undefined) cons.push(startAt(q.startAt));
    if (q.endAt !== undefined) cons.push(endAt(q.endAt));
    if (typeof q.limitToFirst === 'number') cons.push(limitToFirst(q.limitToFirst));
    if (typeof q.limitToLast === 'number') cons.push(limitToLast(q.limitToLast));
    return cons.length ? rtdbQuery(base, ...cons) : base;
  };

  return {
    uid: () => auth?.currentUser?.uid ?? null,
    getIdToken: (forceRefresh = false) => (
      auth?.currentUser?.getIdToken ? auth.currentUser.getIdToken(forceRefresh) : Promise.resolve(null)
    ),
    now: () => Date.now() + offset,
    serverTimestamp: () => serverTimestamp(),
    async get(path, q) {
      const snap = await get(build(path, q));
      return snap.exists() ? snap.val() : null;
    },
    set: (path, value) => set(nodeRef(path), value),
    update: (updates) => update(ref(rtdb), updates),
    remove: (path) => remove(nodeRef(path)),
    async push(path, value) {
      const r = push(nodeRef(path));
      await set(r, value);
      return r.key;
    },
    newKey: (path) => push(nodeRef(path)).key,
    async transaction(path, fn) {
      const res = await runTransaction(nodeRef(path), (current) => fn(current ?? null), { applyLocally: false });
      return { committed: res.committed, value: res.snapshot.val() };
    },
    subscribe(path, cb, q) {
      // Lỗi quyền đọc → coi như rỗng, không ném lên React.
      return track(onValue(build(path, q), (snap) => cb(snap.val() ?? null), () => cb(null)));
    },
    subscribeChildren(path, cb, q) {
      const target = build(path, q);
      const offs = [
        onChildAdded(target, (s) => cb({ type: 'added', key: s.key, value: s.val() }), () => {}),
        onChildChanged(target, (s) => cb({ type: 'changed', key: s.key, value: s.val() }), () => {}),
        onChildRemoved(target, (s) => cb({ type: 'removed', key: s.key, value: s.val() }), () => {}),
      ];
      return track(() => offs.forEach((off) => off()));
    },
    onDisconnectSet(path, value) {
      const od = onDisconnect(nodeRef(path));
      return value === null || value === undefined ? od.remove() : od.set(value);
    },
    cancelOnDisconnect: (path) => onDisconnect(nodeRef(path)).cancel(),
    onConnection(cb) {
      return track(onValue(ref(rtdb, '.info/connected'), (snap) => cb(snap.val() === true), () => cb(false)));
    },
    /** Huỷ toàn bộ listener nội bộ (ngoài interface OnlineStore). */
    dispose() {
      for (const off of [...unsubs]) off();
    },
  };
}
