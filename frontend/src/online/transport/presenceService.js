// Hiện diện nhiều tab (docs/specs/T29.md mục 4). Chỉ dùng OnlineStore.
import { paths } from '../config.js';
import { summarizePresence } from '../logic/presence.js';

const ROOM_RE = /^[a-z0-9-]{1,32}$/;
const safeRoom = (roomId) => (typeof roomId === 'string' && ROOM_RE.test(roomId) ? roomId : null);

/** @returns {PresenceService} typedef ở docs/specs/T29.md mục 4 */
export function createPresenceService(store) {
  // Phiên hiện tại của client này (một tab = một phiên).
  let session = null;

  const record = (s) => {
    const rec = { at: store.serverTimestamp(), playing: Boolean(s.playing) };
    if (s.roomId) rec.roomId = s.roomId;
    return rec;
  };

  return {
    async start({ playing = false } = {}) {
      const uid = store.uid();
      if (!uid) throw new Error('not_signed_in');
      if (session) await session.stop();

      const s = { uid, playing: Boolean(playing), roomId: null, connPath: null, stopped: false, off: null, stop: null };
      session = s;

      const onConnected = async (connected) => {
        if (s.stopped) return;
        if (!connected) {
          s.connPath = null;
          return;
        }
        const connId = store.newKey(`${paths.presence(uid)}/connections`);
        const connPath = paths.presenceConn(uid, connId);
        s.connPath = connPath;
        // Đăng ký dọn dẹp phía máy chủ TRƯỚC khi ghi bản ghi kết nối.
        await store.onDisconnectSet(connPath, null);
        await store.onDisconnectSet(paths.lastSeen(uid), store.serverTimestamp());
        if (s.stopped || s.connPath !== connPath) return;
        await store.set(connPath, record(s));
      };

      let resolveFirst;
      const first = new Promise((resolve) => { resolveFirst = resolve; });
      s.off = store.onConnection((connected) => {
        onConnected(connected)
          .catch(() => { /* mất kết nối giữa chừng: chờ lần kết nối sau */ })
          .finally(() => resolveFirst());
      });

      s.stop = async () => {
        if (s.stopped) return;
        s.stopped = true;
        try { s.off?.(); } catch { /* đã huỷ */ }
        resolveFirst();
        const connPath = s.connPath;
        s.connPath = null;
        if (session === s) session = null;
        if (connPath) {
          await store.remove(connPath).catch(() => {});
          await store.set(paths.lastSeen(uid), store.serverTimestamp()).catch(() => {});
          await Promise.resolve(store.cancelOnDisconnect(connPath)).catch(() => {});
          await Promise.resolve(store.cancelOnDisconnect(paths.lastSeen(uid))).catch(() => {});
        }
      };

      await first;
      return s.stop;
    },

    async setActivity(patch = {}) {
      const s = session;
      if (!s || s.stopped) return;
      if ('playing' in patch) s.playing = Boolean(patch.playing);
      if ('roomId' in patch) s.roomId = safeRoom(patch.roomId);
      if (!s.connPath) return;
      const updates = {};
      if ('playing' in patch) updates[`${s.connPath}/playing`] = s.playing;
      if ('roomId' in patch) updates[`${s.connPath}/roomId`] = s.roomId;
      if (Object.keys(updates).length) await store.update(updates);
    },

    watch(uid, cb) {
      return store.subscribe(paths.presence(uid), (value) => {
        const v = value && typeof value === 'object' ? value : {};
        cb({
          ...summarizePresence(v.connections || null),
          lastSeen: typeof v.lastSeen === 'number' ? v.lastSeen : null,
        });
      });
    },
  };
}
