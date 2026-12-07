// Phòng khám phá + người chơi khác trong cảnh 3D (docs/specs/T32.md mục 3).
// Trạng thái liên tục (tư thế, bộ đệm nội suy) nằm trong ref; chỉ đẩy ra React khi phòng/chủ phòng/số người đổi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createInterpBuffer } from '../logic/interpolation.js';
import { createBots, botPose } from '../logic/bots.js';
import { decodePose } from '../logic/positionCodec.js';
import { walkable } from '../../game/world/terrain.js';

const BOT_PUSH_MS = 250; // giả lập mạng 4 Hz
const STATUS_EVERY_MS = 1000;
const BUBBLE_MS = 6000;
const BOT_SEED = 1;

/** Thời gian đơn điệu dùng chung cho bộ đệm nội suy (push & sample cùng một đồng hồ). */
export const roomNow = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * @param {Online|null} online
 * @param {{ enabled:boolean, me:{name:string, color:string}, mapStateRef:React.MutableRefObject, bots:number, botCenter:{x,z},
 *           preferRoomIds?:string[], teamId?:string|null }} opt
 *   T33: `preferRoomIds` (từ teammateRooms) được truyền vào rooms.join; khi đổi phòng/đội → teams.setMyRoom(roomId|null).
 * @returns {{ remoteRef, roomId:string|null, hostUid:string|null, count:number, tick:(now:number)=>void, applyBubbles:(map)=>void }}
 */
