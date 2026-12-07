// Phòng khám phá & đồng bộ vị trí 4 Hz (docs/specs/T22.md mục 4). Chỉ dùng OnlineStore.
import {
  DEFAULT_ONLINE_CONFIG,
  NAME_MAX,
  PLAYER_STALE_MS,
  ROOM_PREFIX,
  ROOM_SEATS_MAX,
  paths,
} from '../config.js';
import { createPoseSender, encodePose } from '../logic/positionCodec.js';
import { electHost } from '../logic/hostElection.js';
import { freeSeat, liveCount, pickRoom } from '../logic/roomPick.js';

const MAX_ROOMS_CAP = 20; // rules: kp-1..kp-20
const MAX_ATTEMPTS = 3;

const asMap = (v) => (v && typeof v === 'object' ? v : {});
const clampInt = (v, lo, hi, def) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : def;
};
const isLive = (p, now) => p && typeof p === 'object' && now - (Number(p.at) || 0) <= PLAYER_STALE_MS;

/**
 * @param {OnlineStore} store
 * @param {OnlineConfig} config
 * @param {{ presence?: { setActivity(patch:object): Promise<void> } }} [deps]
 * @returns {RoomService} typedef ở docs/specs/T22.md mục 4
 */
export function createRoomService(store, config = {}, deps = {}) {
  const maxRooms = clampInt(config.maxRooms, 1, MAX_ROOMS_CAP, DEFAULT_ONLINE_CONFIG.maxRooms);
  const maxSize = clampInt(config.maxRoomSize, 1, ROOM_SEATS_MAX, ROOM_SEATS_MAX);
  const hz = Number(config.positionHz) > 0 ? Number(config.positionHz) : DEFAULT_ONLINE_CONFIG.positionHz;
  const presence = deps.presence || null;

  /** @type {{roomId:string, seat:number}|null} */
  let cur = null;
  let session = null; // { uid, roomId, seat, playerPath, seatPath, sender, seq, players, offPlayers, offConn }
  let lastMe = null; // { name, color } để join lại sau khi mất kết nối
  const lastPose = { x: 0, z: 0, facing: 0, aboard: false };
  const watchers = new Set(); // { cb, off, known:Set<string> }

  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };

  const setPresenceRoom = (roomId) => {
    if (!presence) return;
    Promise.resolve(presence.setActivity({ roomId })).catch(() => {});
  };

  const attachWatcher = (w) => {
    if (!session) return;
    const me = session.uid;
    w.off = store.subscribeChildren(paths.roomPlayers(session.roomId), (e) => {
      if (!e || e.key === me) return;
      if (e.type === 'removed') w.known.delete(e.key);
      else w.known.add(e.key);
      w.cb({ type: e.type, uid: e.key, player: e.type === 'removed' ? null : e.value ?? null });
    });
  };

  const detachWatcher = (w) => {
    try { w.off?.(); } catch { /* đã huỷ */ }
    w.off = null;
    // Đổi/rời phòng: báo removed cho mọi người đang hiển thị.
    for (const uid of w.known) w.cb({ type: 'removed', uid, player: null });
    w.known.clear();
  };

  /** Dọn trạng thái cục bộ (không ghi máy chủ). */
  const teardownLocal = () => {
    if (!session) return null;
    const s = session;
    session = null;
    cur = null;
    try { s.offPlayers?.(); } catch { /* đã huỷ */ }
    try { s.offConn?.(); } catch { /* đã huỷ */ }
    for (const w of watchers) detachWatcher(w);
    return s;
  };

  const readRooms = async (preferRoomIds, reservations) => {
    const rooms = {};
    const now = store.now();
    for (let i = 1; i <= maxRooms; i += 1) {
      const id = `${ROOM_PREFIX}${i}`;
      // eslint-disable-next-line no-await-in-loop
      const players = await store.get(paths.roomPlayers(id));
      rooms[id] = players;
      if (liveCount(players, { now }) === 0
        && freeSeat(players, { maxSize, now, reserved: reservations.get(id) }) >= 0) break;
    }
    // Đọc bổ sung phòng ưu tiên (đồng đội / phòng cũ khi nối lại) nằm sau phòng rỗng đầu tiên.
    if (Array.isArray(preferRoomIds)) {
      for (const id of preferRoomIds) {
        if (typeof id !== 'string' || !id.startsWith(ROOM_PREFIX) || id in rooms) continue;
        const n = Number(id.slice(ROOM_PREFIX.length));
        if (!Number.isInteger(n) || n < 1 || n > maxRooms || String(n) !== id.slice(ROOM_PREFIX.length)) continue;
        // eslint-disable-next-line no-await-in-loop
        rooms[id] = await store.get(paths.roomPlayers(id));
      }
    }
    return rooms;
  };

  const claimSeat = async (uid, preferRoomIds) => {
    const reservations = new Map();
    for (let attempt = 0; attempt < MAX_ATTEMPTS + maxSize; attempt += 1) {
      // eslint-disable-next-line no-await-in-loop
      const rooms = await readRooms(preferRoomIds, reservations);
      const now = store.now();
      const pick = pickRoom(rooms, { maxSize, now, preferRoomIds, reservations });
      if (!pick) throw new Error('rooms_full');
      const snapshot = asMap(rooms[pick.roomId]);
      // eslint-disable-next-line no-await-in-loop
      const res = await store.transaction(paths.roomSeats(pick.roomId, pick.seat), (current) => {
        if (current == null || current === uid) return uid;
        if (snapshot[current] && !isLive(snapshot[current], now)) return uid;
        return undefined; // ghế đã có người không treo
      });
      if (res && res.committed && res.value === uid) return { ...pick, snapshot, now };
      if (!reservations.has(pick.roomId)) reservations.set(pick.roomId, new Set());
      reservations.get(pick.roomId).add(pick.seat);
    }
    throw new Error('rooms_full');
  };

  const service = {
    async join(me = {}) {
      const uid = requireUid();
      if (session) await service.leave();
      const name = String(me.name ?? '').trim().slice(0, NAME_MAX) || 'Nhà Khám Phá';
      const color = String(me.color ?? '').slice(0, 16) || 'blue';
      const pose = me.pose || lastPose;
      lastMe = { name, color };
      lastPose.x = Number(pose.x) || 0;
      lastPose.z = Number(pose.z) || 0;
      lastPose.facing = Number(pose.facing) || 0;
      lastPose.aboard = Boolean(pose.aboard);

      const { roomId, seat, snapshot, now } = await claimSeat(uid, me.preferRoomIds);
      const playerPath = paths.roomPlayers(roomId, uid);
      const seatPath = paths.roomSeats(roomId, seat);

      // Đăng ký dọn dẹp phía máy chủ TRƯỚC khi ghi bản ghi người chơi.
      const ts = store.serverTimestamp();
      const enc = encodePose(lastPose, 0);
      try {
        await store.onDisconnectSet(playerPath, null);
        await store.onDisconnectSet(seatPath, null);
        await store.set(playerPath, { seat, j: ts, n: name, c: color, ...enc, at: ts });
      } catch (error) {
        await Promise.allSettled([
          store.remove(seatPath),
          store.cancelOnDisconnect(seatPath),
          store.cancelOnDisconnect(playerPath),
        ]);
        throw error;
      }

      const sender = createPoseSender({ hz });
      sender.markSent(lastPose, store.now());

      // Dọn bản ghi người treo còn trỏ vào ghế vừa lấy (rules cho phép xoá người treo).
      for (const [u, p] of Object.entries(snapshot)) {
        if (u !== uid && p && p.seat === seat && !isLive(p, now)) {
          store.remove(paths.roomPlayers(roomId, u)).catch(() => {});
        }
      }

      const localPlayers = { ...snapshot, [uid]: { seat, j: store.now(), at: store.now() } };
      const s = {
        uid, roomId, seat, playerPath, seatPath, sender, seq: 0,
        players: localPlayers, offPlayers: null, offConn: null, lost: false,
      };
      session = s;
      cur = { roomId, seat };
      s.offPlayers = store.subscribe(paths.roomPlayers(roomId), (v) => {
        if (session === s) s.players = asMap(v);
      });
      s.offConn = store.onConnection((connected) => {
        if (session !== s) return;
        if (!connected) {
          s.lost = true;
          return;
        }
        if (!s.lost) return;
        s.lost = false;
        // Có lại kết nối: máy chủ đã dọn ghế qua onDisconnect → join lại, ưu tiên phòng cũ.
        teardownLocal();
        service.join({ ...lastMe, pose: lastPose, preferRoomIds: [roomId] }).catch(() => {});
      });
      for (const w of watchers) attachWatcher(w);
      setPresenceRoom(roomId);
      return { roomId, seat };
    },

    async leave() {
      const s = teardownLocal();
      if (!s) return;
      await store.update({ [s.playerPath]: null, [s.seatPath]: null }).catch(() => {});
      await Promise.resolve(store.cancelOnDisconnect(s.playerPath)).catch(() => {});
      await Promise.resolve(store.cancelOnDisconnect(s.seatPath)).catch(() => {});
      setPresenceRoom(null);
    },

    tickPose(pose) {
      const s = session;
      if (!s || !pose) return false;
      lastPose.x = pose.x;
      lastPose.z = pose.z;
      lastPose.facing = pose.facing;
      lastPose.aboard = pose.aboard;
      const now = store.now();
      if (!s.sender.shouldSend(pose, now)) return false;
      s.seq += 1;
      const enc = encodePose(pose, s.seq);
      const base = s.playerPath;
      store.update({
        [`${base}/x`]: enc.x,
        [`${base}/z`]: enc.z,
        [`${base}/f`]: enc.f,
        [`${base}/a`]: enc.a,
        [`${base}/s`]: enc.s,
        [`${base}/at`]: store.serverTimestamp(),
      }).catch(() => {});
      s.sender.markSent(pose, now);
      return true;
    },

    watchPlayers(cb) {
      const w = { cb, off: null, known: new Set() };
      watchers.add(w);
      attachWatcher(w);
      return () => {
        watchers.delete(w);
        try { w.off?.(); } catch { /* đã huỷ */ }
        w.off = null;
        w.known.clear();
      };
    },

    hostUid() {
      if (!session) return null;
      return electHost(session.players, { now: store.now() });
    },

    current() {
      return cur ? { ...cur } : null;
    },
  };
  return service;
}
