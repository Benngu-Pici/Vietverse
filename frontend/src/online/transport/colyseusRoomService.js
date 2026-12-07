// Phòng khám phá 3D chạy qua Colyseus (WebSocket + delta binary) kèm tự động fallback về Firebase RTDB.
// Triển khai đúng interface RoomService (join, leave, tickPose, watchPlayers, hostUid, current).
import { NAME_MAX } from '../config.js';
import { createPoseSender, encodePose } from '../logic/positionCodec.js';
import { createRoomService } from './roomService.js';

const ROOM_NAME = 'explore';
const DEFAULT_COLYSEUS_HZ = 10;
const DEFAULT_CONNECT_TIMEOUT_MS = 6000;
const RECONNECT_DELAY_MS = 1500;

/**
 * Chuẩn hóa URL Colyseus (chấp nhận http/https/ws/wss) thành cặp { httpUrl, wsUrl }.
 * @param {string} rawUrl
 * @returns {{ httpUrl: string, wsUrl: string } | null}
 */
export function normalizeColyseusEndpoints(rawUrl) {
  const trimmed = String(rawUrl ?? '').trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  const isSecure = parsed.protocol === 'https:' || parsed.protocol === 'wss:';
  const isPlain = parsed.protocol === 'http:' || parsed.protocol === 'ws:';
  if (!isSecure && !isPlain) return null;

  const basePath = parsed.pathname === '/' ? '' : parsed.pathname.replace(/\/+$/, '');
  const httpProto = isSecure ? 'https:' : 'http:';
  const wsProto = isSecure ? 'wss:' : 'ws:';
  return {
    httpUrl: `${httpProto}//${parsed.host}${basePath}`,
    wsUrl: `${wsProto}//${parsed.host}${basePath}`,
  };
}

function withTimeout(promise, ms, code = 'colyseus_timeout') {
  let timer = null;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(code)), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function snapshotPlayer(p) {
  if (!p) return null;
  return {
    seat: Number(p.seat) || 0,
    j: Number(p.j) || 0,
    n: String(p.n || 'Nhà Khám Phá'),
    c: String(p.c || 'blue'),
    x: Number(p.x) || 0,
    z: Number(p.z) || 0,
    f: Number(p.f) || 0,
    a: Number(p.a) ? 1 : 0,
    s: Number(p.s) || 0,
    at: Number(p.at) || Date.now(),
  };
}

/**
 * RoomService dùng Colyseus WebSocket server với xác thực Firebase Auth ID Token.
 *
 * @param {OnlineStore} store
 * @param {object} [config]
 * @param {{
 *   colyseusUrl: string,
 *   presence?: { setActivity(patch:object): Promise<void> },
 *   getIdToken?: () => Promise<string|null>,
 *   devAuth?: boolean,
 *   connectTimeoutMs?: number,
 *   fetchImpl?: typeof fetch,
 *   colyseusModule?: { Client: any, getStateCallbacks: any },
 * }} deps
 */