export function useRoom(online, opt = {}) {
  const { enabled = false, me, mapStateRef, bots = 0, botCenter, preferRoomIds, teamId = null } = opt;
  const remoteRef = useRef(new Map());
  const [status, setStatus] = useState({ roomId: null, hostUid: null, count: 0 });
  const [joinError, setJoinError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retryRoom = useCallback(() => setAttempt((value) => value + 1), []);
  const meRef = useRef(me);
  meRef.current = me;
  const preferRef = useRef(preferRoomIds);
  preferRef.current = preferRoomIds;

  const live = useRef({
    rooms: null, // online.rooms khi đã vào phòng
    botStart: 0,
    nextBotPush: 0,
    nextStatus: 0,
    status: { roomId: null, hostUid: null, count: 0 },
  });

  // 1) Bot giả lập (?debug&bots=N) — không cần online.
  const cx = botCenter?.x ?? 0;
  const cz = botCenter?.z ?? 0;
  useEffect(() => {
    const n = Math.max(0, Math.min(7, Math.floor(Number(bots) || 0)));
    if (!n) return undefined;
    const map = remoteRef.current;
    const list = createBots(n, { seed: BOT_SEED, center: { x: cx, z: cz }, walkable: (x, z) => walkable(x, z) });
    for (const [index, bot] of list.entries()) {
      const look = { form: index % 2 ? 'nu' : 'nam', hat: ['non', 'khan', 'toc'][index % 3] };
      map.set(bot.uid, { uid: bot.uid, name: bot.name, color: bot.color, look, buffer: createInterpBuffer(), isBot: true, bot, bubble: null });
    }
    live.current.botStart = roomNow();
    live.current.nextBotPush = 0;
    return () => {
      for (const bot of list) map.delete(bot.uid);
    };
  }, [bots, cx, cz]);

  // 2) Phòng thật: join một lần mỗi `online`, watchPlayers → bộ đệm nội suy.
  useEffect(() => {
    if (!online || !enabled || !online.rooms) return undefined;
    setJoinError(null);
    let active = true;
    let offWatch = null;
    const map = remoteRef.current;
    const rooms = online.rooms;
    const profiles = new Map();
    const ms = mapStateRef?.current;
    const m = meRef.current || {};

    const onPlayer = (e) => {
      if (!active || !e?.uid) return;
      if (e.type === 'removed') {
        const entry = map.get(e.uid);
        if (entry && !entry.isBot) map.delete(e.uid);
        profiles.get(e.uid)?.();
        profiles.delete(e.uid);
        return;
      }
      const p = e.player;
      if (!p) return;
      let entry = map.get(e.uid);
      if (!entry) {
        entry = { uid: e.uid, name: p.n || 'Nhà Khám Phá', color: p.c || 'blue', buffer: createInterpBuffer(), isBot: false, bubble: null };
        map.set(e.uid, entry);
        if (online.profile?.subscribeProfile) {
          profiles.set(e.uid, online.profile.subscribeProfile(e.uid, (profile) => {
            if (active && map.get(e.uid) === entry) entry.look = profile?.avatar?.look;
          }));
        }
      } else {
        if (p.n) entry.name = p.n;
        if (p.c) entry.color = p.c;
      }
      const d = decodePose(p);
      entry.buffer.push({ t: roomNow(), x: d.x, z: d.z, f: d.facing, a: d.aboard ? 1 : 0 });
    };

    const prefer = Array.isArray(preferRef.current) && preferRef.current.length ? preferRef.current : undefined;
    rooms.join({
      name: m.name,
      color: m.color,
      pose: { x: ms?.x ?? 0, z: ms?.z ?? 0, facing: ms?.facing ?? 0, aboard: Boolean(ms?.aboard) },
      preferRoomIds: prefer,
    }).then((res) => {
      if (!active) {
        rooms.leave().catch(() => {});
        return;
      }
      live.current.rooms = rooms;
      live.current.nextStatus = 0;
      offWatch = rooms.watchPlayers(onPlayer);
      const st = { roomId: res.roomId, hostUid: rooms.hostUid(), count: 1 };
      live.current.status = st;
      setStatus(st);
    }).catch((err) => {
      if (!active) return;
      setJoinError(err?.message || 'join_failed');
      console.warn('[Vietverse online] Chưa vào được phòng khám phá:', err?.message || err);
    });

    return () => {
      active = false;
      live.current.rooms = null;
      try { offWatch?.(); } catch { /* đã huỷ */ }
      for (const unsubscribe of profiles.values()) unsubscribe();
      for (const [uid, entry] of map) if (!entry.isBot) map.delete(uid);
      rooms.leave().catch(() => {});
      const st = { roomId: null, hostUid: null, count: 0 };
      live.current.status = st;
      setStatus(st);
    };
  }, [online, enabled, mapStateRef, attempt]);

  // T33 · đồng bộ phòng hiện tại lên đội (members/me/room) khi phòng hoặc đội đổi. Không có đội → service tự no-op.
  const roomId = status.roomId;
  useEffect(() => {
    const teams = online?.teams;
    if (!teams?.setMyRoom || !teamId) return undefined;
    teams.setMyRoom(roomId || null).catch(() => {});
    return undefined;
  }, [online, teamId, roomId]);
  useEffect(() => {
    const teams = online?.teams;
    if (!teams?.setMyRoom) return undefined;
    // Rời /game3d hoặc đổi `online` → xóa phòng khỏi đội.
    return () => { teams.setMyRoom(null).catch(() => {}); };
  }, [online]);

  // Gọi mỗi khung hình từ RemotePlayers (useFrame). Không cấp phát khi không có việc.
  const tick = useCallback((now) => {
    const L = live.current;
    const map = remoteRef.current;
    if (map.size && now >= L.nextBotPush) {
      L.nextBotPush = now + BOT_PUSH_MS;
      const t = now - L.botStart;
      map.forEach((entry) => {
        if (!entry.isBot) return;
        const p = botPose(entry.bot, t);
        entry.buffer.push({ t: now, x: p.x, z: p.z, f: p.facing, a: 0 });
      });
    }
    const rooms = L.rooms;
    if (rooms) {
      const ms = mapStateRef?.current;
      if (ms) rooms.tickPose(ms);
      if (now >= L.nextStatus) {
        L.nextStatus = now + STATUS_EVERY_MS;
        const cur = rooms.current();
        const hostUid = rooms.hostUid();
        let count = cur ? 1 : 0;
        map.forEach((entry) => { if (!entry.isBot) count += 1; });
        const prev = L.status;
        const roomId = cur?.roomId ?? null;
        if (prev.roomId !== roomId || prev.hostUid !== hostUid || prev.count !== count) {
          const st = { roomId, hostUid, count };
          L.status = st;
          setStatus(st);
        }
      }
    }
  }, [mapStateRef]);

  /** Gán bong bóng chat (map uid → {text, at}) vào entry tương ứng; tự ẩn sau 6 s. */
  const applyBubbles = useCallback((bubbles) => {
    if (!bubbles) return;
    const now = roomNow();
    for (const [uid, b] of Object.entries(bubbles)) {
      const entry = remoteRef.current.get(uid);
      if (!entry || !b || typeof b.text !== 'string') continue;
      if (entry.bubble && entry.bubble.at === b.at) continue;
      entry.bubble = { text: b.text, at: b.at, until: now + BUBBLE_MS };
    }
  }, []);

  return { remoteRef, roomId: status.roomId, hostUid: status.hostUid, count: status.count, tick, applyBubbles, joinError, retryRoom };
}