export function createColyseusRoomService(store, config = {}, deps = {}) {
  const endpoints = normalizeColyseusEndpoints(deps.colyseusUrl);
  if (!endpoints) throw new Error('invalid_colyseus_url');

  const presence = deps.presence || null;
  const fetchFn = deps.fetchImpl || globalThis.fetch;
  const connectTimeoutMs = Number(deps.connectTimeoutMs) > 0
    ? Number(deps.connectTimeoutMs)
    : DEFAULT_CONNECT_TIMEOUT_MS;
  const hz = Number(deps.positionHz) > 0 ? Number(deps.positionHz) : DEFAULT_COLYSEUS_HZ;
  const getIdToken = typeof deps.getIdToken === 'function'
    ? deps.getIdToken
    : () => (typeof store.getIdToken === 'function' ? store.getIdToken() : Promise.resolve(null));

  let colyseusModPromise = deps.colyseusModule ? Promise.resolve(deps.colyseusModule) : null;
  const loadColyseus = () => {
    if (!colyseusModPromise) {
      colyseusModPromise = import('colyseus.js');
    }
    return colyseusModPromise;
  };

  let cur = null; // { roomId, seat }
  let session = null; // { uid, roomId, seat, room, sender, seq, players:Map, unsubs:[], intentionalLeave:boolean }
  let lastMe = null;
  let reconnectTimer = null;
  const lastPose = { x: 0, z: 0, facing: 0, aboard: false };
  const watchers = new Set(); // { cb, known: Set<string> }

  const requireUid = () => {
    const uid = store.uid();
    if (!uid) throw new Error('not_signed_in');
    return uid;
  };

  const setPresenceRoom = (roomId) => {
    if (!presence) return;
    Promise.resolve(presence.setActivity({ roomId })).catch(() => {});
  };

  const notifyWatchers = (type, uid, player) => {
    for (const w of watchers) {
      if (type === 'removed') {
        if (!w.known.has(uid)) continue;
        w.known.delete(uid);
        w.cb({ type: 'removed', uid, player: null });
      } else {
        w.known.add(uid);
        w.cb({ type, uid, player });
      }
    }
  };

  const clearWatcherKnown = () => {
    for (const w of watchers) {
      for (const uid of w.known) {
        w.cb({ type: 'removed', uid, player: null });
      }
      w.known.clear();
    }
  };

  const teardownLocal = () => {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    const s = session;
    session = null;
    cur = null;
    if (s) {
      for (const off of s.unsubs) {
        try { off?.(); } catch { /* đã huỷ */ }
      }
      s.unsubs.length = 0;
    }
    clearWatcherKnown();
    return s;
  };

  const allocateRoomKey = async (preferRoomIds) => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), connectTimeoutMs) : null;
    try {
      const res = await fetchFn(`${endpoints.httpUrl}/api/rooms/allocate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferRoomIds: Array.isArray(preferRoomIds) ? preferRoomIds : [] }),
        signal: controller?.signal,
      });
      if (!res.ok) {
        let code = `allocate_http_${res.status}`;
        try {
          const body = await res.json();
          if (body?.error) code = body.error;
        } catch { /* bỏ qua */ }
        throw new Error(code);
      }
      const data = await res.json();
      if (!data?.roomKey) throw new Error('rooms_full');
      return data.roomKey;
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const service = {
    transportName() {
      return 'colyseus';
    },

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

      const [{ Client, getStateCallbacks }, roomKey, token] = await Promise.all([
        loadColyseus(),
        allocateRoomKey(me.preferRoomIds),
        deps.devAuth ? Promise.resolve(null) : getIdToken(),
      ]);

      if (!deps.devAuth && !token) {
        throw new Error('missing_auth_token');
      }

      const client = new Client(endpoints.wsUrl);
      const joinOptions = {
        roomKey,
        name,
        color,
        pose: encodePose(lastPose, 0),
        ...(deps.devAuth ? { devUid: uid } : { token }),
      };

      const room = await withTimeout(
        client.joinOrCreate(ROOM_NAME, joinOptions),
        connectTimeoutMs,
        'colyseus_join_timeout',
      );

      const welcome = await new Promise((resolve) => {
        let done = false;
        const finish = (payload) => {
          if (done) return;
          done = true;
          clearTimeout(t);
          resolve(payload);
        };
        const t = setTimeout(() => {
          const mine = room.state?.players?.get?.(uid);
          finish({
            roomId: room.state?.roomKey || roomKey,
            seat: mine ? Number(mine.seat) || 0 : 0,
            hostUid: room.state?.hostUid || uid,
          });
        }, 1200);
        room.onMessage('welcome', (msg) => finish(msg));
      });

      const resolvedRoomId = welcome?.roomId || room.state?.roomKey || roomKey;
      const resolvedSeat = Number.isInteger(welcome?.seat) ? welcome.seat : 0;

      const sender = createPoseSender({ hz });
      sender.markSent(lastPose, store.now());

      const s = {
        uid,
        roomId: resolvedRoomId,
        seat: resolvedSeat,
        room,
        sender,
        seq: 0,
        players: new Map(),
        unsubs: [],
        intentionalLeave: false,
      };
      session = s;
      cur = { roomId: resolvedRoomId, seat: resolvedSeat };

      const $ = getStateCallbacks(room);
      const offAdd = $(room.state).players.onAdd((player, key) => {
        if (session !== s) return;
        const snap = snapshotPlayer(player);
        s.players.set(key, snap);
        if (key !== uid) {
          notifyWatchers('added', key, snap);
        } else {
          s.seat = snap.seat;
          cur = { roomId: s.roomId, seat: snap.seat };
        }
        const offChange = $(player).onChange(() => {
          if (session !== s) return;
          const nextSnap = snapshotPlayer(player);
          s.players.set(key, nextSnap);
          if (key !== uid) {
            notifyWatchers('changed', key, nextSnap);
          }
        });
        if (typeof offChange === 'function') s.unsubs.push(offChange);
      });
      if (typeof offAdd === 'function') s.unsubs.push(offAdd);

      const offRemove = $(room.state).players.onRemove((_player, key) => {
        if (session !== s) return;
        s.players.delete(key);
        if (key !== uid) {
          notifyWatchers('removed', key, null);
        }
      });
      if (typeof offRemove === 'function') s.unsubs.push(offRemove);

      room.onLeave((code) => {
        if (session !== s || s.intentionalLeave) return;
        teardownLocal();
        // 4001 = bị thay thế bởi tab mới cùng tài khoản → không tự nối lại tránh đá nhau
        if (code === 1000 || code === 4001) return;
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          if (!store.uid()) return;
          service.join({ ...lastMe, pose: lastPose, preferRoomIds: [resolvedRoomId] }).catch(() => {});
        }, RECONNECT_DELAY_MS);
      });

      setPresenceRoom(resolvedRoomId);
      return { roomId: resolvedRoomId, seat: resolvedSeat };
    },

    async leave() {
      const s = teardownLocal();
      if (!s) return;
      s.intentionalLeave = true;
      try {
        await s.room.leave(true);
      } catch {
        // Phòng đã đóng
      }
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
      try {
        s.room.send('pose', encodePose(pose, s.seq));
      } catch {
        return false;
      }
      s.sender.markSent(pose, now);
      return true;
    },

    watchPlayers(cb) {
      const w = { cb, known: new Set() };
      watchers.add(w);
      if (session) {
        for (const [uid, snap] of session.players.entries()) {
          if (uid === session.uid) continue;
          w.known.add(uid);
          cb({ type: 'added', uid, player: snap });
        }
      }
      return () => {
        watchers.delete(w);
        w.known.clear();
      };
    },

    hostUid() {
      if (!session) return null;
      return session.room?.state?.hostUid || session.uid || null;
    },

    current() {
      return cur ? { ...cur } : null;
    },
  };

  return service;
}

/**
 * RoomService lai: ưu tiên Colyseus (WebSocket) nếu cấu hình URL, tự động fallback về Firebase RTDB khi mất kết nối/lỗi.
 */
export function createHybridRoomService(store, config = {}, deps = {}) {
  const firebaseRooms = deps.firebaseRooms || createRoomService(store, config, { presence: deps.presence });
  const endpoints = normalizeColyseusEndpoints(deps.colyseusUrl);
  if (!endpoints) {
    return Object.assign(firebaseRooms, { activeTransport: () => 'firebase' });
  }

  const colyseusRooms = deps.colyseusRooms || createColyseusRoomService(store, config, deps);
  let active = null; // colyseusRooms | firebaseRooms
  const watchers = new Set(); // { cb, off }

  const attachAllWatchers = (target) => {
    for (const w of watchers) {
      try { w.off?.(); } catch { /* đã huỷ */ }
      w.off = target ? target.watchPlayers(w.cb) : null;
    }
  };

  return {
    activeTransport() {
      if (active === colyseusRooms) return 'colyseus';
      if (active === firebaseRooms) return 'firebase';
      return null;
    },

    async join(me = {}) {
      if (active) {
        await active.leave().catch(() => {});
        active = null;
        attachAllWatchers(null);
      }
      try {
        const res = await colyseusRooms.join(me);
        active = colyseusRooms;
        attachAllWatchers(active);
        return res;
      } catch (err) {
        if (err?.message === 'not_signed_in') throw err;
        console.warn(
          '[Vietverse online] Colyseus chưa phản hồi, tự động chuyển sang Firebase RTDB:',
          err?.message || err,
        );
        const res = await firebaseRooms.join(me);
        active = firebaseRooms;
        attachAllWatchers(active);
        return res;
      }
    },

    async leave() {
      const target = active;
      active = null;
      attachAllWatchers(null);
      if (target) await target.leave();
    },

    tickPose(pose) {
      return active ? active.tickPose(pose) : false;
    },

    watchPlayers(cb) {
      const w = { cb, off: active ? active.watchPlayers(cb) : null };
      watchers.add(w);
      return () => {
        watchers.delete(w);
        try { w.off?.(); } catch { /* đã huỷ */ }
        w.off = null;
      };
    },

    hostUid() {
      return active ? active.hostUid() : null;
    },

    current() {
      return active ? active.current() : null;
    },
  };
}
